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
const auth = require('../src/modules/auth/auth.service');
const complaints = require('../src/modules/complaints/complaints.service');
const review = require('../src/modules/complaints/review.service');
const challenges = require('../src/modules/universities/challenges.service');
const proposals = require('../src/modules/proposals/proposals.service');
const completion = require('../src/modules/universities/completion.service');

let base, server, replSet;
const tokens = {};
const ids = {};
const PNG = Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.alloc(32, 1)]);
const img = [{ buffer: PNG, size: PNG.length }];

async function ongoing(token) {
  const headers = token ? { authorization: 'Bearer ' + token } : {};
  const res = await fetch(base + '/complaints/ongoing', { headers });
  return { status: res.status, body: await res.json() };
}

test.before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await connectDatabase(replSet.getUri(), { dbName: 'civicconnect_progress_test' });
  await ensureDepartments();
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port + '/api/v1';

  const reg = async (name, email, role, extra) => (await auth.register({ name, email, password: 'password123', role, ...extra })).user;
  const login = async email => (await auth.login({ email, password: 'password123' })).token;
  const roads = await Organization.findOne({ type: 'department', category: 'roads' });
  const water = await Organization.findOne({ type: 'department', category: 'water' });
  const asha = await reg('Asha', 'asha@example.com', 'citizen');
  const ravi = await reg('Ravi', 'ravi@example.com', 'citizen');
  await reg('Omar', 'omar@gov.in', 'department_officer', { organizationId: roads.id });
  await reg('Wen', 'wen@gov.in', 'department_officer', { organizationId: water.id });
  const uni = await reg('Uma', 'uma@uni.edu', 'university_admin', { organizationName: 'City Engineering College' });
  await uni.populate('organization', 'name type');
  const admin = await auth.createGovernmentAdmin({ name: 'Gov Admin', email: 'admin@gov.in', password: 'password123' });
  for (const [key, email] of [['asha', 'asha@example.com'], ['ravi', 'ravi@example.com'], ['roads', 'omar@gov.in'], ['water', 'wen@gov.in'], ['uni', 'uma@uni.edu'], ['admin', 'admin@gov.in']]) tokens[key] = await login(email);

  const make = (user, title, category) => complaints.create(user, { title, description: 'A description long enough to pass.', category, severity: 'high', address: 'Somewhere in Pune' }, img);
  const approve = (c, category) => review.approve(c.id, admin, { category, priority: 'high', publicSummary: 'Public summary.', publicArea: 'Pune' });
  const challenge = c => challenges.create(admin, { complaintId: c.id, requirements: 'Fix it properly.', deadline: new Date(Date.now() + 86400000), universityIds: [String(uni.organization._id)] });
  const accept = async c => {
    const ch = await challenge(c);
    const p = await proposals.submit(uni, ch.id, { title: 'Repair plan', summary: 'We will repair it with students.' }, img);
    await proposals.select(p.id, admin);
    await proposals.respond(p.id, uni, true);
    return ch;
  };

  ids.pending = (await make(asha, 'Pending one', 'roads')).id;
  const clar = await make(asha, 'Needs details', 'roads');
  await review.requestClarification(clar.id, admin, 'Which side of the road?');
  ids.clarification = clar.id;
  const other = await make(asha, 'Stray cattle', 'other');
  await approve(other, 'other');
  ids.unrouted = other.id;
  const routed = await make(asha, 'Pothole', 'roads');
  await approve(routed, 'roads');
  ids.routed = routed.id;
  const invited = await make(asha, 'Cracked road', 'roads');
  await approve(invited, 'roads');
  await challenge(invited);
  ids.invited = invited.id;
  const working = await make(asha, 'Flooded underpass', 'water');
  await approve(working, 'water');
  await accept(working);
  ids.working = working.id;
  const done = await make(asha, 'Broken footpath', 'roads');
  await approve(done, 'roads');
  const doneChallenge = await accept(done);
  await completion.markComplete(uni, doneChallenge.id, 'The footpath slabs were replaced.', img);
  ids.done = done.id;
  const resolved = await make(asha, 'Fixed streetlight', 'roads');
  await approve(resolved, 'roads');
  const resolvedChallenge = await accept(resolved);
  await completion.markComplete(uni, resolvedChallenge.id, 'The streetlight was repaired.', img);
  await completion.verify(admin, resolvedChallenge.id);
  ids.resolved = resolved.id;
  const rejected = await make(asha, 'Rejected one', 'roads');
  await review.reject(rejected.id, admin, 'Not clear');
  ids.rejected = rejected.id;
  const withdrawn = await make(asha, 'Withdrawn one', 'roads');
  await complaints.withdraw(withdrawn.id, asha, 'Already fixed');
  ids.withdrawn = withdrawn.id;
  ids.ravi = (await make(ravi, 'Ravi pending', 'garbage')).id;
});

test.after(async () => {
  await new Promise(resolve => server.close(resolve));
  await mongoose.disconnect();
  await replSet.stop();
});

test('each ongoing complaint shows the right stage and description', async () => {
  const res = await ongoing(tokens.asha);
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.data.stages, ['Submitted', 'Reviewed', 'Department', 'University', 'Work done', 'Resolved']);
  const byId = Object.fromEntries(res.body.data.complaints.map(c => [c.id, c]));
  const expect = {
    pending: [1, 'Waiting for Government review'],
    clarification: [1, 'Government asked the citizen for more details'],
    unrouted: [2, 'Approved, waiting to be assigned a department'],
    routed: [3, 'With Public Works Department'],
    invited: [3, 'With Public Works Department; universities invited to propose'],
    working: [4, 'City Engineering College is working on it'],
    done: [5, 'Work done, waiting for Government verification']
  };
  for (const [key, [step, detail]] of Object.entries(expect)) {
    assert.ok(byId[ids[key]], key + ' should be listed');
    assert.deepEqual([byId[ids[key]].step, byId[ids[key]].detail], [step, detail], key);
  }
});

test('resolved, rejected and withdrawn complaints are not ongoing', async () => {
  const listed = (await ongoing(tokens.asha)).body.data.complaints.map(c => c.id);
  for (const key of ['resolved', 'rejected', 'withdrawn']) assert.equal(listed.includes(ids[key]), false, key);
  assert.equal(listed.length, 7);
});

test('citizens see only their own, the Admin sees everyone’s', async () => {
  const asha = (await ongoing(tokens.asha)).body.data.complaints.map(c => c.id);
  const ravi = (await ongoing(tokens.ravi)).body.data.complaints.map(c => c.id);
  const admin = (await ongoing(tokens.admin)).body.data.complaints.map(c => c.id);
  assert.equal(asha.includes(ids.ravi), false);
  assert.deepEqual(ravi, [ids.ravi]);
  assert.equal(admin.length, 8);
  assert.ok(admin.includes(ids.ravi));
});

test('officers see only approved complaints routed to their own department', async () => {
  const roads = (await ongoing(tokens.roads)).body.data.complaints.map(c => c.id).sort();
  assert.deepEqual(roads, [ids.routed, ids.invited, ids.done].sort());
  const water = (await ongoing(tokens.water)).body.data.complaints.map(c => c.id);
  assert.deepEqual(water, [ids.working]);
});

test('other roles and visitors cannot read the list', async () => {
  assert.equal((await ongoing(tokens.uni)).status, 403);
  assert.equal((await ongoing()).status, 401);
});
