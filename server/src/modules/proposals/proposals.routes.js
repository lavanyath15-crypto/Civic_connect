const { Router } = require('express');
const { body } = require('express-validator');
const multer = require('multer');
const challenges = require('../universities/challenges.service');
const proposals = require('./proposals.service');
const completion = require('../universities/completion.service');
const { MAX_IMAGE_BYTES } = require('../files/files.service');
const { authenticate } = require('../../middleware/authenticate');
const { authorize } = require('../../middleware/authorize');
const { validate } = require('../../middleware/validate');

// Mounted at /api/v1, so every path is written out in full.
const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE_BYTES, files: 1, fields: 10, fieldSize: 16 * 1024 } }).array('image', 1);
const admin = [authenticate, authorize('government_admin')];
const university = [authenticate, authorize('university_admin')];

const title = optional => (optional ? body('title').optional() : body('title')).isString().trim().isLength({ min: 3, max: 150 }).withMessage('Title must be 3–150 characters');
const summary = optional => (optional ? body('summary').optional() : body('summary')).isString().trim().isLength({ min: 10, max: 3000 }).withMessage('Summary must be 10–3000 characters');

async function adminChallenge(req, res) {
  const challenge = await challenges.findChallenge(req.params.id);
  const list = await proposals.listForChallenge(challenge._id);
  const view = { ...challenges.challengeView(challenge, { admin: true }), completions: completion.completionsView(challenge) };
  res.json({ success: true, data: { challenge: view, proposals: list.map(p => proposals.proposalView(p, req.user, challenge)) } });
}

async function sendProposal(req, res, proposal, status = 200) {
  const challenge = await challenges.findChallenge(proposal.challenge);
  res.status(status).json({ success: true, data: proposals.proposalView(proposal, req.user, challenge) });
}

// Government Admin
router.get('/admin/challenges', admin, async (req, res) => {
  res.json({ success: true, data: await challenges.listForAdmin({ complaintId: req.query.complaint }) });
});

const createRules = [
  body('complaintId').isString(),
  body('requirements').isString().trim().isLength({ min: 3, max: 2000 }).withMessage('Requirements must be 3–2000 characters'),
  body('deadline').isISO8601().withMessage('Choose a valid deadline'),
  body('universityIds').isArray({ min: 1 }).withMessage('Choose at least one university'),
  validate
];
async function createChallenge(req, res) {
  const challenge = await challenges.create(req.user, req.body);
  res.status(201).json({ success: true, data: { id: challenge.id } });
}

router.post('/admin/challenges', admin, createRules, createChallenge);

// Government Admin, or the officer of the complaint's department: open a complaint to universities and see that invitation round.
const adminOrOfficer = [authenticate, authorize('government_admin', 'department_officer')];
router.post('/challenges', adminOrOfficer, createRules, createChallenge);
router.get('/challenges', adminOrOfficer, async (req, res) => {
  res.json({ success: true, data: await challenges.listForComplaint(req.user, req.query.complaint) });
});

router.get('/admin/challenges/:id', admin, adminChallenge);

router.post('/admin/challenges/:id/invite', admin, body('universityIds').isArray({ min: 1 }).withMessage('Choose at least one university'), validate, async (req, res, next) => {
  await challenges.invite(req.user, req.params.id, req.body.universityIds);
  return adminChallenge(req, res, next);
});

router.patch('/admin/challenges/:id/deadline', admin, body('deadline').isISO8601().withMessage('Choose a valid deadline'), validate, async (req, res, next) => {
  await challenges.extendDeadline(req.user, req.params.id, req.body.deadline);
  return adminChallenge(req, res, next);
});

router.post('/admin/challenges/:id/verify', admin, async (req, res, next) => {
  await completion.verify(req.user, req.params.id);
  return adminChallenge(req, res, next);
});

router.post('/admin/challenges/:id/reject-completion', admin,
  body('reason').isString().trim().isLength({ min: 3, max: 1000 }).withMessage('Give a reason (3–1000 characters)'), validate,
  async (req, res, next) => {
    await completion.rejectCompletion(req.user, req.params.id, req.body.reason);
    return adminChallenge(req, res, next);
  });

router.post('/admin/proposals/:id/request-changes', admin,
  body('note').isString().trim().isLength({ min: 3, max: 1000 }).withMessage('Describe the changes needed (3–1000 characters)'), validate,
  async (req, res) => sendProposal(req, res, await proposals.requestChanges(req.params.id, req.user, req.body.note)));

router.post('/admin/proposals/:id/select', admin, async (req, res) => sendProposal(req, res, await proposals.select(req.params.id, req.user)));

// University Admin
router.get('/universities/mine/challenges', university, async (req, res) => {
  const list = await challenges.listForUniversity(req.user);
  const rows = await Promise.all(list.map(async c => {
    const own = await proposals.findOwnForChallenge(c._id, req.user);
    return { ...challenges.challengeView(c), proposalStatus: own ? proposals.effectiveStatus(own) : null };
  }));
  res.json({ success: true, data: rows });
});

async function universityChallenge(req, res) {
  const challenge = await challenges.findForUniversity(req.params.id, req.user);
  const own = await proposals.findOwnForChallenge(challenge._id, req.user);
  const view = challenges.challengeView(challenge);
  // Only the university that accepted the challenge sees and manages its completion.
  if (own?.status === 'accepted') Object.assign(view, { completions: completion.completionsView(challenge), canMarkComplete: challenge.status === 'accepted' });
  res.json({ success: true, data: { challenge: view, proposal: own ? proposals.proposalView(own, req.user, challenge) : null } });
}

router.get('/universities/mine/challenges/:id', university, universityChallenge);

router.post('/universities/mine/challenges/:id/complete', university, upload,
  body('note').isString().trim().isLength({ min: 10, max: 2000 }).withMessage('Describe the finished work (10–2000 characters)'), validate,
  async (req, res, next) => {
    await completion.markComplete(req.user, req.params.id, req.body.note, req.files || []);
    return universityChallenge(req, res, next);
  });

router.post('/proposals', university, upload, body('challengeId').isString(), title(false), summary(false), validate,
  async (req, res) => sendProposal(req, res, await proposals.submit(req.user, req.body.challengeId, req.body, req.files || []), 201));

router.post('/proposals/:id/revise', university, upload, title(true), summary(true), validate,
  async (req, res) => sendProposal(req, res, await proposals.revise(req.params.id, req.user, req.body, req.files || [])));

router.post('/proposals/:id/accept', university, async (req, res) => sendProposal(req, res, await proposals.respond(req.params.id, req.user, true)));

router.post('/proposals/:id/decline', university,
  body('reason').optional().isString().trim().isLength({ max: 500 }).withMessage('Keep the reason under 500 characters'), validate,
  async (req, res) => sendProposal(req, res, await proposals.respond(req.params.id, req.user, false, req.body.reason)));

module.exports = router;
