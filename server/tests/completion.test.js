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
const Challenge = require('../src/modules/universities/Challenge.model');
const Complaint = require('../src/modules/complaints/Complaint.model');
const AuditLog = require('../src/modules/audit/AuditLog.model');

let base, server, replSet, complaintId, challengeId;
const tokens = {};
const uni = {};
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

function form(fields, withImage = true) {
  const f = new FormData();
  for (const [key, value] of Object.entries(fields)) f.append(key, value);
  if (withImage) f.append('image', new Blob([PNG], { type: 'image/png' }), 'done.png');
  return f;
}

const markComplete = (token, fields = { note: 'The pothole was filled and resurfaced.' }, withImage = true) =>
  call('POST', `/universities/mine/challenges/${challengeId}/complete`, { token, form: form(fields, withImage) });
const challengeFor = token => call('GET', '/universities/mine/challenges/' + challengeId, { token });

test.before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connectDatabase(replSet.getUri(), { dbName: 'civicconnect_completion_test' });
  await ensureDepartments();
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
  const register = async (name, email, role, extra) => (await call('POST', '/auth/register', { json: { name, email, password: 'password123', role, ...extra } })).body.data;
  tokens.citizen = (await register('Asha', 'asha@example.com', 'citizen')).token;
  tokens.other = (await register('Ravi', 'ravi@example.com', 'citizen')).token;
  for (const key of ['a', 'b']) {
    const r = await register('Admin ' + key, key + '@uni.edu', 'university_admin', { organizationName: 'University ' + key.toUpperCase() });
    tokens[key] = r.token;
    uni[key] = r.user.organization.id;
  }
  const roads = (await call('GET', '/departments')).body.data.find(d => d.category === 'roads');
  tokens.officer = (await register('Omar', 'omar@gov.in', 'department_officer', { organizationId: roads.id })).token;
  await auth.createGovernmentAdmin({ name: 'Gov Admin', email: 'admin@gov.in', password: 'admin-password-1' });
  tokens.admin = (await call('POST', '/auth/login', { json: { email: 'admin@gov.in', password: 'admin-password-1' } })).body.data.token;

  const c = new FormData();
  Object.entries({ title: 'Deep pothole on College Road', description: 'A deep pothole is damaging vehicles daily.', category: 'roads', severity: 'high', address: '14 College Road' }).forEach(([k, v]) => c.append(k, v));
  c.append('images', new Blob([PNG], { type: 'image/png' }), 'a.png');
  complaintId = (await call('POST', '/complaints', { token: tokens.citizen, form: c })).body.data.id;
  await call('POST', `/admin/complaints/${complaintId}/approve`, { token: tokens.admin, json: { category: 'roads', priority: 'high', publicSummary: 'A deep pothole on a busy road.', publicArea: 'College Road area' } });
  challengeId = (await call('POST', '/admin/challenges', { token: tokens.admin, json: { complaintId, requirements: 'Fix the pothole for good.', deadline: new Date(Date.now() + 86400000).toISOString(), universityIds: [uni.a, uni.b] } })).body.data.id;
  for (const key of ['a', 'b']) {
    await call('POST', '/proposals', { token: tokens[key], form: form({ challengeId, title: 'Repair plan ' + key, summary: 'We will repair the road surface properly.' }) });
  }
});

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect();
  await replSet.stop();
});

test('nobody can mark work complete before a university accepts', async () => {
  assert.equal((await markComplete(tokens.a)).status, 403);
  const proposalA = (await challengeFor(tokens.a)).body.data.proposal.id;
  await call('POST', `/admin/proposals/${proposalA}/select`, { token: tokens.admin });
  assert.equal((await markComplete(tokens.a)).status, 403);
  await call('POST', `/proposals/${proposalA}/accept`, { token: tokens.a });
  const view = (await challengeFor(tokens.a)).body.data.challenge;
  assert.equal(view.canMarkComplete, true);
  assert.equal((await challengeFor(tokens.b)).body.data.challenge.canMarkComplete, undefined);
});

test('only the accepting university marks it complete, with one photo and a note', async () => {
  assert.equal((await markComplete(tokens.b)).status, 403);
  assert.equal((await markComplete(tokens.citizen)).status, 403);
  assert.equal((await markComplete(tokens.admin)).status, 403);
  assert.equal((await markComplete(tokens.a, { note: 'Done.' })).status, 400);
  assert.equal((await markComplete(tokens.a, undefined, false)).status, 400);
  const done = await markComplete(tokens.a);
  assert.equal(done.status, 200);
  assert.equal(done.body.data.challenge.status, 'completed');
  assert.equal(done.body.data.challenge.canMarkComplete, false);
  assert.equal(done.body.data.challenge.completions.length, 1);
  assert.equal((await markComplete(tokens.a)).status, 409);
  assert.equal((await Complaint.findById(complaintId)).status, 'approved');
});

