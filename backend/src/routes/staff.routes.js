const express = require('express');
const controller = require('../controllers/qr.controller');
const { requireAuth, requireRole } = require('../middleware/auth');
const orderCtrl = require('../controllers/order.controller');
const { audit } = require('../middleware/audit');

const router = express.Router();

router.use(requireAuth, requireRole('staff', 'admin'));
router.get('/scheduled', orderCtrl.listScheduled);
router.get('/qr/:token', controller.lookup);
router.post('/qr/:token/redeem',
  audit('order.fulfill', { entity: 'order', label: (row, id) => 'Order #' + (row?.id ?? id) }),
  controller.redeem);

module.exports = router;