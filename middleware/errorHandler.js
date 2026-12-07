// Error-handling middleware: Express recognizes it by its 4 arguments.
// Any error thrown in a route (or passed to next(err)) ends up here.
function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  // Malformed JSON, or JSON that isn't an object/array (express.json is strict)
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body must be a valid JSON object or array' });
  }

  // Trust err.status only if it is a real HTTP error code; anything else is a 500.
  const isHttpError = Number.isInteger(err.status) && err.status >= 400 && err.status <= 599;
  const status = isHttpError ? err.status : 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    error: status >= 500 ? 'Something went wrong on the server' : err.message,
  });
}

module.exports = errorHandler;
