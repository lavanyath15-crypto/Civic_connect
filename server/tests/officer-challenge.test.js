const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-hs256-signing';
const app = require('../src/app');
const { connectDatabase } = require('../src/config/database');
const { ensureDepartments } = require('../src/modules/departments/departments.service');
const Organization = require('../src/modules/organizations/Organization.model');
const AuditLog = require('../src/modules/audit/AuditLog.model');
const auth = require('../src/modules/auth/auth.service');
const complaints = require('../src/modules/complaints/complaints.service');
const review = require('../src/modules/complaints/review.service');

let base, server, replSet, uniId, complaintId, pendingId;
const tokens = {};
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 1)]);

async function call(method, path, token, json) {
  const headers = { authorization: 'Bearer ' + token };
  if (json) headers['content-type'] = 'application/json';
  const res = await fetch(base + path, { method, headers, body: json && JSON.stringify(json) });
  return { status: res.status, body: await res.json().catch(() => null) };
}
const invite = (token, extra = {}) => call('POST', '/challenges', token, { complaintId, requirements: 'Propose a lasting fix.', deadline: new Date(Date.now() + 86400000).toISOString(), universityIds: [uniId], ...extra });

test.before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connectDatabase(replSet.getUri(), { dbName: 'civicconnect_officer_challenge_test' });
  await ensureDepartments();
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
  const reg = (name, email, role, extra) => auth.register({ name, email, password: 'password123', role, ...extra });
  const roads = await Organization.findOne({ type: 'department', category: 'roads' });
  const water = await Organization.findOne({ type: 'department', category: 'water' });
  const citizen = (await reg('Asha', 'asha@example.com', 'citizen')).user;
  await reg('Public_1', 'public_1@gov.in', 'department_officer', { organizationId: roads.id });
  await reg('Water_1', 'water_1@gov.in', 'department_officer', { organizationId: water.id });
  uniId = String((await reg('UNI_1', 'uni_1@uni.edu', 'university_admin', { organizationName: 'UNI_1 University' })).user.organization._id);
  const admin = await auth.createGovernmentAdmin({ name: 'Gov Admin', email: 'admin@gov.in', password: 'password123' });
  for (const [key, email] of [['citizen', 'asha@example.com'], ['roads', 'public_1@gov.in'], ['water', 'water_1@gov.in'], ['uni', 'uni_1@uni.edu'], ['admin', 'admin@gov.in']]) tokens[key] = (await auth.login({ email, password: 'password123' })).token;
  const img = [{ buffer: PNG, size: PNG.length }];
  const c = await complaints.create(citizen, { title: 'Deep pothole', description: 'A deep pothole on the main road.', category: 'roads', severity: 'high', address: 'Pune' }, img);
  await review.approve(c.id, admin, { category: 'roads', priority: 'high', publicSummary: 'A deep pothole.', publicArea: 'Pune' });
  complaintId = c.id;
  pendingId = (await complaints.create(citizen, { title: 'Pending pothole', description: 'Another pothole waiting for review.', category: 'roads', severity: 'low', address: 'Pune' }, img)).id;
});

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect();
  await replSet.stop();
});

test('only the officer of the routed department (or the Admin) can invite universities', async () => {
  assert.equal((await invite(tokens.water)).status, 403);
  assert.equal((await invite(tokens.citizen)).status, 403);
  assert.equal((await invite(tokens.uni)).status, 403);
  assert.equal((await invite(tokens.roads, { complaintId: pendingId })).status, 400);
  assert.equal((await invite(tokens.roads, { universityIds: [] })).status, 400);
  const created = await invite(tokens.roads);
  assert.equal(created.status, 201);
  assert.equal((await invite(tokens.roads)).status, 409);
  assert.equal((await invite(tokens.admin)).status, 409);
  const audit = await AuditLog.findOne({ action: 'challenge.created' });
  assert.equal(String(audit.actor), String((await auth.login({ email: 'public_1@gov.in', password: 'password123' })).user._id));
});

test('the officer sees the invitation round; others cannot', async () => {
  const seen = await call('GET', '/challenges?complaint=' + complaintId, tokens.roads);
  assert.equal(seen.status, 200);
  assert.deepEqual(seen.body.data.map(c => c.invited.map(i => i.name)), [['UNI_1 University']]);
  assert.equal((await call('GET', '/challenges?complaint=' + complaintId, tokens.water)).status, 404);
  assert.equal((await call('GET', '/challenges?complaint=' + complaintId, tokens.citizen)).status, 403);
  assert.equal((await call('GET', '/challenges?complaint=' + complaintId, tokens.admin)).body.data.length, 1);
  assert.equal((await call('GET', '/admin/challenges', tokens.roads)).status, 403);
});

test('the university is invited, and selection stays with the Government Admin', async () => {
  const mine = await call('GET', '/universities/mine/challenges', tokens.uni);
  assert.equal(mine.body.data.length, 1);
  const challengeId = mine.body.data[0].id;
  const form = new FormData();
  form.append('challengeId', challengeId);
  form.append('title', 'Repair plan');
  form.append('summary', 'We will repair the road surface properly.');
  form.append('image', new Blob([PNG], { type: 'image/png' }), 'plan.png');
  const submitted = await fetch(base + '/proposals', { method: 'POST', headers: { authorization: 'Bearer ' + tokens.uni }, body: form }).then(r => r.json());
  assert.equal(submitted.success, true);
  assert.equal((await call('POST', `/admin/proposals/${submitted.data.id}/select`, tokens.roads)).status, 403);
  assert.equal((await call('POST', `/admin/proposals/${submitted.data.id}/select`, tokens.admin)).status, 200);
});
