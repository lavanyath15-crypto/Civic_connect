const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-hs256-signing';
const app = require('../src/app');
const { connectDatabase } = require('../src/config/database');
const { ensureDepartments } = require('../src/modules/departments/departments.service');
const auth = require('../src/modules/auth/auth.service');
const User = require('../src/modules/users/User.model');
const AuditLog = require('../src/modules/audit/AuditLog.model');

let base, server, replSet;

test.before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connectDatabase(replSet.getUri(), { dbName: 'civicconnect_test' });
  await ensureDepartments();
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
});

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect();
  await replSet.stop();
});

async function call(method, path, body, token) {
  const headers = { 'content-type': 'application/json' };
  if (token) headers.authorization = 'Bearer ' + token;
  const res = await fetch(base + path, { method, headers, body: body && JSON.stringify(body) });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

const citizen = { name: 'Asha Citizen', email: 'Asha@Example.com', password: 'correct horse', role: 'citizen' };

test('citizen registers, is active immediately and reads their session', async () => {
  const reg = await call('POST', '/auth/register', citizen);
  assert.equal(reg.status, 201);
  assert.equal(reg.body.data.user.email, 'asha@example.com');
  assert.equal(reg.body.data.user.status, 'active');
  assert.equal(reg.body.data.user.passwordHash, undefined);
  const me = await call('GET', '/auth/me', null, reg.body.data.token);
  assert.equal(me.status, 200);
  assert.equal(me.body.data.user.role, 'citizen');
  const stored = await User.findOne({ email: 'asha@example.com' }).select('+passwordHash');
  assert.notEqual(stored.passwordHash, citizen.password);
  assert.ok(await AuditLog.exists({ action: 'account.registered', targetId: stored._id }));
});

test('registration rejects duplicates, bad input and the Government Admin role', async () => {
  assert.equal((await call('POST', '/auth/register', { ...citizen, email: 'ASHA@example.com' })).status, 409);
  assert.equal((await call('POST', '/auth/register', { ...citizen, email: 'x@example.com', role: 'government_admin' })).status, 400);
  assert.equal((await call('POST', '/auth/register', { ...citizen, email: 'not-an-email' })).status, 400);
  assert.equal((await call('POST', '/auth/register', { ...citizen, email: 'y@example.com', password: 'short' })).status, 400);
  assert.equal((await call('POST', '/auth/register', { ...citizen, email: 'z@example.com', password: 'é'.repeat(40) })).status, 400);
  assert.equal(await User.countDocuments({ role: 'government_admin' }), 0);
});

test('login accepts correct credentials only', async () => {
  assert.equal((await call('POST', '/auth/login', { email: 'asha@example.com', password: 'wrong password' })).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: 'nobody@example.com', password: 'whatever1' })).status, 401);
  const ok = await call('POST', '/auth/login', { email: 'ASHA@example.com', password: citizen.password });
  assert.equal(ok.status, 200);
  assert.ok(ok.body.data.token);
});

test('protected routes reject missing, forged and expired tokens', async () => {
  assert.equal((await call('GET', '/auth/me')).status, 401);
  assert.equal((await call('GET', '/auth/me', null, 'not-a-token')).status, 401);
  const jwt = require('jsonwebtoken');
  const user = await User.findOne({ email: 'asha@example.com' });
  const expired = jwt.sign({ sub: user.id, v: 0 }, process.env.JWT_SECRET, { expiresIn: -10 });
  assert.equal((await call('GET', '/auth/me', null, expired)).status, 401);
  const forged = jwt.sign({ sub: user.id, v: 0 }, 'some-other-secret-of-sufficient-length!!');
  assert.equal((await call('GET', '/auth/me', null, forged)).status, 401);
});

test('university admin creates a university that faculty and students join', async () => {
  const uni = await call('POST', '/auth/register', { name: 'Uma Admin', email: 'uma@uni.edu', password: 'university1', role: 'university_admin', organizationName: 'City  Engineering College' });
  assert.equal(uni.status, 201);
  assert.equal(uni.body.data.user.organization.type, 'university');
  const dup = await call('POST', '/auth/register', { name: 'Other Admin', email: 'other@uni.edu', password: 'university1', role: 'university_admin', organizationName: 'city engineering college' });
  assert.equal(dup.status, 409);
  assert.equal(await User.exists({ email: 'other@uni.edu' }), null);
  const reusedEmail = await call('POST', '/auth/register', { name: 'Uma Again', email: 'uma@uni.edu', password: 'university1', role: 'university_admin', organizationName: 'Orphan Institute' });
  assert.equal(reusedEmail.status, 409);
  const list = await call('GET', '/universities');
  assert.equal(list.body.data.length, 1);
  const student = await call('POST', '/auth/register', { name: 'Sam Student', email: 'sam@uni.edu', password: 'student123', role: 'student', organizationId: list.body.data[0].id });
  assert.equal(student.status, 201);
  assert.equal(student.body.data.user.organization.name, 'City Engineering College');
  const departments = await call('GET', '/departments');
  const wrongType = await call('POST', '/auth/register', { name: 'Fay Faculty', email: 'fay@uni.edu', password: 'faculty123', role: 'faculty_mentor', organizationId: departments.body.data[0].id });
  assert.equal(wrongType.status, 400);
  assert.equal((await call('POST', '/auth/register', { name: 'Fay Faculty', email: 'fay@uni.edu', password: 'faculty123', role: 'faculty_mentor', organizationId: 'bad' })).status, 400);
});

