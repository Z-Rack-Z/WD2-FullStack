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

// Creates a fresh game so a test never depends on seed data or earlier tests.
async function createGame(fields = {}) {
  const res = await send('POST', '/api/games', { title: 'Test game', platform: 'PC', ...fields });
  assert.equal(res.status, 201);
  return res.json();
}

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
  await createGame({ status: 'wishlist' });
  const res = await send('GET', '/api/games?status=wishlist');
  assert.equal(res.status, 200);
  const games = await res.json();
  assert.ok(games.length > 0, 'filtered list should not be empty');
  assert.ok(games.every((g) => g.status === 'wishlist'));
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
  const game = await createGame();
  assert.equal((await send('GET', `/api/games/${game.id}`)).status, 200);
});

test('POST fills in defaults for status, year and note', async () => {
  const game = await createGame({ title: 'Minimal', platform: 'PC' });
  assert.equal(game.status, 'backlog');
  assert.equal(game.year, null);
  assert.equal(game.note, '');
});

test('POST cannot choose its own id', async () => {
  const game = await createGame({ id: 999999 });
  assert.notEqual(game.id, 999999);
});

test('title over 200 characters or note over 1000 gets 400', async () => {
  const longTitle = await send('POST', '/api/games', { title: 'x'.repeat(201), platform: 'PC' });
  assert.equal(longTitle.status, 400);
  assert.ok((await longTitle.json()).error);
  const longNote = await send('POST', '/api/games', { title: 'X', platform: 'PC', note: 'x'.repeat(1001) });
  assert.equal(longNote.status, 400);
  // Exactly at the limit is fine
  assert.equal((await send('POST', '/api/games', { title: 'x'.repeat(200), platform: 'PC' })).status, 201);
});

test('PUT with an invalid body on an existing id gets 400', async () => {
  const game = await createGame();
  const res = await send('PUT', `/api/games/${game.id}`, { platform: 'PC' });
  assert.equal(res.status, 400);
  assert.ok((await res.json()).error);
  // The stored game is unchanged
  assert.deepEqual(await (await send('GET', `/api/games/${game.id}`)).json(), game);
});

test('PUT on a missing id: invalid body gets 400, valid body gets 404', async () => {
  const game = await createGame();
  await send('DELETE', `/api/games/${game.id}`);
  const bad = await send('PUT', `/api/games/${game.id}`, { title: '' });
  assert.equal(bad.status, 400);
  const good = await send('PUT', `/api/games/${game.id}`, { title: 'X', platform: 'PC' });
  assert.equal(good.status, 404);
  assert.deepEqual(await good.json(), { error: 'Game not found' });
});

test('PUT replaces the whole game: omitted fields go back to defaults', async () => {
  const game = await createGame({ year: 2018, status: 'completed', note: 'Great' });
  const res = await send('PUT', `/api/games/${game.id}`, { title: 'Renamed', platform: 'Switch' });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {
    id: game.id, title: 'Renamed', platform: 'Switch', year: null, status: 'backlog', note: '',
  });
});

test('PUT cannot change the id', async () => {
  const game = await createGame();
  const res = await send('PUT', `/api/games/${game.id}`, { title: 'X', platform: 'PC', id: 999999 });
  assert.equal((await res.json()).id, game.id);
});

test('PUT and DELETE with a non-numeric id get 404', async () => {
  const put = await send('PUT', '/api/games/abc', { title: 'X', platform: 'PC' });
  assert.equal(put.status, 404);
  assert.deepEqual(await put.json(), { error: 'Game not found' });
  const del = await send('DELETE', '/api/games/abc');
  assert.equal(del.status, 404);
  assert.deepEqual(await del.json(), { error: 'Game not found' });
});
