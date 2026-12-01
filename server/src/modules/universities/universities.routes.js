const { Router } = require('express');
const { listUniversities } = require('./universities.service');

const router = Router();

router.get('/', async (_req, res) => {
  res.json({ success: true, data: await listUniversities() });
});

module.exports = router;
