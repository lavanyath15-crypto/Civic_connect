// Creates the single Government Admin. Refuses if one already exists.
// Usage: `npm run admin:create`, then answer the prompts.
// ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD can be set instead to skip the prompts.
const readline = require('node:readline');
const mongoose = require('mongoose');
const { connectDatabase } = require('../src/config/database');
const { createGovernmentAdmin } = require('../src/modules/auth/auth.service');
const User = require('../src/modules/users/User.model');

function ask(query, hidden = false) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    let muted = false;
    rl._writeToOutput = text => { if (!muted) rl.output.write(text); };
    rl.question(query, answer => {
      rl.close();
      if (hidden) process.stdout.write('\n');
      resolve(answer);
    });
    muted = hidden;
  });
}

async function main() {
  await connectDatabase(process.env.MONGODB_URI);
  if (await User.exists({ role: 'government_admin' })) throw new Error('A Government Admin already exists');

  const name = (process.env.ADMIN_NAME || await ask('Admin full name: ')).trim().replace(/\s+/g, ' ');
  if (name.length < 2 || name.length > 80) throw new Error('Name must be 2–80 characters');
  const email = (process.env.ADMIN_EMAIL || await ask('Admin email: ')).trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Enter a valid email address');
  let password = process.env.ADMIN_PASSWORD;
  if (!password) {
    password = await ask('Password (8–72 characters, hidden): ', true);
    if (password !== await ask('Repeat password: ', true)) throw new Error('The passwords do not match');
  }
  if (password.length < 8 || Buffer.byteLength(password) > 72) throw new Error('Password must be 8–72 characters');

  const admin = await createGovernmentAdmin({ name, email, password });
  console.log('Government Admin created for', admin.email);
}

main()
  .catch(err => { console.error('Not created:', err.message); process.exitCode = 1; })
  .finally(() => mongoose.disconnect());
