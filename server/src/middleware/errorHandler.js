class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

function errorHandler(err, _req, res, _next) {
  if (err instanceof AppError) return res.status(err.status).json({ success: false, message: err.message });
  if (err.name === 'MulterError') {
    const message = err.code === 'LIMIT_FILE_SIZE' ? 'Each photo must be 2 MB or smaller'
      : ['LIMIT_FILE_COUNT', 'LIMIT_UNEXPECTED_FILE'].includes(err.code) ? 'Add 1 to 3 photos' : 'The upload could not be read';
    return res.status(400).json({ success: false, message });
  }
  if (err.type === 'entity.parse.failed') return res.status(400).json({ success: false, message: 'Request body is not valid JSON' });
  if (err.type === 'entity.too.large') return res.status(413).json({ success: false, message: 'Request body is too large' });
  console.error(err);
  res.status(500).json({ success: false, message: 'Something went wrong. Please try again.' });
}

module.exports = { AppError, errorHandler };
