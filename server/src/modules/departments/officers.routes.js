const { Router } = require('express');
const { body } = require('express-validator');
const officers = require('./officers.service');
const { toView } = require('../complaints/complaints.service');
const { authenticate } = require('../../middleware/authenticate');
const { authorize } = require('../../middleware/authorize');
const { validate } = require('../../middleware/validate');

// Mounted at /api/v1 so each path below is written out in full.
const router = Router();
const text = (field, label) => body(field).isString().trim().isLength({ min: 3, max: 2000 }).withMessage(`${label} must be 3–2000 characters`);

router.get('/complaints/:id/notes', authenticate, authorize('government_admin', 'department_officer'), async (req, res) => {
  res.json({ success: true, data: await officers.listNotes(req.params.id, req.user) });
});

router.post('/complaints/:id/notes', authenticate, authorize('department_officer'),
  text('observation', 'Observation'), text('recommendation', 'Recommended action'), validate,
  async (req, res) => {
    res.status(201).json({ success: true, data: await officers.addNote(req.params.id, req.user, req.body) });
  });

router.get('/departments/mine/complaints', authenticate, authorize('department_officer'), async (req, res) => {
  const rows = await officers.officerComplaints(req.user);
  res.json({ success: true, data: rows.map(({ complaint, noteCount }) => ({ ...toView(complaint, req.user), noteCount })) });
});

router.get('/admin/departments', authenticate, authorize('government_admin'), async (_req, res) => {
  res.json({ success: true, data: await officers.adminDepartments() });
});

router.post('/admin/departments/:id/remove-officer', authenticate, authorize('government_admin'), async (req, res) => {
  const officer = await officers.removeOfficer(req.params.id, req.user);
  res.json({ success: true, message: `${officer.name} is no longer the officer and now has a citizen account` });
});

module.exports = router;
