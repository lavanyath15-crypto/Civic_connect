const mongoose = require('mongoose');
const Challenge = require('./Challenge.model');
const Complaint = require('../complaints/Complaint.model');
const Proposal = require('../proposals/Proposal.model');
const { findForUniversity } = require('./challenges.service');
const { checkImages, saveImages } = require('../files/files.service');
const { inTransaction } = require('../complaints/complaints.service');
const { recordAudit } = require('../audit/audit.service');
const { AppError } = require('../../middleware/errorHandler');

const universityOf = user => user.organization?._id ?? user.organization;

// The university whose proposal was accepted, if any.
async function acceptedUniversity(challengeId) {
  const proposal = await Proposal.findOne({ challenge: challengeId, status: 'accepted' }).select('university');
  return proposal ? String(proposal.university) : null;
}

function completionsView(challenge) {
  return challenge.completions.map(c => ({
    note: c.note, image: String(c.image), submittedAt: c.submittedAt,
    decision: c.decision || null, decisionNote: c.decisionNote || null, decidedAt: c.decidedAt || null
  }));
}

const STATE_MESSAGES = {
  open: 'This challenge has not been accepted by a university yet',
  completed: 'This work is already marked complete and is waiting for verification',
  verified: 'This work has already been verified'
};

// Simplified completion (user decision): the accepting university marks the work done with one photo and a note.
async function markComplete(user, challengeId, note, uploads) {
  if (user.role !== 'university_admin' || !universityOf(user)) throw new AppError(403, 'Only a University Admin can do this');
  const challenge = await findForUniversity(challengeId, user);
  if (await acceptedUniversity(challenge._id) !== String(universityOf(user))) throw new AppError(403, 'Only the university that accepted this challenge can mark it complete');
  if (challenge.status !== 'accepted') throw new AppError(409, STATE_MESSAGES[challenge.status]);
  checkImages(uploads, { min: 1, max: 1 });
  return inTransaction(async session => {
    const [image] = await saveImages(uploads, user._id, session, 'completion_image');
    const updated = await Challenge.findOneAndUpdate(
      { _id: challenge._id, status: 'accepted' },
      { $set: { status: 'completed' }, $push: { completions: { note, image, university: universityOf(user), submittedBy: user._id, submittedAt: new Date() } } },
      { returnDocument: 'after', runValidators: true, session }
    );
    if (!updated) throw new AppError(409, 'This challenge changed. Please refresh');
    await recordAudit({ actor: user._id, action: 'challenge.marked_complete', targetType: 'Challenge', targetId: challenge._id }, session);
    return updated;
  });
}

async function findCompleted(id, session) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Challenge not found');
  const challenge = await Challenge.findById(id).session(session);
  if (!challenge) throw new AppError(404, 'Challenge not found');
  return challenge;
}

// Only the Government Admin verifies; verification resolves the original complaint.
async function verify(admin, challengeId) {
  return inTransaction(async session => {
    await findCompleted(challengeId, session);
    const now = new Date();
    const challenge = await Challenge.findOneAndUpdate(
      { _id: challengeId, status: 'completed', 'completions.decision': null },
      { $set: { status: 'verified', 'completions.$.decision': 'verified', 'completions.$.decidedAt': now } },
      { returnDocument: 'after', session }
    );
    if (!challenge) throw new AppError(409, 'This challenge is not waiting for verification');
    const complaint = await Complaint.findOneAndUpdate(
      { _id: challenge.complaint, status: 'approved', deletedAt: null },
      { $set: { status: 'resolved', resolvedAt: now }, $push: { history: { action: 'resolved', by: admin._id, at: now } } },
      { returnDocument: 'after', session }
    );
    if (!complaint) throw new AppError(409, 'The complaint is no longer approved, so it cannot be resolved');
    await recordAudit({ actor: admin._id, action: 'challenge.verified', targetType: 'Challenge', targetId: challenge._id, details: { complaint: complaint._id } }, session);
    await recordAudit({ actor: admin._id, action: 'complaint.resolved', targetType: 'Complaint', targetId: complaint._id }, session);
    return challenge;
  });
}

// A rejected completion goes back to the university, which can mark it complete again.
async function rejectCompletion(admin, challengeId, reason) {
  return inTransaction(async session => {
    await findCompleted(challengeId, session);
    const challenge = await Challenge.findOneAndUpdate(
      { _id: challengeId, status: 'completed', 'completions.decision': null },
      { $set: { status: 'accepted', 'completions.$.decision': 'rejected', 'completions.$.decisionNote': reason, 'completions.$.decidedAt': new Date() } },
      { returnDocument: 'after', session }
    );
    if (!challenge) throw new AppError(409, 'This challenge is not waiting for verification');
    await recordAudit({ actor: admin._id, action: 'challenge.completion_rejected', targetType: 'Challenge', targetId: challenge._id, details: { reason } }, session);
    return challenge;
  });
}

// Shown on a resolved complaint: the verified completion evidence.
async function resolutionFor(complaint) {
  const challenge = await Challenge.findOne({ complaint: complaint._id, status: 'verified' }).populate('completions.university', 'name');
  const done = challenge?.completions.find(c => c.decision === 'verified');
  if (!done) return null;
  return { note: done.note, image: String(done.image), university: done.university?.name || null, verifiedAt: done.decidedAt };
}

// Completion photos: the Government Admin and the completing university; anyone signed in once verified.
async function canReadImage(fileId, user) {
  const challenge = await Challenge.findOne({ 'completions.image': fileId }).select('status completions');
  const completion = challenge?.completions.find(c => String(c.image) === String(fileId));
  if (!completion) return false;
  if (user.role === 'government_admin') return true;
  if (completion.decision === 'verified' && challenge.status === 'verified') return true;
  return user.role === 'university_admin' && String(completion.university) === String(universityOf(user));
}

module.exports = { acceptedUniversity, completionsView, markComplete, verify, rejectCompletion, resolutionFor, canReadImage };
