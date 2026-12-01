const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-hs256-signing';
const app = require('../src/app');
const { connectDatabase } = require('../src/config/database');
const auth = require('../src/modules/auth/auth.service');
const { suggestPriority } = require('../src/modules/complaints/complaints.service');
const Complaint = require('../src/modules/complaints/Complaint.model');
const AuditLog = require('../src/modules/audit/AuditLog.model');

let base, server, replSet;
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

async function submit(token, fields = {}) {
  const form = new FormData();
  const values = { title: 'Broken water pipe', description: 'Water has been leaking onto the street for days.', category: 'other', severity: 'high', address: '12 Private Lane, flat 4B', ...fields };
  for (const [key, value] of Object.entries(values)) form.append(key, value);
  form.append('images', new Blob([PNG], { type: 'image/png' }), 'a.png');
  const res = await call('POST', '/complaints', { token, form });
  assert.equal(res.status, 201);
  return res.body.data;
}

const approval = { category: 'water', priority: 'critical', publicSummary: 'A water pipe is leaking onto the road.', publicArea: 'Shivaji Nagar, Pune' };

test.before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connectDatabase(replSet.getUri(), { dbName: 'civicconnect_review_test' });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
  for (const name of ['asha', 'ravi']) {
    tokens[name] = (await call('POST', '/auth/register', { json: { name: name[0].toUpperCase() + name.slice(1), email: name + '@example.com', password: 'password123', role: 'citizen' } })).body.data.token;
  }
  await auth.createGovernmentAdmin({ name: 'Gov Admin', email: 'admin@gov.in', password: 'admin-password-1' });
  tokens.admin = (await call('POST', '/auth/login', { json: { email: 'admin@gov.in', password: 'admin-password-1' } })).body.data.token;
});

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect();
  await replSet.stop();
});

test('priority suggestion starts at severity and rises with 5+ reporters', () => {
  assert.equal(suggestPriority({ severity: 'high' }), 'high');
  assert.equal(suggestPriority({ severity: 'high' }, 5), 'critical');
  assert.equal(suggestPriority({ severity: 'critical' }, 9), 'critical');
  assert.equal(suggestPriority({ severity: 'low' }, 4), 'low');
});

test('only the Government Admin can open the review queue, overdue first', async () => {
  const late = await submit(tokens.asha, { title: 'Old overflowing drain', anonymous: 'true' });
  const fresh = await submit(tokens.ravi, { title: 'New broken streetlight', severity: 'medium' });
  await Complaint.updateOne({ _id: late.id }, { reviewDueAt: new Date(Date.now() - 3600 * 1000) });
  assert.equal((await call('GET', '/admin/complaints')).status, 401);
  assert.equal((await call('GET', '/admin/complaints', { token: tokens.asha })).status, 403);
  const queue = await call('GET', '/admin/complaints', { token: tokens.admin });
  assert.equal(queue.status, 200);
  assert.deepEqual(queue.body.data.map(c => c.id), [late.id, fresh.id]);
  const [first, second] = queue.body.data;
  assert.equal(first.overdue, true);
  assert.equal(second.overdue, false);
  assert.equal(first.reporter.name, 'Asha');
  assert.equal(first.suggestedPriority, 'high');
  assert.equal(second.suggestedPriority, 'medium');
  assert.equal((await call('GET', '/admin/complaints?status=bogus', { token: tokens.admin })).status, 400);
  const own = await call('GET', '/complaints/' + late.id, { token: tokens.asha });
  assert.equal(own.body.data.overdue, true);
  assert.equal(own.body.data.status, 'pending_review');
});

test('approval needs a category, priority, public summary and area, and publishes only safe fields', async () => {
  const c = await submit(tokens.asha);
  const path = '/admin/complaints/' + c.id + '/approve';
  assert.equal((await call('POST', path, { token: tokens.admin, json: { ...approval, publicSummary: '' } })).status, 400);
  assert.equal((await call('POST', path, { token: tokens.admin, json: { ...approval, priority: 'urgent' } })).status, 400);
  assert.equal((await call('POST', path, { token: tokens.asha, json: approval })).status, 403);
  const ok = await call('POST', path, { token: tokens.admin, json: approval });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.data.status, 'approved');
  assert.equal(ok.body.data.category, 'water');
  assert.equal(ok.body.data.priority, 'critical');
  const stored = await Complaint.findById(c.id);
  assert.equal(stored.suggestedPriority, 'high');
  assert.ok(stored.approvedAt);
  assert.deepEqual(stored.history.map(h => h.action), ['submitted', 'approved']);
  assert.ok(await AuditLog.exists({ action: 'complaint.approved', targetId: stored._id }));
  assert.equal((await call('POST', path, { token: tokens.admin, json: approval })).status, 409);
  assert.equal((await call('POST', '/admin/complaints/' + c.id + '/reject', { token: tokens.admin, json: { reason: 'Too late now' } })).status, 409);

  const publicList = await call('GET', '/complaints/public');
  assert.equal(publicList.status, 200);
  const item = publicList.body.data.find(x => x.id === c.id);
  assert.deepEqual(Object.keys(item).sort(), ['approvedAt', 'category', 'id', 'publicArea', 'publicSummary', 'status', 'title']);
  assert.equal(publicList.body.data.some(x => x.status !== 'approved'), false);

  const other = await call('GET', '/complaints/' + c.id, { token: tokens.ravi });
  assert.equal(other.status, 200);
  assert.equal(other.body.data.address, undefined);
  assert.equal(other.body.data.history, undefined);
  assert.equal(other.body.data.reporter.name, 'Asha');
  assert.equal(other.body.data.publicArea, 'Shivaji Nagar, Pune');
  assert.equal((await call('GET', '/files/' + other.body.data.images[0], { token: tokens.ravi })).status, 200);
  assert.equal((await call('GET', '/complaints/' + c.id)).status, 401);
});