test('completion photos stay with the Admin and the university until verified', async () => {
  const image = (await challengeFor(tokens.a)).body.data.challenge.completions[0].image;
  assert.equal((await call('GET', '/files/' + image, { token: tokens.a })).status, 200);
  assert.equal((await call('GET', '/files/' + image, { token: tokens.admin })).status, 200);
  assert.equal((await call('GET', '/files/' + image, { token: tokens.b })).status, 404);
  assert.equal((await call('GET', '/files/' + image, { token: tokens.citizen })).status, 404);
});

test('a rejected completion goes back to the university with the reason', async () => {
  const path = `/admin/challenges/${challengeId}/reject-completion`;
  assert.equal((await call('POST', path, { token: tokens.a, json: { reason: 'Not done' } })).status, 403);
  assert.equal((await call('POST', path, { token: tokens.admin, json: { reason: '' } })).status, 400);
  const rejected = await call('POST', path, { token: tokens.admin, json: { reason: 'The photo shows a different street.' } });
  assert.equal(rejected.status, 200);
  assert.equal(rejected.body.data.challenge.status, 'accepted');
  const view = (await challengeFor(tokens.a)).body.data.challenge;
  assert.equal(view.canMarkComplete, true);
  assert.deepEqual([view.completions[0].decision, view.completions[0].decisionNote], ['rejected', 'The photo shows a different street.']);
  assert.equal((await call('POST', `/admin/challenges/${challengeId}/verify`, { token: tokens.admin })).status, 409);
});

test('Government verification resolves the complaint and publishes the evidence', async () => {
  const again = await markComplete(tokens.a, { note: 'College Road gate pothole filled and resurfaced; photo shows the gate.' });
  assert.equal(again.body.data.challenge.completions.length, 2);
  assert.equal((await call('POST', `/admin/challenges/${challengeId}/verify`, { token: tokens.a })).status, 403);
  const verified = await call('POST', `/admin/challenges/${challengeId}/verify`, { token: tokens.admin });
  assert.equal(verified.status, 200);
  assert.equal(verified.body.data.challenge.status, 'verified');
  const complaint = await Complaint.findById(complaintId);
  assert.equal(complaint.status, 'resolved');
  assert.ok(complaint.resolvedAt);
  assert.equal(complaint.history.at(-1).action, 'resolved');
  assert.ok(await AuditLog.exists({ action: 'complaint.resolved', targetId: complaint._id }));
  assert.equal((await call('POST', `/admin/challenges/${challengeId}/verify`, { token: tokens.admin })).status, 409);
  assert.equal((await call('POST', `/admin/challenges/${challengeId}/reject-completion`, { token: tokens.admin, json: { reason: 'Too late' } })).status, 409);
  assert.equal((await markComplete(tokens.a)).status, 409);

  const seen = await call('GET', '/complaints/' + complaintId, { token: tokens.other });
  assert.equal(seen.body.data.status, 'resolved');
  assert.equal(seen.body.data.resolution.university, 'University A');
  assert.match(seen.body.data.resolution.note, /resurfaced/);
  assert.equal((await call('GET', '/files/' + seen.body.data.resolution.image, { token: tokens.other })).status, 200);
  const firstImage = (await Challenge.findById(challengeId)).completions[0].image;
  assert.equal((await call('GET', '/files/' + firstImage, { token: tokens.other })).status, 404);
  const publicList = await call('GET', '/complaints/public');
  assert.equal(publicList.body.data.find(c => c.id === complaintId).status, 'resolved');
});

test('resolved complaints show up in counts, queues and officer views', async () => {
  assert.equal((await call('GET', '/analytics/citizen', { token: tokens.citizen })).body.data.resolved, 1);
  assert.equal((await call('GET', '/analytics/admin', { token: tokens.admin })).body.data.resolved, 1);
  const queue = await call('GET', '/admin/complaints?status=resolved', { token: tokens.admin });
  assert.deepEqual(queue.body.data.map(c => c.id), [complaintId]);
  const officer = await call('GET', '/departments/mine/complaints', { token: tokens.officer });
  assert.equal(officer.body.data[0].status, 'resolved');
  assert.equal((await call('GET', `/complaints/${complaintId}/notes`, { token: tokens.officer })).status, 200);
  const late = await call('POST', `/complaints/${complaintId}/notes`, { token: tokens.officer, json: { observation: 'Checked again.', recommendation: 'Nothing more.' } });
  assert.equal(late.status, 409);
});
