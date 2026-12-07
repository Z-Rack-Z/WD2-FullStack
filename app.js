// Builds the Express app. Kept separate from server.js so tests can
// import the app and run it on a random port.
const path = require('path');
const express = require('express');
const logger = require('./middleware/logger');
const pagesRouter = require('./routes/pages');
const gamesRouter = require('./routes/games');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Middleware order matters: each request flows through these top to bottom.

// 1. Logger first, so every request is logged, even 404s and errors.
app.use(logger);

// 2. Body parsers: must run before any route reads req.body.
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// 3. Static files: public/index.html (the Vue page) is served at "/".
app.use(express.static(path.join(__dirname, 'public')));

// 4. Routes: theme pages, then the games REST API in its own router.
app.use('/', pagesRouter);
app.use('/api/games', gamesRouter);

// 5. Nothing matched: answer with a clear 404.
app.use(notFound);

// 6. Error handler last (4 arguments): bad JSON -> 400, anything else -> 500.
app.use(errorHandler);

module.exports = app;
