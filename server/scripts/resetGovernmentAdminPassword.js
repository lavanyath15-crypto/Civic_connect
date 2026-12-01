// Sets a new password for the Government Admin and signs out all of their sessions.
// Usage: set ADMIN_PASSWORD, then run `npm run admin:reset-password`.
const mongoose = require('mongoose');
const { connectDatabase } = require('../src/config/database');
const { resetGovernmentAdminPassword } = require('../src/modules/auth/auth.service');

async function main() {
  const password = process.env.ADMIN_PASSWORD || '';
  if (password.length < 8 || Buffer.byteLength(password) > 72) throw new Error('Set ADMIN_PASSWORD (8–72 characters)');
  await connectDatabase(process.env.MONGODB_URI);
  const admin = await resetGovernmentAdminPassword(password);
  console.log('Password reset for', admin.email);
}

main()
  .catch(err => { console.error('Not reset:', err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