test('anonymous approved complaints never reveal the reporter to other users', async () => {
  const c = await submit(tokens.asha, { anonymous: 'true' });
  await call('POST', '/admin/complaints/' + c.id + '/approve', { token: tokens.admin, json: approval });
  const other = await call('GET', '/complaints/' + c.id, { token: tokens.ravi });
  assert.equal(other.body.data.reporter, undefined);
  const admin = await call('GET', '/complaints/' + c.id, { token: tokens.admin });
  assert.equal(admin.body.data.reporter.name, 'Asha');
});

test('pending complaints and their photos stay private to the reporter and the Admin', async () => {
  const c = await submit(tokens.asha);
  assert.equal((await call('GET', '/complaints/' + c.id, { token: tokens.ravi })).status, 404);
  assert.equal((await call('GET', '/files/' + c.images[0], { token: tokens.ravi })).status, 404);
});

test('a rejected complaint keeps its ID and history through unlimited corrections and resubmissions', async () => {
  const c = await submit(tokens.asha);
  const path = '/complaints/' + c.id;
  for (let round = 1; round <= 2; round++) {
    const rejected = await call('POST', '/admin/complaints/' + c.id + '/reject', { token: tokens.admin, json: { reason: 'Photo does not show the leak (round ' + round + ')' } });
    assert.equal(rejected.status, 200);
    assert.equal(rejected.body.data.status, 'rejected');
    const seen = await call('GET', path, { token: tokens.asha });
    assert.equal(seen.body.data.canResubmit, true);
    assert.equal(seen.body.data.history.at(-1).note, 'Photo does not show the leak (round ' + round + ')');
    const edit = new FormData();
    edit.append('description', 'Water is leaking from the main pipe near the gate, round ' + round + '.');
    assert.equal((await call('PATCH', path, { token: tokens.asha, form: edit })).status, 200);
    const before = (await Complaint.findById(c.id)).reviewDueAt;
    await Complaint.updateOne({ _id: c.id }, { reviewDueAt: new Date(Date.now() - 1000) });
    const again = await call('POST', path + '/resubmit', { token: tokens.asha, json: {} });
    assert.equal(again.status, 200);
    assert.equal(again.body.data.status, 'pending_review');
    assert.equal(again.body.data.id, c.id);
    assert.equal(again.body.data.overdue, false);
    assert.ok(new Date(again.body.data.reviewDueAt) >= before);
  }
  const history = (await Complaint.findById(c.id)).history.map(h => h.action);
  assert.deepEqual(history, ['submitted', 'rejected', 'resubmitted', 'rejected', 'resubmitted']);
  assert.equal((await call('POST', path + '/resubmit', { token: tokens.asha, json: {} })).status, 409);
  assert.equal((await call('POST', path + '/resubmit', { token: tokens.ravi, json: {} })).status, 404);
});

test('a clarification request must be answered before the complaint returns for review', async () => {
  const c = await submit(tokens.ravi);
  const asked = await call('POST', '/admin/complaints/' + c.id + '/clarification', { token: tokens.admin, json: { question: 'Which side of the road is the leak on?' } });
  assert.equal(asked.body.data.status, 'clarification_requested');
  assert.equal((await call('POST', '/admin/complaints/' + c.id + '/approve', { token: tokens.admin, json: approval })).status, 409);
  const path = '/complaints/' + c.id + '/resubmit';
  assert.equal((await call('POST', path, { token: tokens.ravi, json: {} })).status, 400);
  const answered = await call('POST', path, { token: tokens.ravi, json: { message: 'The east side, opposite the bus stop.' } });
  assert.equal(answered.status, 200);
  assert.equal(answered.body.data.status, 'pending_review');
  const last = answered.body.data.history.at(-1);
  assert.deepEqual([last.action, last.note], ['resubmitted', 'The east side, opposite the bus stop.']);
});

test('withdrawn or missing complaints cannot be decided, and rejected ones can be withdrawn', async () => {
  const c = await submit(tokens.ravi);
  await call('POST', '/admin/complaints/' + c.id + '/reject', { token: tokens.admin, json: { reason: 'Not enough detail' } });
  const withdrawn = await call('POST', '/complaints/' + c.id + '/withdraw', { token: tokens.ravi, json: { reason: 'I will report it again later' } });
  assert.equal(withdrawn.body.data.status, 'withdrawn');
  assert.equal((await call('POST', '/admin/complaints/' + c.id + '/clarification', { token: tokens.admin, json: { question: 'Any update?' } })).status, 409);
  assert.equal((await call('POST', '/admin/complaints/' + new mongoose.Types.ObjectId() + '/reject', { token: tokens.admin, json: { reason: 'Missing' } })).status, 404);
});

test('the Admin dashboard counts come from stored complaints', async () => {
  const res = await call('GET', '/analytics/admin', { token: tokens.admin });
  const expected = { total: await Complaint.countDocuments({ deletedAt: null }), overdue: 1 };
  assert.equal(res.body.data.total, expected.total);
  assert.equal(res.body.data.overdue, expected.overdue);
  assert.equal(res.body.data.approved, 2);
  assert.equal((await call('GET', '/analytics/admin', { token: tokens.asha })).status, 403);
});
