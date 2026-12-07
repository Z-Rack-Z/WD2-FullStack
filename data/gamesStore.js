// In-memory storage for the games collection.
// Every function is async and takes the raw id string from the URL, so that
// in Milestone 3 the data can move to a real database without changing the
// router: the storage code lives here (plus a connection setup and seed script).

const SEED = [
  { title: 'Hades', platform: 'PC', year: 2020, status: 'completed', note: 'Beat it with every weapon' },
  { title: 'The Legend of Zelda: Tears of the Kingdom', platform: 'Switch', year: 2023, status: 'playing', note: '' },
  { title: 'Hollow Knight: Silksong', platform: 'PC', year: 2025, status: 'wishlist', note: 'Waiting for a sale' },
];

let nextId = 1;
const games = SEED.map((fields) => ({ ...fields, id: nextId++ }));

// Turns the URL's ":id" into a number, or null if it can't be a real id.
// Only plain digits count ("1", not "1e0", "0x1" or "01").
// Milestone 3: with MongoDB this becomes an ObjectId check; with MySQL it
// stays as is. Either way, the router does not change.
function parseId(raw) {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}

// Return copies so callers can't change stored data by accident.
const copy = (game) => (game ? { ...game } : null);

async function getAll() {
  return games.map(copy);
}

// Returns the game, or null if the id is unusable or not found.
async function getById(rawId) {
  const id = parseId(rawId);
  if (id === null) return null;
  return copy(games.find((g) => g.id === id));
}

async function create(fields) {
  // id goes last so it always wins over anything in fields.
  const game = { ...fields, id: nextId++ };
  games.push(game);
  return copy(game);
}

// Full replacement of the editable fields; the id never changes.
// Returns the updated game, or null if the id is unusable or not found.
async function update(rawId, fields) {
  const id = parseId(rawId);
  if (id === null) return null;
  const index = games.findIndex((g) => g.id === id);
  if (index === -1) return null;
  games[index] = { ...fields, id };
  return copy(games[index]);
}

// Returns true if a game was removed, false if the id is unusable or not found.
async function remove(rawId) {
  const id = parseId(rawId);
  if (id === null) return false;
  const index = games.findIndex((g) => g.id === id);
  if (index === -1) return false;
  games.splice(index, 1);
  return true;
}

module.exports = { getAll, getById, create, update, remove };