test('each department accepts only one active officer', async () => {
  const departments = await call('GET', '/departments');
  assert.deepEqual(departments.body.data.map(d => d.category).sort(), ['electricity', 'garbage', 'roads', 'water']);
  const roads = departments.body.data.find(d => d.category === 'roads');
  const first = await call('POST', '/auth/register', { name: 'Omar Officer', email: 'omar@gov.in', password: 'officer123', role: 'department_officer', organizationId: roads.id });
  assert.equal(first.status, 201);
  const second = await call('POST', '/auth/register', { name: 'Olga Officer', email: 'olga@gov.in', password: 'officer123', role: 'department_officer', organizationId: roads.id });
  assert.equal(second.status, 409);
  assert.equal(second.body.message, 'This department already has an active officer');
  const after = await call('GET', '/departments');
  assert.equal(after.body.data.find(d => d.category === 'roads').hasOfficer, true);
});

test('changing the password revokes old sessions and logout revokes the new one', async () => {
  const login = await call('POST', '/auth/login', { email: 'asha@example.com', password: citizen.password });
  const oldToken = login.body.data.token;
  assert.equal((await call('POST', '/auth/change-password', { currentPassword: 'wrong pass', newPassword: 'new password 1' }, oldToken)).status, 400);
  const changed = await call('POST', '/auth/change-password', { currentPassword: citizen.password, newPassword: 'new password 1' }, oldToken);
  assert.equal(changed.status, 200);
  assert.equal((await call('GET', '/auth/me', null, oldToken)).status, 401);
  const newToken = changed.body.data.token;
  assert.equal((await call('GET', '/auth/me', null, newToken)).status, 200);
  assert.equal((await call('POST', '/auth/login', { email: 'asha@example.com', password: citizen.password })).status, 401);
  assert.equal((await call('POST', '/auth/logout', null, newToken)).status, 204);
  assert.equal((await call('GET', '/auth/me', null, newToken)).status, 401);
});

test('suspended accounts cannot log in or use existing sessions', async () => {
  const login = await call('POST', '/auth/login', { email: 'sam@uni.edu', password: 'student123' });
  await User.updateOne({ email: 'sam@uni.edu' }, { status: 'suspended' });
  assert.equal((await call('GET', '/auth/me', null, login.body.data.token)).status, 403);
  assert.equal((await call('POST', '/auth/login', { email: 'sam@uni.edu', password: 'student123' })).status, 403);
});

test('only one Government Admin can be provisioned', async () => {
  const admin = await auth.createGovernmentAdmin({ name: 'Gov Admin', email: 'admin@gov.in', password: 'admin-password-1' });
  assert.equal(admin.role, 'government_admin');
  await assert.rejects(auth.createGovernmentAdmin({ name: 'Second', email: 'second@gov.in', password: 'admin-password-2' }), /already exists/);
  await assert.rejects(User.create({ name: 'Direct', email: 'direct@gov.in', passwordHash: 'x', role: 'government_admin' }), { code: 11000 });
  assert.equal(await User.countDocuments({ role: 'government_admin' }), 1);
  await auth.resetGovernmentAdminPassword('admin-password-new');
  assert.equal((await call('POST', '/auth/login', { email: 'admin@gov.in', password: 'admin-password-1' })).status, 401);
  assert.equal((await call('POST', '/auth/login', { email: 'admin@gov.in', password: 'admin-password-new' })).status, 200);
});

test('authorize allows listed roles only', () => {
  const { authorize } = require('../src/middleware/authorize');
  const guard = authorize('government_admin');
  let result;
  guard({ user: { role: 'government_admin' } }, null, err => { result = err; });
  assert.equal(result, undefined);
  guard({ user: { role: 'citizen' } }, null, err => { result = err; });
  assert.equal(result.status, 403);
});
