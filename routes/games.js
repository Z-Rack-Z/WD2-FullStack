// REST API for the main collection, mounted at /api/games in app.js.
// Paths are nouns; the HTTP method says what happens.
const express = require('express');
const store = require('../data/gamesStore');
const { STATUSES } = require('../data/constants');

const router = express.Router();

// Turns ":id" into a number. Only plain digits count ("1", not "1e0" or "0x1").
// Anything else can't be an existing game, so it is treated like a missing id (404).
function parseId(raw) {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

function notFound(res) {
  return res.status(404).json({ error: 'Game not found' });
}

// Checks a POST/PUT body. Returns { error } or { game } with clean fields.
function validateGame(body) {
  const { title, platform, year, status = 'backlog', note = '' } = body ?? {};

  if (typeof title !== 'string' || title.trim() === '') {
    return { error: 'title is required and must be a non-empty string' };
  }
  if (typeof platform !== 'string' || platform.trim() === '') {
    return { error: 'platform is required and must be a non-empty string' };
  }

  // Forms send numbers as strings, so accept "2020" as well as 2020.
  let cleanYear = null;
  if (year !== undefined && year !== null && year !== '') {
    const isNumber = typeof year === 'number';
    const isDigitString = typeof year === 'string' && /^\d+$/.test(year);
    if (!isNumber && !isDigitString) {
      return { error: 'year must be a whole number between 1950 and 2100' };
    }
    cleanYear = Number(year);
    if (!Number.isInteger(cleanYear) || cleanYear < 1950 || cleanYear > 2100) {
      return { error: 'year must be a whole number between 1950 and 2100' };
    }
  }
  if (!STATUSES.includes(status)) {
    return { error: `status must be one of: ${STATUSES.join(', ')}` };
  }
  if (typeof note !== 'string') {
    return { error: 'note must be a string' };
  }

  return {
    game: {
      title: title.trim(),
      platform: platform.trim(),
      year: cleanYear,
      status,
      note: note.trim(),
    },
  };
}

// GET /api/games: list all (optional ?status=playing filter)
router.get('/', async (req, res) => {
  const { status } = req.query;
  if (status !== undefined && !STATUSES.includes(status)) {
    return res.status(400).json({ error: `status must be one of: ${STATUSES.join(', ')}` });
  }
  let games = await store.getAll();
  if (status) games = games.filter((g) => g.status === status);
  res.json(games);
});

// GET /api/games/:id: one game
router.get('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const game = id && (await store.getById(id));
  if (!game) return notFound(res);
  res.json(game);
});

// POST /api/games: add a game, 201 Created
router.post('/', async (req, res) => {
  const { error, game } = validateGame(req.body);
  if (error) return res.status(400).json({ error });
  const created = await store.create(game);
  res.status(201).location(`/api/games/${created.id}`).json(created);
});

// PUT /api/games/:id: replace a game's fields
router.put('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id || !(await store.getById(id))) return notFound(res);
  const { error, game } = validateGame(req.body);
  if (error) return res.status(400).json({ error });
  res.json(await store.update(id, game));
});

// DELETE /api/games/:id: remove a game, 204 No Content
router.delete('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  if (!id || !(await store.remove(id))) return notFound(res);
  res.status(204).end();
});

module.exports = router;
