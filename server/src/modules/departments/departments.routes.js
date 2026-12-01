const { Router } = require('express');
const { listDepartments } = require('./departments.service');

const router = Router();

router.get('/', async (_req, res) => {
  res.json({ success: true, data: await listDepartments() });
});

module.exports = router;
