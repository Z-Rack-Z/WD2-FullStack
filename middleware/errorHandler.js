// Error-handling middleware: Express recognizes it by its 4 arguments.
// Any error thrown in a route (or passed to next(err)) ends up here.
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // Malformed JSON body from express.json()
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }

  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: status >= 500 ? 'Something went wrong on the server' : err.message,
  });
}

module.exports = errorHandler;
