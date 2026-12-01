const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-hs256-signing';
const app = require('../src/app');
const { connectDatabase } = require('../src/config/database');
const auth = require('../src/modules/auth/auth.service');
const Complaint = require('../src/modules/complaints/Complaint.model');
const File = require('../src/modules/files/File.model');
const AuditLog = require('../src/modules/audit/AuditLog.model');

let base, server, replSet;
const tokens = {};

const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 1)]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32, 2)]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP'), Buffer.alloc(32, 3)]);

async function call(method, path, { token, json, form } = {}) {
  const headers = {};
  if (token) headers.authorization = 'Bearer ' + token;
  let body;
  if (json) { headers['content-type'] = 'application/json'; body = JSON.stringify(json); }
  if (form) body = form;
  const res = await fetch(base + path, { method, headers, body });
  const type = res.headers.get('content-type') || '';
  const data = type.includes('json') ? await res.json() : Buffer.from(await res.arrayBuffer());
  return { status: res.status, body: data, type };
}

function complaintForm(fields = {}, images = [['a.png', PNG, 'image/png']]) {
  const form = new FormData();
  const values = { title: 'Pothole near college gate', description: 'A deep pothole on the main road is causing accidents.', category: 'roads', severity: 'high', address: 'College Road, Pune', ...fields };
  for (const [key, value] of Object.entries(values)) if (value !== undefined) form.append(key, value);
  for (const [name, data, type] of images) form.append('images', new Blob([data], { type }), name);
  return form;
}

async function signUp(email, role, extra = {}) {
  const res = await call('POST', '/auth/register', { json: { name: 'User ' + email.split('@')[0], email, password: 'password123', role, ...extra } });
  return res.body.data.token;
}

test.before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connectDatabase(replSet.getUri(), { dbName: 'civicconnect_complaints_test' });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
  tokens.asha = await signUp('asha@example.com', 'citizen');
  tokens.ravi = await signUp('ravi@example.com', 'citizen');
  tokens.industry = await signUp('ceo@corp.com', 'industry_partner', { organizationName: 'Corp Ltd' });
  await auth.createGovernmentAdmin({ name: 'Gov Admin', email: 'admin@gov.in', password: 'admin-password-1' });
  tokens.admin = (await call('POST', '/auth/login', { json: { email: 'admin@gov.in', password: 'admin-password-1' } })).body.data.token;
});

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect();
  await replSet.stop();
});

test('categories are public and suggestions use simple keywords', async () => {
  const categories = await call('GET', '/complaints/categories');
  assert.deepEqual(categories.body.data.map(c => c.key), ['roads', 'water', 'garbage', 'electricity', 'other']);
  const roads = await call('POST', '/complaints/suggest-category', { token: tokens.asha, json: { text: 'Huge potholes on the road' } });
  assert.equal(roads.body.data.category, 'roads');
  const none = await call('POST', '/complaints/suggest-category', { token: tokens.asha, json: { text: 'Something odd happened' } });
  assert.equal(none.body.data.category, null);
});

let complaintId;

test('a citizen submits a complaint with photos, a pin and anonymity', async () => {
  const form = complaintForm({ anonymous: 'true', latitude: '18.6', longitude: '73.8' }, [['a.png', PNG, 'image/png'], ['b.jpg', JPG, 'image/jpeg']]);
  const res = await call('POST', '/complaints', { token: tokens.asha, form });
  assert.equal(res.status, 201);
  const c = res.body.data;
  complaintId = c.id;
  assert.equal(c.status, 'pending_review');
  assert.equal(c.suggestedCategory, 'roads');
  assert.equal(c.anonymous, true);
  assert.deepEqual(c.location, { lat: 18.6, lng: 73.8 });
  assert.equal(c.images.length, 2);
  assert.equal(c.canEdit, true);
  const dueIn = new Date(c.reviewDueAt) - new Date(c.createdAt);
  assert.ok(Math.abs(dueIn - 72 * 3600 * 1000) < 5000);
  const stored = await Complaint.findById(complaintId);
  assert.deepEqual(stored.location.coordinates, [73.8, 18.6]);
  assert.equal(await File.countDocuments({ _id: { $in: stored.images } }), 2);
  assert.ok(await AuditLog.exists({ action: 'complaint.submitted', targetId: stored._id }));
});

