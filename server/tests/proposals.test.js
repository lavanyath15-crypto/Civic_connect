const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');

process.env.JWT_SECRET = 'test-secret-that-is-long-enough-for-hs256-signing';
const app = require('../src/app');
const { connectDatabase } = require('../src/config/database');
const auth = require('../src/modules/auth/auth.service');
const Challenge = require('../src/modules/universities/Challenge.model');
const Proposal = require('../src/modules/proposals/Proposal.model');
const AuditLog = require('../src/modules/audit/AuditLog.model');

let base, server, replSet;
const tokens = {};
const uni = {};
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 1)]);
const JPG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32, 2)]);
const inDays = days => new Date(Date.now() + days * 86400000).toISOString();

async function call(method, path, { token, json, form } = {}) {
  const headers = {};
  if (token) headers.authorization = 'Bearer ' + token;
  let body = form;
  if (json) { headers['content-type'] = 'application/json'; body = JSON.stringify(json); }
  const res = await fetch(base + path, { method, headers, body });
  const type = res.headers.get('content-type') || '';
  return { status: res.status, body: type.includes('json') ? await res.json() : null };
}

function proposalForm(fields = {}, images = [[PNG, 'image/png']]) {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  images.forEach(([data, type], i) => form.append('image', new Blob([data], { type }), 'plan' + i + '.png'));
  return form;
}

async function approvedComplaint(title) {
  const form = new FormData();
  Object.entries({ title, description: 'A long description of the civic problem.', category: 'roads', severity: 'high', address: 'Somewhere in Pune' }).forEach(([k, v]) => form.append(k, v));
  form.append('images', new Blob([PNG], { type: 'image/png' }), 'a.png');
  const c = (await call('POST', '/complaints', { token: tokens.citizen, form })).body.data;
  await call('POST', `/admin/complaints/${c.id}/approve`, { token: tokens.admin, json: { category: 'roads', priority: 'high', publicSummary: 'Public summary text.', publicArea: 'Pune' } });
  return c.id;
}

const submit = (token, challengeId, fields = {}, images) =>
  call('POST', '/proposals', { token, form: proposalForm({ challengeId, title: 'Smart road repair', summary: 'We will survey and repair the road with students.', ...fields }, images) });

test.before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connectDatabase(replSet.getUri(), { dbName: 'civicconnect_proposals_test' });
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api/v1';
  const register = async (name, email, role, extra) => (await call('POST', '/auth/register', { json: { name, email, password: 'password123', role, ...extra } })).body.data;
  tokens.citizen = (await register('Asha', 'asha@example.com', 'citizen')).token;
  for (const key of ['a', 'b', 'c']) {
    const r = await register('Admin ' + key, key + '@uni.edu', 'university_admin', { organizationName: 'University ' + key.toUpperCase() });
    tokens[key] = r.token;
    uni[key] = r.user.organization.id;
  }
  await auth.createGovernmentAdmin({ name: 'Gov Admin', email: 'admin@gov.in', password: 'admin-password-1' });
  tokens.admin = (await call('POST', '/auth/login', { json: { email: 'admin@gov.in', password: 'admin-password-1' } })).body.data.token;
});

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect();
  await replSet.stop();
});

let complaintId, challengeId;
const ids = {};

test('only the Government Admin opens an approved complaint to chosen universities', async () => {
  complaintId = await approvedComplaint('Broken road near college');
  const good = { complaintId, requirements: 'Propose a durable low-cost repair.', deadline: inDays(7), universityIds: [uni.a, uni.b] };
  assert.equal((await call('POST', '/admin/challenges', { token: tokens.a, json: good })).status, 403);
  assert.equal((await call('POST', '/admin/challenges', { token: tokens.admin, json: { ...good, deadline: inDays(-1) } })).status, 400);
  assert.equal((await call('POST', '/admin/challenges', { token: tokens.admin, json: { ...good, universityIds: [] } })).status, 400);
  assert.equal((await call('POST', '/admin/challenges', { token: tokens.admin, json: { ...good, universityIds: [new mongoose.Types.ObjectId().toString()] } })).status, 400);
  const pendingForm = new FormData();
  Object.entries({ title: 'Pending one', description: 'Still waiting for review here.', category: 'roads', severity: 'low', address: 'Pune' }).forEach(([k, v]) => pendingForm.append(k, v));
  pendingForm.append('images', new Blob([PNG], { type: 'image/png' }), 'a.png');
  const pending = (await call('POST', '/complaints', { token: tokens.citizen, form: pendingForm })).body.data;
  assert.equal((await call('POST', '/admin/challenges', { token: tokens.admin, json: { ...good, complaintId: pending.id } })).status, 400);
  const created = await call('POST', '/admin/challenges', { token: tokens.admin, json: good });
  assert.equal(created.status, 201);
  challengeId = created.body.data.id;
  assert.equal((await call('POST', '/admin/challenges', { token: tokens.admin, json: good })).status, 409);
});

