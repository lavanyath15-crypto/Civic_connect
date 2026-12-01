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
const Complaint = require('../src/modules/complaints/Complaint.model');
const User = require('../src/modules/users/User.model');
const DepartmentNote = require('../src/modules/departments/DepartmentNote.model');

let base, server, replSet, departments;
const tokens = {};
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 1)]);

async function call(method, path, { token, json, form } = {}) {
  const headers = {};
  if (token) headers.authorization = 'Bearer ' + token;
  let body = form;
  if (json) { headers['content-type'] = 'application/json'; body = JSON.stringify(json); }
  const res = await fetch(base + path, { method, headers, body });
  const type = res.headers.get('content-type') || '';
  return { status: res.status, body: type.includes('json') ? await res.json() : null };
}

async function submit(fields = {}) {
  const form = new FormData();
  const values = { title: 'Deep pothole on College Road', description: 'A deep pothole is damaging vehicles every day.', category: 'roads', severity: 'high', address: '14 College Road, near gate 2', ...fields };
  for (const [key, value] of Object.entries(values)) form.append(key, value);
  form.append('images', new Blob([PNG], { type: 'image/png' }), 'a.png');
  return (await call('POST', '/complaints', { token: tokens.citizen, form })).body.data;
}

async function approved(category, fields = {}) {
  const c = await submit({ category, ...fields });
  const res = await call('POST', `/admin/complaints/${c.id}/approve`, { token: tokens.admin, json: { category, priority: 'high', publicSummary: 'A public problem summary.', publicArea: 'College Road area' } });
  assert.equal(res.status, 200);
  return res.body.data;
}

const register = async (name, email, role, extra = {}) => (await call('POST', '/auth/register', { json: { name, email, password: 'password123', role, ...extra } })).body.data.token;
const login = async (email, password = 'password123') => (await call('POST', '/auth/login', { json: { email, password } })).body.data.token;

test.before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connectDatabase(replSet.getUri(), { dbName: 'civicconnect_routing_test' });
  await ensureDepartments();
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
  departments = Object.fromEntries((await call('GET', '/departments')).body.data.map(d => [d.category, d]));
  tokens.citizen = await register('Asha Citizen', 'asha@example.com', 'citizen');
  tokens.other = await register('Ravi Citizen', 'ravi@example.com', 'citizen');
  tokens.roads = await register('Omar Roads', 'omar@gov.in', 'department_officer', { organizationId: departments.roads.id });
  tokens.water = await register('Wen Water', 'wen@gov.in', 'department_officer', { organizationId: departments.water.id });
  await auth.createGovernmentAdmin({ name: 'Gov Admin', email: 'admin@gov.in', password: 'admin-password-1' });
  tokens.admin = await login('admin@gov.in', 'admin-password-1');
});

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect();
  await replSet.stop();
});

test('approval routes a complaint to its category department automatically', async () => {
  const c = await approved('roads');
  assert.equal(c.department.name, 'Public Works Department');
  const stored = await Complaint.findById(c.id);
  assert.deepEqual(stored.history.map(h => h.action), ['submitted', 'approved', 'routed']);
  assert.ok(stored.routedAt);
});

test('Other has no department and waits in the Needs routing list', async () => {
  const c = await approved('other', { title: 'Stray cattle blocking the market' });
  assert.equal(c.department, null);
  const list = await call('GET', '/admin/complaints?status=unrouted', { token: tokens.admin });
  assert.deepEqual(list.body.data.map(x => x.id), [c.id]);
  const summary = await call('GET', '/analytics/admin', { token: tokens.admin });
  assert.equal(summary.body.data.unrouted, 1);
  const routed = await call('POST', `/admin/complaints/${c.id}/route`, { token: tokens.admin, json: { departmentId: departments.roads.id } });
  assert.equal(routed.status, 200);
  assert.equal(routed.body.data.department.name, 'Public Works Department');
  assert.equal((await call('GET', '/admin/complaints?status=unrouted', { token: tokens.admin })).body.data.length, 0);
});

test('routing rules: Admin only, approved only, a real department, no same-department repeat', async () => {
  const c = await approved('roads');
  const path = `/admin/complaints/${c.id}/route`;
  assert.equal((await call('POST', path, { token: tokens.roads, json: { departmentId: departments.water.id } })).status, 403);
  assert.equal((await call('POST', path, { token: tokens.admin, json: { departmentId: departments.roads.id } })).status, 409);
  assert.equal((await call('POST', path, { token: tokens.admin, json: { departmentId: 'nope' } })).status, 400);
  const pending = await submit();
  assert.equal((await call('POST', `/admin/complaints/${pending.id}/route`, { token: tokens.admin, json: { departmentId: departments.roads.id } })).status, 409);
  const moved = await call('POST', path, { token: tokens.admin, json: { departmentId: departments.water.id } });
  assert.equal(moved.body.data.department.name, 'Water Supply Department');
  const history = (await Complaint.findById(c.id)).history.filter(h => h.action === 'routed').map(h => h.note);
  assert.deepEqual(history, ['Public Works Department', 'Water Supply Department']);
});

