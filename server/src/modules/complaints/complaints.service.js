const mongoose = require('mongoose');
const Complaint = require('./Complaint.model');
const File = require('../files/File.model');
const { checkImages, saveImages } = require('../files/files.service');
const { CATEGORIES } = require('../departments/departments.service');
const { recordAudit } = require('../audit/audit.service');
const { AppError } = require('../../middleware/errorHandler');

const REVIEW_WINDOW_MS = 72 * 60 * 60 * 1000;
// A rejected complaint can be corrected and resubmitted; one awaiting clarification can be updated and answered.
const EDITABLE = ['pending_review', 'clarification_requested', 'rejected'];
const RESUBMITTABLE = ['clarification_requested', 'rejected'];
const DELETABLE = Complaint.BEFORE_APPROVAL;
const PRIORITY_STEPS = Complaint.SEVERITIES;

// Simple, explainable keyword matching. The citizen can change the suggestion and the Admin verifies it.
const KEYWORDS = {
  roads: ['road', 'pothole', 'street', 'footpath', 'pavement', 'crack', 'speed breaker', 'bridge', 'highway', 'traffic signal'],
  water: ['water', 'pipe', 'leak', 'drain', 'drainage', 'tap', 'flood', 'waterlogging', 'sewer'],
  garbage: ['garbage', 'trash', 'waste', 'litter', 'dump', 'dustbin', 'bin', 'rubbish', 'sanitation', 'smell'],
  electricity: ['electricity', 'power', 'outage', 'wire', 'transformer', 'streetlight', 'street light', 'pole', 'voltage', 'electric']
};

function suggestCategory(text = '') {
  const lower = String(text).toLowerCase();
  let best = null;
  let bestMatches = [];
  for (const [category, words] of Object.entries(KEYWORDS)) {
    const matches = words.filter(word => new RegExp('\\b' + word + 's?\\b').test(lower));
    if (matches.length > bestMatches.length) {
      best = category;
      bestMatches = matches;
    }
  }
  return { category: best, matches: bestMatches };
}

// Start from the citizen's severity; 5+ unique reporters raises it one level. Each complaint has one reporter until duplicates are grouped.
function suggestPriority(complaint, uniqueReporters = 1) {
  const level = PRIORITY_STEPS.indexOf(complaint.severity) + (uniqueReporters >= 5 ? 1 : 0);
  return PRIORITY_STEPS[Math.min(level, PRIORITY_STEPS.length - 1)];
}

// Approved complaints, and resolved ones, are open to every signed-in user.
const PUBLISHED = ['approved', 'resolved'];
const isOverdue = complaint => complaint.status === 'pending_review' && complaint.reviewDueAt < new Date();
const idOf = value => String(value?._id ?? value);

// The officer of the department a complaint is currently routed to.
function isDepartmentOfficer(complaint, user) {
  return user.role === 'department_officer' && Boolean(complaint.department) && Boolean(user.organization) && idOf(complaint.department) === idOf(user.organization);
}

function toView(complaint, user) {
  const isOwner = String(complaint.reporter._id || complaint.reporter) === String(user._id);
  const isAdmin = user.role === 'government_admin';
  const insider = isOwner || isAdmin;
  const isOfficer = isDepartmentOfficer(complaint, user);
  const view = {
    id: complaint.id,
    title: complaint.title,
    description: complaint.description,
    category: complaint.category,
    severity: complaint.severity,
    location: complaint.location ? { lng: complaint.location.coordinates[0], lat: complaint.location.coordinates[1] } : null,
    anonymous: complaint.anonymous,
    images: complaint.images.map(String),
    status: complaint.status,
    priority: complaint.priority,
    publicSummary: complaint.publicSummary || null,
    publicArea: complaint.publicArea || null,
    approvedAt: complaint.approvedAt || null,
    resolvedAt: complaint.resolvedAt || null,
    department: complaint.department?.name ? { id: complaint.department.id, name: complaint.department.name } : null,
    createdAt: complaint.createdAt,
    isOwner,
    isOfficer,
    canRoute: isAdmin && complaint.status === 'approved',
    canReadNotes: (isAdmin || isOfficer) && PUBLISHED.includes(complaint.status),
    canAddNote: isOfficer && complaint.status === 'approved',
    canEdit: isOwner && EDITABLE.includes(complaint.status),
    canWithdraw: isOwner && EDITABLE.includes(complaint.status),
    canResubmit: isOwner && RESUBMITTABLE.includes(complaint.status),
    canDelete: isOwner && DELETABLE.includes(complaint.status)
  };
  // The typed address, review notes and deadlines stay between the reporter and the Admin.
  if (insider) {
    Object.assign(view, {
      address: complaint.address,
      suggestedCategory: complaint.suggestedCategory,
      withdrawalReason: complaint.withdrawalReason || null,
      reviewDueAt: complaint.reviewDueAt,
      overdue: isOverdue(complaint),
      updatedAt: complaint.updatedAt,
      history: complaint.history.map(h => ({ action: h.action, note: h.note || null, at: h.at }))
    });
  }
  // The routed department's officer needs the typed address to inspect the site.
  if (isOfficer && !insider) view.address = complaint.address;
  const reporter = complaint.reporter.name ? { id: complaint.reporter.id, name: complaint.reporter.name } : null;
  // Only the Government Admin sees who filed an anonymous complaint.
  if (isAdmin) Object.assign(view, { reporter, suggestedPriority: complaint.suggestedPriority || suggestPriority(complaint) });
  else if (!isOwner && !complaint.anonymous && reporter) view.reporter = { name: reporter.name };
  return view;
}

