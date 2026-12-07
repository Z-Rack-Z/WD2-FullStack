// Runs only when no route matched. API callers get JSON, browsers get text.
function notFound(req, res) {
  if (req.path === '/api' || req.path.startsWith('/api/')) {
    return res.status(404).json({ error: `Not found: ${req.method} ${req.originalUrl}` });
  }
  res.status(404).type('text').send(`404 Not found: ${req.originalUrl}`);
}

module.exports = notFound;
