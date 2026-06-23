function notFound(req, res, next) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error('Unhandled error:', err);

  if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
    return res.status(409).json({ error: 'A record with these details already exists.' });
  }

  const status = err.status || 500;
  const message = err.message || 'Something went wrong on the server.';
  res.status(status).json({ error: message });
}

module.exports = { notFound, errorHandler };
