const { Router } = require('express');
const { body, query } = require('express-validator');
const review = require('./review.service');
const { toView, CATEGORIES } = require('./complaints.service');
const { SEVERITIES } = require('./Complaint.model');
const { authenticate } = require('../../middleware/authenticate');
const { authorize } = require('../../middleware/authorize');
const { validate } = require('../../middleware/validate');

const router = Router();
router.use(authenticate, authorize('government_admin'));

const send = (req, res, complaint) => res.json({ success: true, data: toView(complaint, req.user) });
const oneLine = (field, label, max) => body(field).isString().trim().isLength({ min: 3, max }).withMessage(`${label} must be 3–${max} characters`);

router.get('/', query('status').optional().isIn([...review.QUEUES, 'all']), validate, async (req, res) => {
  const list = await review.listForReview(req.query.status);
  res.json({ success: true, data: list.map(c => toView(c, req.user)) });
});

router.post('/:id/approve',
  body('category').isIn(CATEGORIES.map(c => c.key)).withMessage('Confirm the category'),
  body('priority').isIn(SEVERITIES).withMessage('Choose the final priority'),
  oneLine('publicSummary', 'Public summary', 400),
  oneLine('publicArea', 'General area', 120),
  validate,
  async (req, res) => send(req, res, await review.approve(req.params.id, req.user, req.body)));

router.post('/:id/route', body('departmentId').isString().withMessage('Choose a department'), validate,
  async (req, res) => send(req, res, await review.route(req.params.id, req.user, req.body.departmentId)));

router.post('/:id/reject', oneLine('reason', 'Rejection reason', 1000), validate,
  async (req, res) => send(req, res, await review.reject(req.params.id, req.user, req.body.reason)));

router.post('/:id/clarification', oneLine('question', 'Question', 1000), validate,
  async (req, res) => send(req, res, await review.requestClarification(req.params.id, req.user, req.body.question)));

module.exports = router;