test('a typed address alone is enough, with no pin', async () => {
  const res = await call('POST', '/complaints', { token: tokens.ravi, form: complaintForm({ title: 'Overflowing garbage bin', description: 'The garbage bin has not been emptied for a week.', category: 'garbage', severity: 'medium', address: 'anything typed here' }, [['w.webp', WEBP, 'image/webp']]) });
  assert.equal(res.status, 201);
  assert.equal(res.body.data.location, null);
});

test('invalid submissions are rejected and leave nothing behind', async () => {
  const before = [await Complaint.countDocuments(), await File.countDocuments()];
  const cases = [
    complaintForm({}, []),
    complaintForm({}, [1, 2, 3, 4].map(n => [n + '.png', PNG, 'image/png'])),
    complaintForm({}, [['fake.jpg', Buffer.from('not really an image'), 'image/jpeg']]),
    complaintForm({}, [['big.png', Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)]), 'image/png']]),
    complaintForm({ title: undefined }),
    complaintForm({ category: 'potholes' }),
    complaintForm({ severity: 'extreme' }),
    complaintForm({ latitude: '18.6' }),
    complaintForm({ latitude: '200', longitude: '73' })
  ];
  for (const form of cases) {
    const res = await call('POST', '/complaints', { token: tokens.asha, form });
    assert.equal(res.status, 400, JSON.stringify(res.body));
  }
  assert.deepEqual([await Complaint.countDocuments(), await File.countDocuments()], before);
});

test('only signed-in citizens can submit', async () => {
  assert.equal((await call('POST', '/complaints', { form: complaintForm() })).status, 401);
  assert.equal((await call('POST', '/complaints', { token: tokens.industry, form: complaintForm() })).status, 403);
  assert.equal((await call('POST', '/complaints', { token: tokens.admin, form: complaintForm() })).status, 403);
});

test('unapproved complaints and their photos are private to the reporter and the Admin', async () => {
  const own = await call('GET', '/complaints/' + complaintId, { token: tokens.asha });
  assert.equal(own.status, 200);
  assert.equal(own.body.data.reporter, undefined);
  assert.equal((await call('GET', '/complaints/' + complaintId, { token: tokens.ravi })).status, 404);
  assert.equal((await call('GET', '/complaints/' + complaintId, { token: tokens.industry })).status, 404);
  assert.equal((await call('GET', '/complaints/not-an-id', { token: tokens.asha })).status, 404);
  const admin = await call('GET', '/complaints/' + complaintId, { token: tokens.admin });
  assert.equal(admin.status, 200);
  assert.equal(admin.body.data.reporter.name, 'User asha');
  const [imageId] = own.body.data.images;
  const image = await call('GET', '/files/' + imageId, { token: tokens.asha });
  assert.equal(image.status, 200);
  assert.equal(image.type, 'image/png');
  assert.ok(image.body.equals(PNG));
  assert.equal((await call('GET', '/files/' + imageId, { token: tokens.admin })).status, 200);
  assert.equal((await call('GET', '/files/' + imageId, { token: tokens.ravi })).status, 404);
  assert.equal((await call('GET', '/files/' + imageId)).status, 401);
  const mine = await call('GET', '/complaints/mine', { token: tokens.ravi });
  assert.deepEqual(mine.body.data.map(c => c.title), ['Overflowing garbage bin']);
});

