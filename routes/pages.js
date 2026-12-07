// General routes about the app and its theme (not the main collection).
const express = require('express');

const router = express.Router();

const PLATFORMS = ['PC', 'PS5', 'PS4', 'Xbox Series', 'Switch', 'Mobile', 'Retro'];
const STATUSES = ['backlog', 'playing', 'completed', 'wishlist'];

// Home page
router.get('/', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>GameVault</title></head>
<body>
  <h1>GameVault</h1>
  <p>Track the video games you own, are playing, have finished, or want next.</p>
  <ul>
    <li><a href="/about">/about</a>: about this app</li>
    <li><a href="/api/platforms">/api/platforms</a>: supported platforms</li>
    <li><a href="/api/statuses">/api/statuses</a>: play statuses</li>
  </ul>
</body>
</html>`);
});

// About the app and its main collection
router.get('/about', (req, res) => {
  res.json({
    app: 'GameVault',
    theme: 'Personal video-game collection tracker',
    mainCollection: 'games',
    fields: ['title', 'platform', 'year', 'status', 'note'],
  });
});

router.get('/api/platforms', (req, res) => {
  res.json(PLATFORMS);
});

router.get('/api/statuses', (req, res) => {
  res.json(STATUSES);
});

// Reads a JSON or form body and answers with what it received.
router.post('/api/echo', (req, res) => {
  res.json({ received: req.body ?? {} });
});

module.exports = router;
module.exports.PLATFORMS = PLATFORMS;
module.exports.STATUSES = STATUSES;
