const mongoose = require('mongoose');
const Complaint = require('../complaints/Complaint.model');
const Organization = require('../organizations/Organization.model');
const User = require('../users/User.model');
const AuditLog = require('../audit/AuditLog.model');
const DepartmentNote = require('./DepartmentNote.model');
const { isDepartmentOfficer, inTransaction, PUBLISHED } = require('../complaints/complaints.service');
const { recordAudit } = require('../audit/audit.service');
const { AppError } = require('../../middleware/errorHandler');

const departmentOf = user => user.organization?._id ?? user.organization;

async function approvedComplaint(id, statuses = ['approved']) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Complaint not found');
  const complaint = await Complaint.findOne({ _id: id, deletedAt: null, status: { $in: statuses } });
  if (!complaint) throw new AppError(404, 'Complaint not found');
  return complaint;
}

// Notes are internal: only the Government Admin and the officer of the complaint's current department may read them.
async function listNotes(complaintId, user) {
  const complaint = await approvedComplaint(complaintId, PUBLISHED);
  if (user.role !== 'government_admin' && !isDepartmentOfficer(complaint, user)) throw new AppError(404, 'Complaint not found');
  const notes = await DepartmentNote.find({ complaint: complaint._id }).sort({ createdAt: 1 }).populate('author', 'name').populate('department', 'name');
  return notes.map(n => ({
    id: n.id, observation: n.observation, recommendation: n.recommendation, createdAt: n.createdAt,
    author: n.author?.name || 'Former officer', department: n.department?.name || null
  }));
}

async function addNote(complaintId, user, { observation, recommendation }) {
  const complaint = await approvedComplaint(complaintId, PUBLISHED);
  if (!isDepartmentOfficer(complaint, user)) throw new AppError(403, 'Only the officer of the assigned department can add notes');
  if (complaint.status !== 'approved') throw new AppError(409, 'Notes cannot be added after the complaint is resolved');
  await inTransaction(async session => {
    const [note] = await DepartmentNote.create([{ complaint: complaint._id, department: complaint.department, author: user._id, observation, recommendation }], { session });
    await recordAudit({ actor: user._id, action: 'complaint.note_added', targetType: 'Complaint', targetId: complaint._id, details: { note: note._id } }, session);
  });
  return listNotes(complaintId, user);
}

async function officerComplaints(user) {
  const department = departmentOf(user);
  if (!department) return [];
  const complaints = await Complaint.find({ department, status: { $in: PUBLISHED }, deletedAt: null }).sort({ approvedAt: -1 }).populate('reporter', 'name').populate('department', 'name');
  const counts = await DepartmentNote.aggregate([
    { $match: { department, complaint: { $in: complaints.map(c => c._id) } } },
    { $group: { _id: '$complaint', count: { $sum: 1 } } }
  ]);
  const byComplaint = Object.fromEntries(counts.map(c => [String(c._id), c.count]));
  return complaints.map(c => ({ complaint: c, noteCount: byComplaint[c.id] || 0 }));
}

async function officerSummary(user) {
  const rows = await officerComplaints(user);
  return { total: rows.length, withNotes: rows.filter(r => r.noteCount > 0).length };
}

async function adminDepartments() {
  const departments = await Organization.find({ type: 'department' }).sort('name');
  const ids = departments.map(d => d._id);
  const [officers, routed, removals] = await Promise.all([
    User.find({ role: 'department_officer', status: 'active', organization: { $in: ids } }).select('name organization createdAt'),
    Complaint.aggregate([{ $match: { department: { $in: ids }, status: { $in: PUBLISHED }, deletedAt: null } }, { $group: { _id: '$department', count: { $sum: 1 } } }]),
    AuditLog.find({ action: 'department.officer_removed', targetType: 'Organization', targetId: { $in: ids } }).sort({ createdAt: -1 })
  ]);
  return departments.map(d => {
    const officer = officers.find(o => String(o.organization) === d.id);
    return {
      id: d.id,
      name: d.name,
      category: d.category,
      officer: officer ? { id: officer.id, name: officer.name, since: officer.createdAt } : null,
      routedComplaints: routed.find(r => String(r._id) === d.id)?.count || 0,
      previousOfficers: removals.filter(r => String(r.targetId) === d.id).map(r => ({ name: r.details?.officerName, removedAt: r.createdAt }))
    };
  });
}

// The removed officer keeps their login as a citizen; their past notes stay attributed to them.
async function removeOfficer(departmentId, admin) {
  if (!mongoose.isValidObjectId(departmentId)) throw new AppError(404, 'Department not found');
  return inTransaction(async session => {
    const department = await Organization.findOne({ _id: departmentId, type: 'department' }).session(session);
    if (!department) throw new AppError(404, 'Department not found');
    const officer = await User.findOneAndUpdate(
      { role: 'department_officer', status: 'active', organization: department._id },
      { $set: { role: 'citizen', organization: null }, $inc: { tokenVersion: 1 } },
      { returnDocument: 'after', session }
    );
    if (!officer) throw new AppError(409, 'This department has no active officer');
    await recordAudit({ actor: admin._id, action: 'department.officer_removed', targetType: 'Organization', targetId: department._id, details: { officerId: officer._id, officerName: officer.name } }, session);
    return officer;
  });
}

module.exports = { listNotes, addNote, officerComplaints, officerSummary, adminDepartments, removeOfficer };
