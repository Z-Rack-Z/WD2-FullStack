// Run with: npm test
// Starts the app on a random free port and checks every route and status code.
process.env.NODE_ENV = 'test';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const app = require('../app');

let server;
let base;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://localhost:${server.address().port}`;
});

after(() => server.close());

const send = (method, path, body) =>
  fetch(base + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });

test('Milestone 1 routes', async () => {
  assert.equal((await fetch(base + '/home')).status, 200);
  assert.equal((await fetch(base + '/about')).status, 200);
  assert.ok((await (await fetch(base + '/api/platforms')).json()).includes('PC'));
  assert.ok((await (await fetch(base + '/api/statuses')).json()).includes('backlog'));
});

test('POST /api/echo answers with a JSON body it received', async () => {
  const res = await send('POST', '/api/echo', { title: 'Hades' });
  assert.deepEqual(await res.json(), { received: { title: 'Hades' } });
});

test('POST /api/echo answers with a form body it received', async () => {
  const res = await fetch(base + '/api/echo', {
    method: 'POST',
    body: new URLSearchParams({ title: 'Celeste' }),
  });
  assert.deepEqual(await res.json(), { received: { title: 'Celeste' } });
});

test('unknown addresses get 404', async () => {
  const api = await fetch(base + '/api/nothing-here');
  assert.equal(api.status, 404);
  assert.ok((await api.json()).error);
  assert.equal((await fetch(base + '/nothing-here')).status, 404);
});

test('malformed JSON gets 400, not a crash', async () => {
  const res = await fetch(base + '/api/games', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json',
  });
  assert.equal(res.status, 400);
  assert.ok((await res.json()).error);
});

test('static Vue page is served at /', async () => {
  const res = await fetch(base + '/');
  assert.equal(res.status, 200);
  assert.match(await res.text(), /vue/i);
});

test('games CRUD lifecycle', async () => {
  // GET all
  const list = await send('GET', '/api/games');
  assert.equal(list.status, 200);
  assert.ok(Array.isArray(await list.json()));

  // POST -> 201 with id and Location header
  const created = await send('POST', '/api/games', {
    title: 'Celeste', platform: 'Switch', year: 2018, status: 'completed', note: 'B-sides next',
  });
  assert.equal(created.status, 201);
  assert.match(created.headers.get('content-type'), /application\/json/);
  const game = await created.json();
  assert.equal(game.title, 'Celeste');
  assert.equal(created.headers.get('location'), `/api/games/${game.id}`);

  // GET one
  const one = await send('GET', `/api/games/${game.id}`);
  assert.equal(one.status, 200);
  assert.deepEqual(await one.json(), game);

  // PUT -> 200 with updated fields, same id
  const updated = await send('PUT', `/api/games/${game.id}`, { ...game, status: 'playing' });
  assert.equal(updated.status, 200);
  const after = await updated.json();
  assert.equal(after.status, 'playing');
  assert.equal(after.id, game.id);

  // DELETE -> 204, empty body
  const deleted = await send('DELETE', `/api/games/${game.id}`);
  assert.equal(deleted.status, 204);
  assert.equal(await deleted.text(), '');

  // The deleted (real, numeric) id is now 404 for GET, PUT and DELETE
  for (const method of ['GET', 'PUT', 'DELETE']) {
    const res = await send(method, `/api/games/${game.id}`, method === 'PUT' ? game : undefined);
    assert.equal(res.status, 404, `${method} after delete`);
    assert.deepEqual(await res.json(), { error: 'Game not found' });
  }
});

test('status filter: valid filters, unknown gets 400', async () => {
  const res = await send('GET', '/api/games?status=wishlist');
  assert.equal(res.status, 200);
  assert.ok((await res.json()).every((g) => g.status === 'wishlist'));
  assert.equal((await send('GET', '/api/games?status=nonsense')).status, 400);
});

test('non-numeric id gets 404 JSON', async () => {
  const res = await send('GET', '/api/games/abc');
  assert.equal(res.status, 404);
  assert.ok((await res.json()).error);
});

test('POST with missing or wrong-typed fields gets 400', async () => {
  assert.equal((await send('POST', '/api/games', { platform: 'PC' })).status, 400);
  assert.equal((await send('POST', '/api/games', { title: 'X', platform: 'PC', year: 'soon' })).status, 400);
  assert.equal((await send('POST', '/api/games', { title: 'X', platform: 'PC', status: 'nope' })).status, 400);
  // Wrong types must be 400, not coerced or a 500
  assert.equal((await send('POST', '/api/games', { title: 'X', platform: 'PC', year: [2020] })).status, 400);
  assert.equal((await send('POST', '/api/games', { title: 'X', platform: 'PC', year: { a: 1 } })).status, 400);
  assert.equal((await send('POST', '/api/games', { title: 'X', platform: 'PC', year: true })).status, 400);
  assert.equal((await send('POST', '/api/games', { title: 'X', platform: 'PC', year: ' 2020 ' })).status, 400);
  // A plain digit string (what HTML forms send) is accepted
  assert.equal((await send('POST', '/api/games', { title: 'X', platform: 'PC', year: '2020' })).status, 201);
});

test('only plain decimal ids are accepted', async () => {
  for (const id of ['1e0', '0x1', '01', '-1', '1.0']) {
    assert.equal((await send('GET', `/api/games/${id}`)).status, 404, id);
  }
  assert.equal((await send('GET', '/api/games/1')).status, 200);
});
