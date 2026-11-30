const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const ctrl = require('../controllers/points.controller');
const { audit } = require('../middleware/audit');

router.get('/points', requireAuth, ctrl.getMine);
router.post('/admin/users/:id/points', requireAuth, requireRole('admin'),
  audit('user.points', { entity: 'user', table: 'users', details: (req) => ({ body: req.body }) }),
  ctrl.adjust);

module.exports = router;