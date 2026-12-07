// Request logger: prints "GET /api/games 200 3ms" for every request.
// It waits for the response's 'finish' event so it can log the final status,
// including 404s and errors handled further down the chain.
function logger(req, res, next) {
  const start = Date.now();
  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') return;
    console.log(`${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - start}ms`);
  });
  next();
}

module.exports = logger;
