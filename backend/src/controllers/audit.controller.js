const AuditService = require('../services/audit.service');

async function list(req, res) {
  res.json(await AuditService.list(req.query));
}

module.exports = { list };