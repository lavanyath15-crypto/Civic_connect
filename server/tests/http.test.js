const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const app = require('../src/app');

test('API serves liveness and rejects unknown routes', async (t) => {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const health = await fetch(base + '/api/v1/health');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: 'alive' });
  assert.equal((await fetch(base + '/api/v1/missing')).status, 404);
});
