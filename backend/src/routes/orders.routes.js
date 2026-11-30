const express = require('express');
const controller = require('../controllers/order.controller');
const { requireAuth } = require('../middleware/auth');
const qrController = require('../controllers/qr.controller');
const payments = require('../controllers/payment.controller');
const { audit } = require('../middleware/audit');

const router = express.Router();

router.use(requireAuth);

router.post('/', controller.create);
router.get('/', controller.listMine);
router.get('/pickup-slots', controller.pickupSlots);
router.get('/:id', controller.getOne);
router.get('/:id/qr', qrController.getForOrder);
router.post('/:id/cancel',
  audit('order.cancel', { entity: 'order', table: 'orders', label: (row, id) => 'Order #' + (row?.id ?? id) }),
  controller.cancel);
router.post('/:id/pay', payments.start);
router.post('/:id/pay/confirm', payments.confirm);

module.exports = router;