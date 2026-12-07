// In-memory storage for the games collection.
// Every function is async so that in Milestone 3 only this file has to
// change when the data moves to a real database; the router stays the same.

const SEED = [
  { title: 'Hades', platform: 'PC', year: 2020, status: 'completed', note: 'Beat it with every weapon' },
  { title: 'The Legend of Zelda: Tears of the Kingdom', platform: 'Switch', year: 2023, status: 'playing', note: '' },
  { title: 'Hollow Knight: Silksong', platform: 'PC', year: 2025, status: 'wishlist', note: 'Waiting for a sale' },
];

let games = [];
let nextId = 1;

function reset() {
  games = SEED.map((g) => ({ id: nextId++, ...g }));
}
reset();

// Return copies so callers can't change stored data by accident.
const copy = (game) => (game ? { ...game } : null);

async function getAll() {
  return games.map(copy);
}

async function getById(id) {
  return copy(games.find((g) => g.id === id));
}

async function create(fields) {
  const game = { id: nextId++, ...fields };
  games.push(game);
  return copy(game);
}

// Full replacement of the editable fields; the id never changes.
async function update(id, fields) {
  const index = games.findIndex((g) => g.id === id);
  if (index === -1) return null;
  games[index] = { id, ...fields };
  return copy(games[index]);
}

async function remove(id) {
  const index = games.findIndex((g) => g.id === id);
  if (index === -1) return false;
  games.splice(index, 1);
  return true;
}

module.exports = { getAll, getById, create, update, remove };
