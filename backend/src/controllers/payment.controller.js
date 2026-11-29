const Payments = require('../services/payment.service');
const parseId = require('../utils/parseId');

async function start(req, res) {
  res.json(await Payments.startPayment(req.user, parseId(req.params.id)));
}

async function confirm(req, res) {
  res.json({ order: await Payments.confirmForCustomer(req.user, parseId(req.params.id)) });
}

async function webhook(req, res) {
  await Payments.handleWebhook(req.body || {});
  res.status(200).json({ received: true });
}

module.exports = { start, confirm, webhook };