test('the reporter edits before approval, and replacing photos removes the old ones', async () => {
  const oldImages = (await Complaint.findById(complaintId)).images;
  assert.equal((await call('PATCH', '/complaints/' + complaintId, { token: tokens.ravi, form: complaintForm({}, []) })).status, 404);
  const empty = new FormData();
  assert.equal((await call('PATCH', '/complaints/' + complaintId, { token: tokens.asha, form: empty })).status, 400);
  const form = new FormData();
  form.append('title', 'Deep pothole near college gate');
  form.append('clearLocation', 'true');
  form.append('images', new Blob([JPG], { type: 'image/jpeg' }), 'new.jpg');
  const res = await call('PATCH', '/complaints/' + complaintId, { token: tokens.asha, form });
  assert.equal(res.status, 200);
  assert.equal(res.body.data.title, 'Deep pothole near college gate');
  assert.equal(res.body.data.location, null);
  assert.equal(res.body.data.images.length, 1);
  assert.equal(await File.countDocuments({ _id: { $in: oldImages } }), 0);
  const audit = await AuditLog.findOne({ action: 'complaint.edited', targetId: complaintId });
  assert.deepEqual(audit.details.changed.sort(), ['images', 'location', 'title']);
  const unchanged = complaintForm({ title: 'Deep pothole near college gate', anonymous: 'true' }, []);
  assert.equal((await call('PATCH', '/complaints/' + complaintId, { token: tokens.asha, form: unchanged })).status, 400);
});

test('withdrawal needs a one-line reason and locks the complaint; deletion hides it', async () => {
  const path = '/complaints/' + complaintId;
  assert.equal((await call('POST', path + '/withdraw', { token: tokens.asha, json: { reason: '' } })).status, 400);
  assert.equal((await call('POST', path + '/withdraw', { token: tokens.asha, json: { reason: 'line one\nline two' } })).status, 400);
  assert.equal((await call('POST', path + '/withdraw', { token: tokens.ravi, json: { reason: 'Not mine' } })).status, 404);
  const withdrawn = await call('POST', path + '/withdraw', { token: tokens.asha, json: { reason: 'The council already fixed it' } });
  assert.equal(withdrawn.status, 200);
  assert.equal(withdrawn.body.data.status, 'withdrawn');
  assert.equal(withdrawn.body.data.canEdit, false);
  assert.equal(withdrawn.body.data.canDelete, true);
  const edit = new FormData();
  edit.append('title', 'Trying to edit after withdrawal');
  assert.equal((await call('PATCH', path, { token: tokens.asha, form: edit })).status, 409);
  assert.equal((await call('POST', path + '/withdraw', { token: tokens.asha, json: { reason: 'Again' } })).status, 409);
  assert.equal((await call('DELETE', path, { token: tokens.ravi })).status, 404);
  assert.equal((await call('DELETE', path, { token: tokens.asha })).status, 204);
  assert.equal((await call('GET', path, { token: tokens.asha })).status, 404);
  assert.equal((await call('GET', '/complaints/mine', { token: tokens.asha })).body.data.length, 0);
  const kept = await Complaint.findById(complaintId);
  assert.ok(kept.deletedAt);
  assert.ok(await AuditLog.exists({ action: 'complaint.deleted', targetId: complaintId }));
});

test('approved complaints cannot be edited, withdrawn or deleted by the citizen', async () => {
  const res = await call('POST', '/complaints', { token: tokens.asha, form: complaintForm() });
  await Complaint.updateOne({ _id: res.body.data.id }, { status: 'approved' });
  const path = '/complaints/' + res.body.data.id;
  const edit = new FormData();
  edit.append('title', 'Edited after approval');
  assert.equal((await call('PATCH', path, { token: tokens.asha, form: edit })).status, 409);
  assert.equal((await call('POST', path + '/withdraw', { token: tokens.asha, json: { reason: 'Changed my mind' } })).status, 409);
  assert.equal((await call('DELETE', path, { token: tokens.asha })).status, 409);
  const view = await call('GET', path, { token: tokens.asha });
  assert.deepEqual([view.body.data.canEdit, view.body.data.canWithdraw, view.body.data.canDelete], [false, false, false]);
});

test('citizen dashboard counts come from stored complaints', async () => {
  await call('POST', '/complaints', { token: tokens.asha, form: complaintForm() });
  const res = await call('GET', '/analytics/citizen', { token: tokens.asha });
  assert.deepEqual(res.body.data, { total: 2, pending: 1, approved: 1, resolved: 0, rejected: 0, withdrawn: 0 });
  assert.equal((await call('GET', '/analytics/citizen', { token: tokens.industry })).status, 403);
});
