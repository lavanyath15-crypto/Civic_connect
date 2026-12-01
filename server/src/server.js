const app = require('./app');
const { connectDatabase } = require('./config/database');
const { ensureDepartments } = require('./modules/departments/departments.service');

async function start() {
  if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
  await connectDatabase(process.env.MONGODB_URI);
  await ensureDepartments();
  const port = Number(process.env.PORT || 5000);
  app.listen(port, () => console.log('CivicConnect API listening on port', port));
}

start().catch(err => {
  console.error('Startup failed:', err.message);
  console.error('Check MONGODB_URI, JWT_SECRET, Atlas network access and server configuration.');
  process.exit(1);
});
