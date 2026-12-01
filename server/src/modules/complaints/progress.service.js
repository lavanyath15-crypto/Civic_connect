const Complaint = require('./Complaint.model');
const Challenge = require('../universities/Challenge.model');
const Proposal = require('../proposals/Proposal.model');
const { AppError } = require('../../middleware/errorHandler');

// The six steps every complaint moves through; dashboards highlight the current one.
const STAGES = ['Submitted', 'Reviewed', 'Department', 'University', 'Work done', 'Resolved'];
// Ongoing means not yet resolved. Rejected and withdrawn complaints are left out (user decision).
const ONGOING = ['pending_review', 'clarification_requested', 'approved'];

function scopeFor(user) {
  if (user.role === 'government_admin') return {};
  if (user.role === 'citizen') return { reporter: user._id };
  if (user.role === 'department_officer') return { department: user.organization?._id ?? user.organization ?? null, status: 'approved' };
  throw new AppError(403, 'You do not have permission to do this');
}

// Works out the current step (1–6) and a one-line description for one complaint.
function stageOf(complaint, challenge, universityName) {
  if (complaint.status === 'pending_review') return { step: 1, detail: 'Waiting for Government review' };
  if (complaint.status === 'clarification_requested') return { step: 1, detail: 'Government asked the citizen for more details' };
  if (challenge?.status === 'completed') return { step: 5, detail: 'Work done, waiting for Government verification' };
  if (challenge?.status === 'accepted') return { step: 4, detail: `${universityName || 'A university'} is working on it` };
  const department = complaint.department?.name;
  if (department) return { step: 3, detail: challenge?.status === 'open' ? `With ${department}; universities invited to propose` : `With ${department}` };
  return { step: 2, detail: challenge?.status === 'open' ? 'Approved; universities invited to propose' : 'Approved, waiting to be assigned a department' };
}

async function ongoingFor(user) {
  const filter = { deletedAt: null, status: { $in: ONGOING }, ...scopeFor(user) };
  if (filter.department === null) return [];
  const complaints = await Complaint.find(filter).sort({ updatedAt: -1 }).limit(50).populate('department', 'name');
  const ids = complaints.map(c => c._id);
  const challenges = await Challenge.find({ complaint: { $in: ids } }).select('complaint status');
  const working = await Proposal.find({ challenge: { $in: challenges.map(c => c._id) }, status: 'accepted' }).select('challenge university').populate('university', 'name');
  return complaints.map(c => {
    const challenge = challenges.find(ch => String(ch.complaint) === c.id);
    const university = challenge && working.find(p => String(p.challenge) === challenge.id)?.university?.name;
    const { step, detail } = stageOf(c, challenge, university);
    return { id: c.id, title: c.title, category: c.category, priority: c.priority || c.severity, step, stage: STAGES[step - 1], detail, updatedAt: c.updatedAt };
  });
}

module.exports = { STAGES, ongoingFor };
