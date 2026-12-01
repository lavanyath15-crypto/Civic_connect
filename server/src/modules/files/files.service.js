const File = require('./File.model');
const { AppError } = require('../../middleware/errorHandler');

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// Trust the file's actual bytes, not its name or the browser's declared type.
function detectImageType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'image/png';
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'image/webp';
  return null;
}

function checkImages(uploads, { min = 1, max = 3 } = {}) {
  if (uploads.length < min || uploads.length > max) throw new AppError(400, max === 1 ? 'Add exactly one photo' : `Add ${min} to ${max} photos`);
  for (const upload of uploads) {
    if (upload.size > MAX_IMAGE_BYTES) throw new AppError(400, 'Each photo must be 2 MB or smaller');
    if (!detectImageType(upload.buffer)) throw new AppError(400, 'Photos must be JPG, PNG or WebP images');
  }
}

async function saveImages(uploads, owner, session, purpose = 'complaint_image') {
  const docs = uploads.map(u => ({ owner, purpose, mimeType: detectImageType(u.buffer), size: u.size, data: u.buffer }));
  const saved = await File.create(docs, { session, ordered: true });
  return saved.map(file => file._id);
}

module.exports = { MAX_IMAGE_BYTES, checkImages, saveImages, detectImageType };