test('only invited universities see the invitation', async () => {
  const a = await call('GET', '/universities/mine/challenges', { token: tokens.a });
  assert.deepEqual(a.body.data.map(c => c.id), [challengeId]);
  assert.equal(a.body.data[0].proposalStatus, null);
  assert.equal(a.body.data[0].invited, undefined);
  assert.equal((await call('GET', '/universities/mine/challenges', { token: tokens.c })).body.data.length, 0);
  assert.equal((await call('GET', '/universities/mine/challenges/' + challengeId, { token: tokens.c })).status, 404);
  assert.equal((await call('GET', '/universities/mine/challenges', { token: tokens.citizen })).status, 403);
});

test('each invited university submits one proposal with a title, summary and exactly one photo', async () => {
  assert.equal((await submit(tokens.c, challengeId)).status, 404);
  assert.equal((await submit(tokens.a, challengeId, {}, [])).status, 400);
  assert.equal((await submit(tokens.a, challengeId, {}, [[PNG, 'image/png'], [JPG, 'image/jpeg']])).status, 400);
  assert.equal((await submit(tokens.a, challengeId, {}, [[Buffer.from('not an image'), 'image/png']])).status, 400);
  assert.equal((await submit(tokens.a, challengeId, { summary: 'short' })).status, 400);
  const a = await submit(tokens.a, challengeId);
  assert.equal(a.status, 201);
  assert.equal(a.body.data.status, 'submitted');
  assert.equal(a.body.data.versions.length, 1);
  ids.a = a.body.data.id;
  assert.equal((await submit(tokens.a, challengeId, { title: 'A second try' })).status, 409);
  const b = await submit(tokens.b, challengeId, { title: 'Drainage-first repair' }, [[JPG, 'image/jpeg']]);
  assert.equal(b.status, 201);
  ids.b = b.body.data.id;
  assert.ok(await AuditLog.exists({ action: 'proposal.submitted', targetId: ids.a }));
});

test('proposal photos are visible only to the Admin and the proposing university', async () => {
  const image = (await call('GET', '/universities/mine/challenges/' + challengeId, { token: tokens.a })).body.data.proposal.latest.image;
  assert.equal((await call('GET', '/files/' + image, { token: tokens.a })).status, 200);
  assert.equal((await call('GET', '/files/' + image, { token: tokens.admin })).status, 200);
  assert.equal((await call('GET', '/files/' + image, { token: tokens.b })).status, 404);
  assert.equal((await call('GET', '/files/' + image, { token: tokens.citizen })).status, 404);
  const adminView = await call('GET', '/admin/challenges/' + challengeId, { token: tokens.admin });
  assert.equal(adminView.body.data.proposals.length, 2);
  assert.deepEqual(adminView.body.data.challenge.invited.map(i => i.name).sort(), ['University A', 'University B']);
});

test('the Admin can request changes and every revision is kept as a version', async () => {
  assert.equal((await call('POST', `/admin/proposals/${ids.a}/request-changes`, { token: tokens.a, json: { note: 'More detail' } })).status, 403);
  const asked = await call('POST', `/admin/proposals/${ids.a}/request-changes`, { token: tokens.admin, json: { note: 'Add a cost estimate.' } });
  assert.equal(asked.body.data.status, 'changes_requested');
  assert.equal((await call('POST', `/admin/proposals/${ids.a}/select`, { token: tokens.admin })).status, 409);
  assert.equal((await call('POST', `/proposals/${ids.a}/revise`, { token: tokens.b, form: proposalForm({ title: 'Hijack' }, []) })).status, 404);
  const revised = await call('POST', `/proposals/${ids.a}/revise`, { token: tokens.a, form: proposalForm({ summary: 'Survey, repair and a cost estimate of 2 lakh rupees.' }, []) });
  assert.equal(revised.status, 200);
  const p = revised.body.data;
  assert.equal(p.status, 'submitted');
  assert.equal(p.changeRequest, null);
  assert.deepEqual(p.versions.map(v => v.number), [1, 2]);
  assert.equal(p.versions[1].title, 'Smart road repair');
  assert.equal(p.versions[1].image, p.versions[0].image);
  assert.equal(p.versions[0].summary, 'We will survey and repair the road with students.');
});

test('the deadline blocks late submissions until the Admin extends it', async () => {
  await Challenge.updateOne({ _id: challengeId }, { deadline: new Date(Date.now() - 1000) });
  assert.equal((await call('POST', `/proposals/${ids.b}/revise`, { token: tokens.b, form: proposalForm({ title: 'Late change' }, []) })).status, 409);
  assert.equal((await call('PATCH', `/admin/challenges/${challengeId}/deadline`, { token: tokens.admin, json: { deadline: inDays(-2) } })).status, 400);
  const extended = await call('PATCH', `/admin/challenges/${challengeId}/deadline`, { token: tokens.admin, json: { deadline: inDays(3) } });
  assert.equal(extended.status, 200);
  assert.equal(extended.body.data.challenge.deadlinePassed, false);
  assert.equal((await call('POST', `/proposals/${ids.b}/revise`, { token: tokens.b, form: proposalForm({ title: 'Drainage-first repair v2' }, []) })).status, 200);
});

