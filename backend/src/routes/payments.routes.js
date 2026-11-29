const express = require('express');
const controller = require('../controllers/payment.controller');

const router = express.Router();

router.post('/webhooks/hitpay', controller.webhook);

module.exports = router;