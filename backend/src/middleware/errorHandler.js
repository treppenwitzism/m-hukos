const AuditService = require('../services/audit.service');

function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

function errorHandler(err, req, res, next) {
  const status = err.status || 500;
  if (status >= 500) console.error(err);

  if (status >= 500) {
    AuditService.record({
      req, status, category: 'system', action: 'error.server',
      details: { message: err.message, stack: String(err.stack || '').split('\n').slice(0, 6).join('\n') },
    });
  } else if (status === 403) {
    AuditService.record({ req, status, category: 'security', action: 'access.denied', details: { message: err.message } });
  }

  res.status(status).json({
    error: status >= 500 ? 'Something went wrong on the server.' : err.message,
  });
}

module.exports = { notFound, errorHandler };
