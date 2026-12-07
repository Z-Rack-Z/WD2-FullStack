// REST API for the main collection, mounted at /api/games in app.js.
// Paths are nouns; the HTTP method says what happens.
// The raw ":id" string goes straight to the store, which decides whether it is
// a usable id. For an unusable or unknown id the store returns null or false,
// and the route sends 404.
const express = require('express');
const store = require('../data/gamesStore');
const { STATUSES } = require('../data/constants');

const router = express.Router();

const MAX_TITLE = 200;
const MAX_NOTE = 1000;

function notFound(res) {
  return res.status(404).json({ error: 'Game not found' });
}

// Checks a POST/PUT body. Returns { error } or { game } with clean fields.
function validateGame(body) {
  const { title, platform, year, status = 'backlog', note = '' } = body ?? {};

  if (typeof title !== 'string' || title.trim() === '') {
    return { error: 'title is required and must be a non-empty string' };
  }
  if (title.trim().length > MAX_TITLE) {
    return { error: `title must be at most ${MAX_TITLE} characters` };
  }
  // Free text on purpose: /api/platforms lists suggestions, not a whitelist.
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
  if (note.trim().length > MAX_NOTE) {
    return { error: `note must be at most ${MAX_NOTE} characters` };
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
  const game = await store.getById(req.params.id);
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
  // Check the body first, so a bad body is always 400 and only a valid body on a
  // missing id is 404.
  const { error, game } = validateGame(req.body);
  if (error) return res.status(400).json({ error });
  const updated = await store.update(req.params.id, game);
  if (!updated) return notFound(res);
  res.json(updated);
});

// DELETE /api/games/:id: remove a game, 204 No Content
router.delete('/:id', async (req, res) => {
  const removed = await store.remove(req.params.id);
  if (!removed) return notFound(res);
  res.status(204).end();
});

module.exports = router;
