// General routes about the app and its theme (not the main collection).
const express = require('express');

const { PLATFORMS, STATUSES } = require('../data/constants');

const router = express.Router();

// Milestone 1 home page. Since Milestone 2 the Vue app (public/index.html)
// is served at "/" by express.static, so this page now lives at /home.
router.get('/home', (req, res) => {
  res.send(`<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8"><title>GameVault</title></head>
<body>
  <h1>GameVault</h1>
  <p>Track the video games you own, are playing, have finished, or want next.</p>
  <ul>
    <li><a href="/">/</a>: the collection app</li>
    <li><a href="/api/games">/api/games</a>: the games API</li>
    <li><a href="/about">/about</a>: about this app</li>
    <li><a href="/api/platforms">/api/platforms</a>: platform suggestions</li>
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
