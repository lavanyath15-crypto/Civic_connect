const { Router } = require('express');
const mongoose = require('mongoose');
const File = require('./File.model');
const { readImage } = require('../complaints/complaints.service');
const { canReadImage: canReadProposalImage } = require('../proposals/proposals.service');
const { canReadImage: canReadCompletionImage } = require('../universities/completion.service');
const { authenticate } = require('../../middleware/authenticate');
const { AppError } = require('../../middleware/errorHandler');

const router = Router();

// Each file purpose has its own access rule; anyone else gets "not found".
async function loadFile(id, user) {
  if (!mongoose.isValidObjectId(id)) throw new AppError(404, 'File not found');
  const meta = await File.findById(id).select('purpose');
  const rules = { proposal_image: canReadProposalImage, completion_image: canReadCompletionImage };
  if (rules[meta?.purpose]) {
    if (!(await rules[meta.purpose](meta._id, user))) throw new AppError(404, 'File not found');
    return File.findById(id).select('+data');
  }
  return readImage(id, user);
}

router.get('/:id', authenticate, async (req, res) => {
  const file = await loadFile(req.params.id, req.user);
  res.set({ 'Content-Type': file.mimeType, 'Cache-Control': 'private, max-age=3600', 'Content-Disposition': 'inline' });
  res.send(file.data);
});

module.exports = router;
