const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth'); 
const controller = require('../controllers/audit.controller');

router.get('/', requireAuth, requireRole('admin'), controller.list);

module.exports = router;