test('officers see only their department’s approved complaints, with the typed address', async () => {
  const roads = await call('GET', '/departments/mine/complaints', { token: tokens.roads });
  assert.equal(roads.status, 200);
  assert.ok(roads.body.data.length >= 1);
  assert.ok(roads.body.data.every(c => c.department.name === 'Public Works Department' && c.status === 'approved'));
  assert.equal(roads.body.data[0].address, '14 College Road, near gate 2');
  assert.equal(roads.body.data[0].reporter.name, 'Asha Citizen');
  assert.equal(roads.body.data[0].canAddNote, true);
  const pending = await submit();
  assert.equal((await call('GET', '/complaints/' + pending.id, { token: tokens.roads })).status, 404);
  assert.equal((await call('GET', '/departments/mine/complaints', { token: tokens.citizen })).status, 403);
  const other = await call('GET', '/complaints/' + roads.body.data[0].id, { token: tokens.other });
  assert.equal(other.body.data.address, undefined);
  assert.equal(other.body.data.canReadNotes, false);
});

test('anonymous reporters stay hidden from officers', async () => {
  const c = await approved('roads', { anonymous: 'true' });
  const view = await call('GET', '/complaints/' + c.id, { token: tokens.roads });
  assert.equal(view.body.data.reporter, undefined);
  assert.equal(view.body.data.address, '14 College Road, near gate 2');
});

test('only the current department officer adds notes; only they and the Admin read them', async () => {
  const c = await approved('roads');
  const path = `/complaints/${c.id}/notes`;
  const note = { observation: 'Pothole is 40 cm wide and 15 cm deep.', recommendation: 'Patch with cold mix within a week.' };
  assert.equal((await call('POST', path, { token: tokens.water, json: note })).status, 403);
  assert.equal((await call('POST', path, { token: tokens.citizen, json: note })).status, 403);
  assert.equal((await call('POST', path, { token: tokens.admin, json: note })).status, 403);
  assert.equal((await call('POST', path, { token: tokens.roads, json: { observation: 'x', recommendation: note.recommendation } })).status, 400);
  const added = await call('POST', path, { token: tokens.roads, json: note });
  assert.equal(added.status, 201);
  assert.deepEqual(added.body.data.map(n => [n.author, n.department, n.observation]), [['Omar Roads', 'Public Works Department', note.observation]]);
  assert.equal((await call('GET', path, { token: tokens.admin })).body.data.length, 1);
  assert.equal((await call('GET', path, { token: tokens.water })).status, 404);
  assert.equal((await call('GET', path, { token: tokens.citizen })).status, 403);
  const list = await call('GET', '/departments/mine/complaints', { token: tokens.roads });
  assert.equal(list.body.data.find(x => x.id === c.id).noteCount, 1);
  await call('POST', `/admin/complaints/${c.id}/route`, { token: tokens.admin, json: { departmentId: departments.water.id } });
  assert.equal((await call('POST', path, { token: tokens.roads, json: note })).status, 403);
  const forWater = await call('GET', path, { token: tokens.water });
  assert.equal(forWater.body.data.length, 1);
  const summary = await call('GET', '/analytics/officer', { token: tokens.roads });
  assert.ok(summary.body.data.total >= 1 && summary.body.data.withNotes <= summary.body.data.total);
});

test('removing an officer makes them a citizen, keeps their notes and frees the department', async () => {
  const oldToken = tokens.roads;
  const removed = await call('POST', `/admin/departments/${departments.roads.id}/remove-officer`, { token: tokens.admin });
  assert.equal(removed.status, 200);
  assert.equal((await call('GET', '/auth/me', { token: oldToken })).status, 401);
  const omar = await User.findOne({ email: 'omar@gov.in' });
  assert.deepEqual([omar.role, omar.organization, omar.status], ['citizen', null, 'active']);
  const relogin = await login('omar@gov.in');
  assert.equal((await call('GET', '/departments/mine/complaints', { token: relogin })).status, 403);
  assert.ok(await DepartmentNote.exists({ author: omar._id }));
  assert.equal((await call('POST', `/admin/departments/${departments.roads.id}/remove-officer`, { token: tokens.admin })).status, 409);
  const fresh = await register('Nina New', 'nina@gov.in', 'department_officer', { organizationId: departments.roads.id });
  assert.ok(fresh);
  const overview = await call('GET', '/admin/departments', { token: tokens.admin });
  const roads = overview.body.data.find(d => d.category === 'roads');
  assert.equal(roads.officer.name, 'Nina New');
  assert.deepEqual(roads.previousOfficers.map(p => p.name), ['Omar Roads']);
  assert.equal((await call('GET', '/admin/departments', { token: fresh })).status, 403);
});
