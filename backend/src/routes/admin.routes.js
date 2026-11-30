const router = require('express').Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const ctrl = require('../controllers/admin.controller');
const { audit } = require('../middleware/audit');

const adminOnly = [requireAuth, requireRole('admin')];

router.get('/admin/dashboard', ...adminOnly, ctrl.dashboard);
router.get('/admin/orders', ...adminOnly, ctrl.listOrders);
router.get('/admin/users', ...adminOnly, ctrl.listUsers);
router.patch('/admin/users/:id/role', ...adminOnly,
  audit('user.role', { entity: 'user', table: 'users' }),
  ctrl.setRole);
router.get('/admin/orders/:id', ...adminOnly, ctrl.getOrder);
router.get('/admin/users/:id/points', ...adminOnly, ctrl.getUserPoints);

module.exports = router;