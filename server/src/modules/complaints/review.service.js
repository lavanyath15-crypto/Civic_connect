const mongoose = require('mongoose');
const Complaint = require('./Complaint.model');
const Organization = require('../organizations/Organization.model');
const { suggestPriority, isOverdue, inTransaction } = require('./complaints.service');
const { recordAudit } = require('../audit/audit.service');
const { AppError } = require('../../middleware/errorHandler');

// "unrouted" lists approved complaints that still need a department (category Other, or no department exists).
const QUEUES = ['pending_review', 'clarification_requested', 'rejected', 'approved', 'withdrawn', 'unrouted', 'resolved'];

async function listForReview(status = 'pending_review') {
  const filter = { deletedAt: null };
  if (status === 'unrouted') Object.assign(filter, { status: 'approved', department: null });
  else if (status !== 'all') filter.status = status;
  // The waiting queue shows the oldest deadline first, so overdue complaints rise to the top.
  const sort = status === 'pending_review' ? { reviewDueAt: 1 } : status === 'unrouted' ? { approvedAt: 1 } : { updatedAt: -1 };
  return Complaint.find(filter).sort(sort).limit(200).populate('reporter', 'name').populate('department', 'name');
}

// Each decision applies only while the complaint is still waiting for review, so two decisions cannot both succeed.
async function decide(id, admin, set, history, auditAction, details) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Complaint not found');
  return inTransaction(async session => {
    const existing = await Complaint.findOne({ _id: id, deletedAt: null }).session(session);
    if (!existing) throw new AppError(404, 'Complaint not found');
    const fields = typeof set === 'function' ? set(existing) : set;
    const at = new Date();
    const entries = [].concat(history).map(entry => ({ ...entry, by: admin._id, at }));
    const complaint = await Complaint.findOneAndUpdate(
      { _id: id, deletedAt: null, status: 'pending_review' },
      { $set: fields, $push: { history: { $each: entries } } },
      { returnDocument: 'after', runValidators: true, session }
    ).populate('reporter', 'name').populate('department', 'name');
    if (!complaint) throw new AppError(409, 'This complaint is no longer waiting for review');
    await recordAudit({ actor: admin._id, action: auditAction, targetType: 'Complaint', targetId: complaint._id, details }, session);
    return complaint;
  });
}

// Approval routes the complaint to its category's department automatically, when one exists.
async function approve(id, admin, { category, priority, publicSummary, publicArea }) {
  const department = await Organization.findOne({ type: 'department', category });
  const history = [{ action: 'approved' }];
  if (department) history.push({ action: 'routed', note: department.name });
  return decide(id, admin, existing => ({
    status: 'approved', category, priority, publicSummary, publicArea, approvedAt: new Date(),
    suggestedPriority: suggestPriority(existing),
    department: department?._id || null,
    ...(department ? { routedAt: new Date() } : {})
  }), history, 'complaint.approved', { category, priority, department: department?.name || null });
}

// Manual routing (or re-routing) of an approved complaint by the Admin.
async function route(id, admin, departmentId) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Complaint not found');
  const department = mongoose.isValidObjectId(departmentId) && await Organization.findOne({ _id: departmentId, type: 'department' });
  if (!department) throw new AppError(400, 'Choose a department');
  return inTransaction(async session => {
    const complaint = await Complaint.findOneAndUpdate(
      { _id: id, deletedAt: null, status: 'approved', department: { $ne: department._id } },
      { $set: { department: department._id, routedAt: new Date() }, $push: { history: { action: 'routed', note: department.name, by: admin._id, at: new Date() } } },
      { returnDocument: 'after', runValidators: true, session }
    ).populate('reporter', 'name').populate('department', 'name');
    if (!complaint) {
      const existing = await Complaint.findOne({ _id: id, deletedAt: null }).session(session);
      if (!existing) throw new AppError(404, 'Complaint not found');
      if (existing.status !== 'approved') throw new AppError(409, 'Only approved complaints can be routed');
      throw new AppError(409, 'This complaint is already routed to that department');
    }
    await recordAudit({ actor: admin._id, action: 'complaint.routed', targetType: 'Complaint', targetId: complaint._id, details: { department: department.name } }, session);
    return complaint;
  });
}

function reject(id, admin, reason) {
  return decide(id, admin, { status: 'rejected' }, { action: 'rejected', note: reason }, 'complaint.rejected', { reason });
}

function requestClarification(id, admin, question) {
  return decide(id, admin, { status: 'clarification_requested' }, { action: 'clarification_requested', note: question }, 'complaint.clarification_requested', { question });
}

async function adminSummary() {
  const rows = await Complaint.aggregate([
    { $match: { deletedAt: null } },
    { $group: { _id: '$status', count: { $sum: 1 } } }
  ]);
  const by = Object.fromEntries(rows.map(r => [r._id, r.count]));
  const overdue = await Complaint.countDocuments({ deletedAt: null, status: 'pending_review', reviewDueAt: { $lt: new Date() } });
  const unrouted = await Complaint.countDocuments({ deletedAt: null, status: 'approved', department: null });
  return {
    total: rows.reduce((sum, r) => sum + r.count, 0),
    pending: by.pending_review || 0,
    clarification: by.clarification_requested || 0,
    approved: by.approved || 0,
    rejected: by.rejected || 0,
    withdrawn: by.withdrawn || 0,
    resolved: by.resolved || 0,
    overdue,
    unrouted
  };
}

module.exports = { QUEUES, isOverdue, listForReview, approve, route, reject, requestClarification, adminSummary };