function publicView(complaint) {
  const { id, title, category, status, publicSummary, publicArea, approvedAt } = complaint;
  return { id, title, category, status, publicSummary, publicArea, approvedAt };
}

function locationFrom({ latitude, longitude }) {
  if (latitude === undefined || latitude === '' || longitude === undefined || longitude === '') return undefined;
  return { type: 'Point', coordinates: [Number(longitude), Number(latitude)] };
}

async function inTransaction(work) {
  const session = await mongoose.startSession();
  try {
    return await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
}

async function create(user, body, uploads) {
  checkImages(uploads);
  const submittedAt = new Date();
  return inTransaction(async session => {
    const images = await saveImages(uploads, user._id, session);
    const [complaint] = await Complaint.create([{
      reporter: user._id,
      title: body.title,
      description: body.description,
      category: body.category,
      suggestedCategory: suggestCategory(body.title + ' ' + body.description).category,
      severity: body.severity,
      address: body.address,
      location: locationFrom(body),
      anonymous: body.anonymous === 'true',
      images,
      reviewDueAt: new Date(submittedAt.getTime() + REVIEW_WINDOW_MS),
      history: [{ action: 'submitted', by: user._id, at: submittedAt }]
    }], { session });
    await recordAudit({ actor: user._id, action: 'complaint.submitted', targetType: 'Complaint', targetId: complaint._id }, session);
    return complaint;
  });
}

function listMine(user) {
  return Complaint.find({ reporter: user._id, deletedAt: null }).sort({ createdAt: -1 });
}

async function listPublic(limit = 12) {
  const approved = await Complaint.find({ status: { $in: PUBLISHED }, deletedAt: null }).sort({ approvedAt: -1 }).limit(limit)
    .select('title category status publicSummary publicArea approvedAt');
  return approved.map(publicView);
}

// Unapproved complaints are private to the reporter and the Admin; approved ones are open to every signed-in user.
function canSee(complaint, user) {
  return PUBLISHED.includes(complaint.status) || user.role === 'government_admin' || String(complaint.reporter._id || complaint.reporter) === String(user._id);
}

async function findVisible(id, user) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'Complaint not found');
  const complaint = await Complaint.findOne({ _id: id, deletedAt: null }).populate('reporter', 'name').populate('department', 'name');
  if (!complaint || !canSee(complaint, user)) throw new AppError(404, 'Complaint not found');
  return complaint;
}

// Applies a change only while the complaint is still in an allowed state, so two requests cannot race past the check.
async function changeOwn(id, user, allowedStatuses, update, session) {
  const filter = { _id: id, reporter: user._id, deletedAt: null, status: { $in: allowedStatuses } };
  const updated = await Complaint.findOneAndUpdate(filter, update, { returnDocument: 'after', runValidators: true, session });
  if (updated) return updated;
  const existing = mongoose.isValidObjectId(id) && await Complaint.findOne({ _id: id, reporter: user._id, deletedAt: null }).session(session);
  if (!existing) throw new AppError(404, 'Complaint not found');
  throw new AppError(409, 'This complaint can no longer be changed');
}

