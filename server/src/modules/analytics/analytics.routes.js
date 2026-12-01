const { Router } = require('express');
const { citizenSummary } = require('./analytics.service');
const { adminSummary } = require('../complaints/review.service');
const { officerSummary } = require('../departments/officers.service');
const { authenticate } = require('../../middleware/authenticate');
const { authorize } = require('../../middleware/authorize');

const router = Router();

router.get('/citizen', authenticate, authorize('citizen'), async (req, res) => {
  res.json({ success: true, data: await citizenSummary(req.user) });
});

router.get('/admin', authenticate, authorize('government_admin'), async (_req, res) => {
  res.json({ success: true, data: await adminSummary() });
});

router.get('/officer', authenticate, authorize('department_officer'), async (req, res) => {
  res.json({ success: true, data: await officerSummary(req.user) });
});

module.exports = router;
