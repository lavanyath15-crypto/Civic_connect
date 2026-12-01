const { Router } = require('express');
const { body } = require('express-validator');
const multer = require('multer');
const { rateLimit } = require('express-rate-limit');
const complaints = require('./complaints.service');
const { resolutionFor } = require('../universities/completion.service');
const { STAGES, ongoingFor } = require('./progress.service');
const { SEVERITIES } = require('./Complaint.model');
const { MAX_IMAGE_BYTES } = require('../files/files.service');
const { authenticate } = require('../../middleware/authenticate');
const { authorize } = require('../../middleware/authorize');
const { validate } = require('../../middleware/validate');

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_IMAGE_BYTES, files: 3, fields: 20, fieldSize: 64 * 1024 } }).array('images', 3);
const submitLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 20, message: { success: false, message: 'You have submitted many complaints recently. Please try again later' } });
const categoryKeys = complaints.CATEGORIES.map(c => c.key);

function details(optional) {
  const field = name => (optional ? body(name).optional() : body(name));
  return [
    field('title').isString().trim().isLength({ min: 5, max: 120 }).withMessage('Title must be 5–120 characters'),
    field('description').isString().trim().isLength({ min: 10, max: 4000 }).withMessage('Description must be 10–4000 characters'),
    field('category').isIn(categoryKeys).withMessage('Choose a category'),
    field('severity').isIn(SEVERITIES).withMessage('Choose how severe the problem is'),
    field('address').isString().trim().isLength({ min: 3, max: 300 }).withMessage('Address must be 3–300 characters'),
    body('anonymous').optional().isIn(['true', 'false']),
    body('latitude').optional({ values: 'falsy' }).isFloat({ min: -90, max: 90 }).withMessage('Latitude is out of range'),
    body('longitude').optional({ values: 'falsy' }).isFloat({ min: -180, max: 180 }).withMessage('Longitude is out of range'),
    body('longitude').custom((lng, { req }) => Boolean(lng) === Boolean(req.body.latitude)).withMessage('Give both latitude and longitude, or neither'),
    body('clearLocation').optional().isIn(['true', 'false'])
  ];
}

const citizenOnly = [authenticate, authorize('citizen')];
const send = (res, complaint, user, status = 200) => res.status(status).json({ success: true, data: complaints.toView(complaint, user) });

router.get('/categories', (_req, res) => {
  res.json({ success: true, data: complaints.CATEGORIES.map(({ key, label }) => ({ key, label })) });
});

router.get('/public', async (_req, res) => {
  res.json({ success: true, data: await complaints.listPublic() });
});

// Ongoing complaints with their current stage, scoped to the signed-in user's role.
router.get('/ongoing', authenticate, async (req, res) => {
  res.json({ success: true, data: { stages: STAGES, complaints: await ongoingFor(req.user) } });
});

router.post('/suggest-category', authenticate, body('text').isString().isLength({ max: 5000 }), validate, (req, res) => {
  res.json({ success: true, data: complaints.suggestCategory(req.body.text) });
});

router.post('/', citizenOnly, submitLimit, upload, details(false), validate, async (req, res) => {
  send(res, await complaints.create(req.user, req.body, req.files || []), req.user, 201);
});

router.get('/mine', citizenOnly, async (req, res) => {
  const list = await complaints.listMine(req.user);
  res.json({ success: true, data: list.map(c => complaints.toView(c, req.user)) });
});

router.get('/:id', authenticate, async (req, res) => {
  const complaint = await complaints.findVisible(req.params.id, req.user);
  const view = complaints.toView(complaint, req.user);
  if (complaint.status === 'resolved') view.resolution = await resolutionFor(complaint);
  res.json({ success: true, data: view });
});

router.patch('/:id', citizenOnly, upload, details(true), validate, async (req, res) => {
  send(res, await complaints.update(req.params.id, req.user, req.body, req.files || []), req.user);
});

router.post('/:id/withdraw', citizenOnly,
  body('reason').isString().trim().isLength({ min: 3, max: 150 }).withMessage('Give a short reason (3–150 characters)')
    .not().matches(/[\r\n]/).withMessage('Keep the reason to one line'),
  validate,
  async (req, res) => {
    send(res, await complaints.withdraw(req.params.id, req.user, req.body.reason), req.user);
  });

router.post('/:id/resubmit', citizenOnly,
  body('message').optional().isString().trim().isLength({ max: 1000 }).withMessage('Keep your message under 1000 characters'),
  validate,
  async (req, res) => {
    send(res, await complaints.resubmit(req.params.id, req.user, req.body.message), req.user);
  });

router.delete('/:id', citizenOnly, async (req, res) => {
  await complaints.remove(req.params.id, req.user);
  res.status(204).end();
});

module.exports = router;
