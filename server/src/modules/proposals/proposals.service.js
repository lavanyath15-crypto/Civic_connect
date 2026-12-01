const mongoose = require('mongoose');
const Proposal = require('./Proposal.model');
const Challenge = require('../universities/Challenge.model');
const { activeSelection, findForUniversity } = require('../universities/challenges.service');
const { checkImages, saveImages } = require('../files/files.service');
const { inTransaction } = require('../complaints/complaints.service');
const { recordAudit } = require('../audit/audit.service');
const { AppError } = require('../../middleware/errorHandler');

const ACCEPT_WINDOW_MS = 24 * 60 * 60 * 1000;
const REVISABLE = ['submitted', 'changes_requested'];
const idOf = value => String(value?._id ?? value);
const universityOf = user => user.organization?._id ?? user.organization;

// A selection not answered within 24 hours counts as expired.
function effectiveStatus(proposal, now = new Date()) {
  return proposal.status === 'selected' && proposal.acceptBy <= now ? 'expired' : proposal.status;
}

function proposalView(proposal, user, challenge) {
  const status = effectiveStatus(proposal);
  const isAdmin = user.role === 'government_admin';
  const isOwnUniversity = user.role === 'university_admin' && idOf(proposal.university) === String(universityOf(user));
  const open = challenge && challenge.status === 'open' && challenge.deadline > new Date();
  const free = challenge && !activeSelection(challenge);
  const versions = proposal.versions.map(v => ({ number: v.number, title: v.title, summary: v.summary, image: String(v.image), submittedAt: v.submittedAt }));
  return {
    id: proposal.id,
    challengeId: idOf(proposal.challenge),
    complaintId: idOf(proposal.complaint),
    university: { id: idOf(proposal.university), name: proposal.university?.name },
    status,
    latest: versions[versions.length - 1],
    versions,
    changeRequest: proposal.changeRequest?.note ? { note: proposal.changeRequest.note, at: proposal.changeRequest.at } : null,
    selectedAt: proposal.selectedAt || null,
    acceptBy: proposal.acceptBy || null,
    respondedAt: proposal.respondedAt || null,
    declineReason: proposal.declineReason || null,
    canRevise: isOwnUniversity && REVISABLE.includes(status) && Boolean(open),
    canRespond: isOwnUniversity && status === 'selected',
    canRequestChanges: isAdmin && status === 'submitted' && challenge?.status === 'open',
    canSelect: isAdmin && status === 'submitted' && challenge?.status === 'open' && Boolean(free)
  };
}

function requireUniversityAdmin(user) {
  if (user.role !== 'university_admin' || !universityOf(user)) throw new AppError(403, 'Only a University Admin can do this');
}

function checkOpen(challenge) {
  if (challenge.status !== 'open') throw new AppError(409, 'This challenge is closed');
  if (challenge.deadline <= new Date()) throw new AppError(409, 'The proposal deadline has passed');
}

async function submit(user, challengeId, { title, summary }, uploads) {
  requireUniversityAdmin(user);
  const challenge = await findForUniversity(challengeId, user);
  checkOpen(challenge);
  checkImages(uploads, { min: 1, max: 1 });
  try {
    return await inTransaction(async session => {
      const [image] = await saveImages(uploads, user._id, session, 'proposal_image');
      const [proposal] = await Proposal.create([{
        challenge: challenge._id, complaint: challenge.complaint._id, university: universityOf(user),
        versions: [{ number: 1, title, summary, image, submittedBy: user._id, submittedAt: new Date() }]
      }], { session });
      await recordAudit({ actor: user._id, action: 'proposal.submitted', targetType: 'Proposal', targetId: proposal._id, details: { challenge: challenge._id } }, session);
      return proposal;
    });
  } catch (err) {
    if (err.code === 11000) throw new AppError(409, 'Your university already has a proposal for this challenge. Revise it instead');
    throw err;
  }
}

async function findProposal(id) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Proposal not found');
  const proposal = await Proposal.findById(id).populate('university', 'name');
  if (!proposal) throw new AppError(404, 'Proposal not found');
  return proposal;
}

async function findOwn(id, user) {
  requireUniversityAdmin(user);
  const proposal = await findProposal(id);
  if (idOf(proposal.university) !== String(universityOf(user))) throw new AppError(404, 'Proposal not found');
  return proposal;
}

async function revise(id, user, { title, summary }, uploads) {
  const proposal = await findOwn(id, user);
  const challenge = await Challenge.findById(proposal.challenge);
  checkOpen(challenge);
  if (uploads.length) checkImages(uploads, { min: 1, max: 1 });
  const previous = proposal.versions[proposal.versions.length - 1];
  return inTransaction(async session => {
    const image = uploads.length ? (await saveImages(uploads, user._id, session, 'proposal_image'))[0] : previous.image;
    const version = { number: previous.number + 1, title: title ?? previous.title, summary: summary ?? previous.summary, image, submittedBy: user._id, submittedAt: new Date() };
    const updated = await Proposal.findOneAndUpdate(
      { _id: proposal._id, status: { $in: REVISABLE }, 'versions.number': { $ne: version.number } },
      { $push: { versions: version }, $set: { status: 'submitted', changeRequest: null } },
      { returnDocument: 'after', runValidators: true, session }
    ).populate('university', 'name');
    if (!updated) throw new AppError(409, 'This proposal can no longer be revised');
    await recordAudit({ actor: user._id, action: 'proposal.revised', targetType: 'Proposal', targetId: proposal._id, details: { version: version.number } }, session);
    return updated;
  });
}

