// Vercel Function: every /api/* request is rewritten here and handled by the same Express app used locally.
const app = require('../server/src/app');
const { connectDatabase } = require('../server/src/config/database');
const { ensureDepartments } = require('../server/src/modules/departments/departments.service');

// One connection per warm function instance; a failed attempt is retried on the next request.
let ready = null;
function prepare() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) return Promise.reject(new Error('JWT_SECRET must be at least 32 characters'));
  ready ??= connectDatabase(process.env.MONGODB_URI).then(ensureDepartments).catch(err => {
    ready = null;
    throw err;
  });
  return ready;
}

module.exports = async (req, res) => {
  try {
    await prepare();
  } catch (err) {
    console.error('Startup failed:', err.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    return res.end(JSON.stringify({ success: false, message: 'CivicConnect is temporarily unavailable. Please try again shortly.' }));
  }
  return app(req, res);
};