const EDIT_FIELDS = ['title', 'description', 'category', 'severity', 'address'];

async function update(id, user, body, uploads) {
  if (uploads.length) checkImages(uploads);
  return inTransaction(async session => {
    const existing = mongoose.isValidObjectId(id) && await Complaint.findOne({ _id: id, reporter: user._id, deletedAt: null }).session(session);
    if (!existing) throw new AppError(404, 'Complaint not found');
    // Only values that actually differ are saved and recorded in the audit log.
    const set = {};
    for (const field of EDIT_FIELDS) if (body[field] !== undefined && body[field] !== existing[field]) set[field] = body[field];
    if (body.anonymous !== undefined && (body.anonymous === 'true') !== existing.anonymous) set.anonymous = body.anonymous === 'true';
    const change = { $set: set };
    const location = locationFrom(body);
    const current = existing.location?.coordinates;
    const samePoint = location && current && current[0] === location.coordinates[0] && current[1] === location.coordinates[1];
    if (location && !samePoint) set.location = location;
    else if (!location && body.clearLocation === 'true' && current) change.$unset = { location: 1 };
    if (uploads.length) set.images = await saveImages(uploads, user._id, session);
    if (!Object.keys(set).length && !change.$unset) throw new AppError(400, 'There are no changes to save');
    const complaint = await changeOwn(id, user, EDITABLE, change, session);
    if (uploads.length) await File.deleteMany({ _id: { $in: existing.images }, owner: user._id }, { session });
    const changed = [...Object.keys(set), ...(change.$unset ? ['location'] : [])];
    await recordAudit({ actor: user._id, action: 'complaint.edited', targetType: 'Complaint', targetId: complaint._id, details: { changed } }, session);
    return complaint;
  });
}

// Sends a rejected or clarification-requested complaint back for review with a fresh 72-hour deadline.
async function resubmit(id, user, message) {
  return inTransaction(async session => {
    const existing = mongoose.isValidObjectId(id) && await Complaint.findOne({ _id: id, reporter: user._id, deletedAt: null }).session(session);
    if (!existing) throw new AppError(404, 'Complaint not found');
    if (existing.status === 'clarification_requested' && !message) throw new AppError(400, 'Answer the Admin’s question before resubmitting');
    const now = new Date();
    const complaint = await changeOwn(id, user, RESUBMITTABLE, {
      $set: { status: 'pending_review', reviewDueAt: new Date(now.getTime() + REVIEW_WINDOW_MS) },
      $push: { history: { action: 'resubmitted', note: message || undefined, by: user._id, at: now } }
    }, session);
    await recordAudit({ actor: user._id, action: 'complaint.resubmitted', targetType: 'Complaint', targetId: complaint._id, details: { after: existing.status } }, session);
    return complaint;
  });
}

async function withdraw(id, user, reason) {
  return inTransaction(async session => {
    const complaint = await changeOwn(id, user, EDITABLE, {
      $set: { status: 'withdrawn', withdrawalReason: reason },
      $push: { history: { action: 'withdrawn', note: reason, by: user._id, at: new Date() } }
    }, session);
    await recordAudit({ actor: user._id, action: 'complaint.withdrawn', targetType: 'Complaint', targetId: complaint._id, details: { reason } }, session);
    return complaint;
  });
}

async function remove(id, user) {
  return inTransaction(async session => {
    const complaint = await changeOwn(id, user, DELETABLE, { deletedAt: new Date() }, session);
    await recordAudit({ actor: user._id, action: 'complaint.deleted', targetType: 'Complaint', targetId: complaint._id }, session);
  });
}

// A file is readable by whoever may see the complaint it belongs to.
async function readImage(fileId, user) {
  if (!mongoose.isValidObjectId(fileId)) throw new AppError(404, 'File not found');
  const complaint = await Complaint.findOne({ images: fileId, deletedAt: null }).select('reporter status');
  if (!complaint || !canSee(complaint, user)) throw new AppError(404, 'File not found');
  const file = await File.findById(fileId).select('+data');
  if (!file) throw new AppError(404, 'File not found');
  return file;
}

module.exports = {
  CATEGORIES, PUBLISHED, REVIEW_WINDOW_MS, suggestCategory, suggestPriority, isOverdue, isDepartmentOfficer, toView, inTransaction,
  create, listMine, listPublic, findVisible, update, resubmit, withdraw, remove, readImage
};
