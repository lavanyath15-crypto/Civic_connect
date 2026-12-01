const express = require('express');
const helmet = require('helmet');
const { errorHandler } = require('./middleware/errorHandler');
const app = express();

app.disable('x-powered-by');
// On Vercel, requests arrive through one proxy hop; trusting it gives each visitor their own rate limit.
if (process.env.VERCEL) app.set('trust proxy', 1);
app.use(helmet());
app.use(express.json({ limit: '64kb' }));
app.get('/api/v1/health', (_req, res) => res.json({ status: 'alive' }));
app.use('/api/v1/auth', require('./modules/auth/auth.routes'));
app.use('/api/v1/departments', require('./modules/departments/departments.routes'));
app.use('/api/v1/universities', require('./modules/universities/universities.routes'));
app.use('/api/v1/complaints', require('./modules/complaints/complaints.routes'));
app.use('/api/v1/admin/complaints', require('./modules/complaints/review.routes'));
app.use('/api/v1/files', require('./modules/files/files.routes'));
app.use('/api/v1/analytics', require('./modules/analytics/analytics.routes'));
app.use('/api/v1', require('./modules/departments/officers.routes'));
app.use('/api/v1', require('./modules/proposals/proposals.routes'));
app.use((_req, res) => res.status(404).json({ success: false, message: 'Route not found' }));
app.use(errorHandler);
module.exports = app;