test('more universities can be invited, but never twice', async () => {
  assert.equal((await call('POST', `/admin/challenges/${challengeId}/invite`, { token: tokens.admin, json: { universityIds: [uni.a] } })).status, 409);
  const invited = await call('POST', `/admin/challenges/${challengeId}/invite`, { token: tokens.admin, json: { universityIds: [uni.c] } });
  assert.equal(invited.body.data.challenge.invited.length, 3);
  const c = await submit(tokens.c, challengeId, { title: 'Pumping equipment' });
  assert.equal(c.status, 201);
  ids.c = c.body.data.id;
});

test('selection gives 24 hours to accept; decline or expiry lets the Admin select again', async () => {
  const selected = await call('POST', `/admin/proposals/${ids.a}/select`, { token: tokens.admin });
  assert.equal(selected.status, 200);
  assert.equal(selected.body.data.status, 'selected');
  const window = new Date(selected.body.data.acceptBy) - new Date(selected.body.data.selectedAt);
  assert.ok(Math.abs(window - 24 * 3600 * 1000) < 2000);
  assert.equal((await call('POST', `/admin/proposals/${ids.b}/select`, { token: tokens.admin })).status, 409);
  assert.equal((await call('POST', `/proposals/${ids.a}/revise`, { token: tokens.a, form: proposalForm({ title: 'Changed' }, []) })).status, 409);
  assert.equal((await call('POST', `/proposals/${ids.a}/accept`, { token: tokens.b })).status, 404);
  const declined = await call('POST', `/proposals/${ids.a}/decline`, { token: tokens.a, json: { reason: 'No students available this term' } });
  assert.equal(declined.body.data.status, 'declined');
  assert.equal((await Challenge.findById(challengeId)).selection, null);

  assert.equal((await call('POST', `/admin/proposals/${ids.b}/select`, { token: tokens.admin })).status, 200);
  const past = new Date(Date.now() - 1000);
  await Proposal.updateOne({ _id: ids.b }, { acceptBy: past });
  await Challenge.updateOne({ _id: challengeId }, { 'selection.expiresAt': past });
  const late = await call('POST', `/proposals/${ids.b}/accept`, { token: tokens.b });
  assert.equal(late.status, 409);
  assert.equal(late.body.message, 'The 24 hours to accept have passed');
  const bView = await call('GET', '/universities/mine/challenges/' + challengeId, { token: tokens.b });
  assert.equal(bView.body.data.proposal.status, 'expired');
  assert.equal(bView.body.data.challenge.selection.expired, true);

  assert.equal((await call('POST', `/admin/proposals/${ids.c}/select`, { token: tokens.admin })).status, 200);
  assert.equal((await Proposal.findById(ids.b)).status, 'expired');
  const accepted = await call('POST', `/proposals/${ids.c}/accept`, { token: tokens.c });
  assert.equal(accepted.status, 200);
  assert.equal(accepted.body.data.status, 'accepted');
  assert.equal((await Challenge.findById(challengeId)).status, 'accepted');
  assert.equal((await call('POST', `/proposals/${ids.c}/accept`, { token: tokens.c })).status, 409);
  assert.equal((await call('POST', `/admin/proposals/${ids.a}/request-changes`, { token: tokens.admin, json: { note: 'Too late' } })).status, 409);
  assert.equal((await submit(tokens.a, challengeId, { title: 'Too late' })).status, 409);
  const actions = (await AuditLog.find({ targetType: 'Proposal' })).map(a => a.action);
  for (const action of ['proposal.selected', 'proposal.declined', 'proposal.accepted', 'proposal.revised', 'proposal.changes_requested']) assert.ok(actions.includes(action), action);
});

test('competing selections and double acceptance cannot both succeed', async () => {
  const otherComplaint = await approvedComplaint('Flooded underpass');
  const created = await call('POST', '/admin/challenges', { token: tokens.admin, json: { complaintId: otherComplaint, requirements: 'Fix the flooding.', deadline: inDays(5), universityIds: [uni.a, uni.b] } });
  const id = created.body.data.id;
  const pa = (await submit(tokens.a, id)).body.data.id;
  const pb = (await submit(tokens.b, id)).body.data.id;
  const results = await Promise.all([pa, pb].map(p => call('POST', `/admin/proposals/${p}/select`, { token: tokens.admin })));
  assert.deepEqual(results.map(r => r.status).sort(), [200, 409]);
  assert.equal(await Proposal.countDocuments({ challenge: id, status: 'selected' }), 1);
  const winner = results.find(r => r.status === 200).body.data;
  const token = winner.university.id === uni.a ? tokens.a : tokens.b;
  const accepts = await Promise.all([1, 2].map(() => call('POST', `/proposals/${winner.id}/accept`, { token })));
  assert.deepEqual(accepts.map(r => r.status).sort(), [200, 409]);
});
