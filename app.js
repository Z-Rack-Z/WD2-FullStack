// Builds the Express app. Kept separate from server.js so tests can
// import the app and run it on a random port.
const express = require('express');
const pagesRouter = require('./routes/pages');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// 1. Body parsers: must run before any route reads req.body.
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// 2. Routes.
app.use('/', pagesRouter);

// 3. Nothing matched: answer with a clear 404.
app.use(notFound);

// 4. Error handler last (4 arguments), e.g. malformed JSON -> 400.
app.use(errorHandler);

module.exports = app;