async function requestChanges(id, admin, note) {
  const proposal = await findProposal(id);
  const challenge = await Challenge.findById(proposal.challenge);
  if (challenge.status !== 'open') throw new AppError(409, 'This challenge is closed');
  const updated = await Proposal.findOneAndUpdate(
    { _id: proposal._id, status: 'submitted' },
    { $set: { status: 'changes_requested', changeRequest: { note, at: new Date() } } },
    { returnDocument: 'after' }
  ).populate('university', 'name');
  if (!updated) throw new AppError(409, 'Changes can only be requested on a submitted proposal');
  await recordAudit({ actor: admin._id, action: 'proposal.changes_requested', targetType: 'Proposal', targetId: proposal._id, details: { note } });
  return updated;
}

// Manual selection. Only one proposal per challenge can be waiting for acceptance at a time.
async function select(id, admin) {
  const proposal = await findProposal(id);
  return inTransaction(async session => {
    const now = new Date();
    const previous = await Challenge.findById(proposal.challenge).session(session);
    const challenge = await Challenge.findOneAndUpdate(
      { _id: proposal.challenge, status: 'open', $or: [{ selection: null }, { 'selection.expiresAt': { $lte: now } }] },
      { $set: { selection: { proposal: proposal._id, selectedAt: now, expiresAt: new Date(now.getTime() + ACCEPT_WINDOW_MS) } } },
      { returnDocument: 'after', session }
    );
    if (!challenge) throw new AppError(409, previous?.status === 'open' ? 'Another proposal is still waiting for acceptance' : 'This challenge is closed');
    // An earlier selection that ran out of time is recorded as expired.
    if (previous.selection) await Proposal.updateOne({ _id: previous.selection.proposal, status: 'selected' }, { status: 'expired' }, { session });
    const updated = await Proposal.findOneAndUpdate(
      { _id: proposal._id, status: 'submitted' },
      { $set: { status: 'selected', selectedAt: now, acceptBy: challenge.selection.expiresAt } },
      { returnDocument: 'after', session }
    ).populate('university', 'name');
    if (!updated) throw new AppError(409, 'Only a submitted proposal can be selected');
    await recordAudit({ actor: admin._id, action: 'proposal.selected', targetType: 'Proposal', targetId: proposal._id, details: { acceptBy: challenge.selection.expiresAt } }, session);
    return updated;
  });
}

async function respond(id, user, accept, reason) {
  const proposal = await findOwn(id, user);
  return inTransaction(async session => {
    const now = new Date();
    const updated = await Proposal.findOneAndUpdate(
      { _id: proposal._id, status: 'selected', acceptBy: { $gt: now } },
      { $set: { status: accept ? 'accepted' : 'declined', respondedAt: now, ...(accept ? {} : { declineReason: reason || undefined }) } },
      { returnDocument: 'after', session }
    ).populate('university', 'name');
    if (!updated) throw new AppError(409, effectiveStatus(proposal) === 'expired' ? 'The 24 hours to accept have passed' : 'This proposal is not waiting for your answer');
    const change = accept ? { $set: { status: 'accepted' } } : { $set: { selection: null } };
    const closed = await Challenge.updateOne({ _id: proposal.challenge, status: 'open', 'selection.proposal': proposal._id }, change, { session });
    if (!closed.modifiedCount) throw new AppError(409, 'This challenge changed. Please refresh');
    await recordAudit({ actor: user._id, action: accept ? 'proposal.accepted' : 'proposal.declined', targetType: 'Proposal', targetId: proposal._id, details: accept ? undefined : { reason } }, session);
    return updated;
  });
}

async function listForChallenge(challengeId) {
  return Proposal.find({ challenge: challengeId }).sort({ createdAt: 1 }).populate('university', 'name');
}

async function findOwnForChallenge(challengeId, user) {
  return Proposal.findOne({ challenge: challengeId, university: universityOf(user) }).populate('university', 'name');
}

// Proposal photos: only the Government Admin and the proposing university's admin.
async function canReadImage(fileId, user) {
  const proposal = await Proposal.findOne({ 'versions.image': fileId }).select('university');
  if (!proposal) return false;
  return user.role === 'government_admin' || (user.role === 'university_admin' && idOf(proposal.university) === String(universityOf(user)));
}

module.exports = { effectiveStatus, proposalView, submit, revise, requestChanges, select, respond, listForChallenge, findOwnForChallenge, canReadImage };
