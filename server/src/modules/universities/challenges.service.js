const mongoose = require('mongoose');
const Challenge = require('./Challenge.model');
const Complaint = require('../complaints/Complaint.model');
const Organization = require('../organizations/Organization.model');
const Proposal = require('../proposals/Proposal.model');
const { recordAudit } = require('../audit/audit.service');
const { AppError } = require('../../middleware/errorHandler');

const idOf = value => String(value?._id ?? value);
const universityOf = user => user.organization?._id ?? user.organization;

// A selection older than 24 hours without an answer has expired, even before anyone records it.
function activeSelection(challenge, now = new Date()) {
  const s = challenge.selection;
  return s && s.expiresAt > now ? s : null;
}

function challengeView(challenge, { admin = false } = {}) {
  const c = challenge.complaint;
  const selection = challenge.selection;
  const view = {
    id: challenge.id,
    complaint: c?.title ? { id: c.id, title: c.title, category: c.category, priority: c.priority, publicArea: c.publicArea } : { id: idOf(c) },
    requirements: challenge.requirements,
    deadline: challenge.deadline,
    deadlinePassed: challenge.deadline <= new Date(),
    status: challenge.status,
    selection: selection ? { proposalId: idOf(selection.proposal), selectedAt: selection.selectedAt, expiresAt: selection.expiresAt, expired: !activeSelection(challenge) } : null,
    createdAt: challenge.createdAt
  };
  if (admin) view.invited = challenge.invited.map(i => ({ id: idOf(i.university), name: i.university?.name, invitedAt: i.invitedAt }));
  return view;
}

async function universitiesFrom(ids) {
  const unique = [...new Set([].concat(ids || []).map(String))];
  if (!unique.length || !unique.every(id => mongoose.isValidObjectId(id))) throw new AppError(400, 'Choose at least one university');
  const found = await Organization.find({ _id: { $in: unique }, type: 'university' }).select('_id');
  if (found.length !== unique.length) throw new AppError(400, 'One of the chosen universities does not exist');
  return found.map(u => u._id);
}

function futureDate(value, message) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime()) || date <= new Date()) throw new AppError(400, message);
  return date;
}

// The officer of the department a complaint is routed to (user decision, 1 Dec 2026).
const isOfficerFor = (complaint, user) => user.role === 'department_officer' && Boolean(complaint.department) && idOf(complaint.department) === String(universityOf(user));

// The Government Admin, or the officer of the complaint's department, opens it to universities.
// Selecting the winning proposal stays with the Government Admin.
async function create(admin, { complaintId, requirements, deadline, universityIds }) {
  if (!mongoose.isValidObjectId(complaintId)) throw new AppError(404, 'Complaint not found');
  const complaint = await Complaint.findOne({ _id: complaintId, deletedAt: null, status: 'approved' });
  if (!complaint) throw new AppError(400, 'Only approved complaints can be opened to universities');
  if (admin.role !== 'government_admin' && !isOfficerFor(complaint, admin)) throw new AppError(403, 'Only the officer of the assigned department can do this');
  const due = futureDate(deadline, 'Choose a proposal deadline in the future');
  const universities = await universitiesFrom(universityIds);
  const now = new Date();
  try {
    const challenge = await Challenge.create({
      complaint: complaint._id, requirements, deadline: due, createdBy: admin._id,
      invited: universities.map(university => ({ university, invitedAt: now }))
    });
    await recordAudit({ actor: admin._id, action: 'challenge.created', targetType: 'Challenge', targetId: challenge._id, details: { complaint: complaint._id, invited: universities.length } });
    return challenge;
  } catch (err) {
    if (err.code === 11000) throw new AppError(409, 'This complaint is already open to universities');
    throw err;
  }
}

async function findChallenge(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Challenge not found');
  const challenge = await Challenge.findById(id).populate('complaint', 'title category priority publicArea').populate('invited.university', 'name');
  if (!challenge) throw new AppError(404, 'Challenge not found');
  return challenge;
}

async function invite(admin, id, universityIds) {
  const universities = await universitiesFrom(universityIds);
  const challenge = await findChallenge(id);
  if (challenge.status !== 'open') throw new AppError(409, 'This challenge is closed');
  const already = new Set(challenge.invited.map(i => idOf(i.university)));
  const fresh = universities.filter(u => !already.has(String(u)));
  if (!fresh.length) throw new AppError(409, 'These universities are already invited');
  const now = new Date();
  // The filter stops a parallel request from inviting the same university twice.
  const updated = await Challenge.updateOne(
    { _id: challenge._id, status: 'open', 'invited.university': { $nin: fresh } },
    { $push: { invited: { $each: fresh.map(university => ({ university, invitedAt: now })) } } }
  );
  if (!updated.modifiedCount) throw new AppError(409, 'The invitation list changed. Please try again');
  await recordAudit({ actor: admin._id, action: 'challenge.invited', targetType: 'Challenge', targetId: challenge._id, details: { universities: fresh } });
  return findChallenge(id);
}

async function extendDeadline(admin, id, deadline) {
  const challenge = await findChallenge(id);
  if (challenge.status !== 'open') throw new AppError(409, 'This challenge is closed');
  const due = futureDate(deadline, 'Choose a new deadline in the future');
  if (due <= challenge.deadline) throw new AppError(400, 'The new deadline must be later than the current one');
  await Challenge.updateOne({ _id: challenge._id }, { deadline: due });
  await recordAudit({ actor: admin._id, action: 'challenge.deadline_extended', targetType: 'Challenge', targetId: challenge._id, details: { from: challenge.deadline, to: due } });
  return findChallenge(id);
}

async function listForAdmin({ complaintId } = {}) {
  const filter = complaintId && mongoose.isValidObjectId(complaintId) ? { complaint: complaintId } : {};
  const challenges = await Challenge.find(filter).sort({ createdAt: -1 }).limit(200).populate('complaint', 'title category priority publicArea').populate('invited.university', 'name');
  const counts = await Proposal.aggregate([{ $match: { challenge: { $in: challenges.map(c => c._id) } } }, { $group: { _id: '$challenge', count: { $sum: 1 } } }]);
  return challenges.map(c => ({ ...challengeView(c, { admin: true }), proposalCount: counts.find(x => String(x._id) === c.id)?.count || 0 }));
}

// Invitations for the signed-in University Admin's university only.
async function listForUniversity(user) {
  const university = universityOf(user);
  if (!university) return [];
  return Challenge.find({ 'invited.university': university }).sort({ deadline: 1 }).populate('complaint', 'title category priority publicArea');
}

async function findForUniversity(id, user) {
  const challenge = await findChallenge(id);
  const university = universityOf(user);
  if (!university || !challenge.invited.some(i => idOf(i.university) === String(university))) throw new AppError(404, 'Challenge not found');
  return challenge;
}

// The challenge for one complaint, for the Government Admin or that complaint's department officer.
async function listForComplaint(user, complaintId) {
  if (!mongoose.isValidObjectId(complaintId)) throw new AppError(404, 'Complaint not found');
  if (user.role !== 'government_admin') {
    const complaint = await Complaint.findOne({ _id: complaintId, deletedAt: null, status: { $in: ['approved', 'resolved'] } });
    if (!complaint || !isOfficerFor(complaint, user)) throw new AppError(404, 'Complaint not found');
  }
  return listForAdmin({ complaintId });
}

module.exports = { activeSelection, challengeView, create, findChallenge, invite, extendDeadline, listForAdmin, listForComplaint, listForUniversity, findForUniversity };
