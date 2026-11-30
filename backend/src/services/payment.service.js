const Order = require('../models/order.model');
const OrderService = require('./order.service');
const HitPay = require('./hitpay.service');
const cfg = require('../config/hitpay');
const httpError = require('../utils/httpError');
const AuditService = require('./audit.service');

const cents = (value) => Math.round(Number(value) * 100);

async function startPayment(user, orderId) {
  const order = await Order.findOrderById(orderId);
  if (!order || order.user_id !== user.id) throw httpError(404, 'Order not found.');
  if (order.status !== 'pending') throw httpError(409, 'This order is not waiting for payment.');
  if (order.payment_method === 'counter') throw httpError(409, 'This order is paid at the counter.');
  if (!(Number(order.total) > 0)) throw httpError(409, 'There is nothing to pay on this order.');

  const info = await Order.findPaymentInfo(orderId);
  if (info && info.payment_url) return { checkout_url: info.payment_url };

  const request = await HitPay.createPaymentRequest({
    amount: order.total,
    reference: order.id,
    redirectUrl: `${cfg.clientUrl}/orders/${order.id}`,
    purpose: `Order #${order.id}`,
    email: user.email,
  });

  if (!request || !request.id || !request.url) {
    console.error('Unexpected HitPay response:', JSON.stringify(request));
    throw httpError(502, 'The payment service gave an unexpected answer.');
  }

  await Order.setPaymentRequest(orderId, request.id, request.url);
  return { checkout_url: request.url };
}

async function confirmPayment(orderId) {
  const order = await Order.findOrderById(orderId);
  if (!order) return null;
  if (!['pending', 'expired', 'cancelled'].includes(order.status)) return order;

  const info = await Order.findPaymentInfo(orderId);
  if (!info || !info.payment_ref) return order;

  const request = await HitPay.getPaymentRequest(info.payment_ref);

  const paid =
    !!request &&
    (request.status === 'completed' ||
      (Array.isArray(request.payments) && request.payments.some((p) => p.status === 'succeeded')));
  if (!paid) return order;

  if (
    String(request.reference_number) !== String(order.id) ||
    cents(request.amount) !== cents(order.total)
  ) {
    console.error(`HitPay payment ${info.payment_ref} does not match order #${order.id}`);
    return order;
  }

  if (order.status !== 'pending') {
    console.error(`Order #${order.id} was paid at HitPay but is already ${order.status}. It needs a manual refund.`);
    return order;
  }

  AuditService.record({
    category: 'system',
    action: 'payment.refund_needed',
    entity_type: 'order', entity_id: orderId, entity_label: `Order #${orderId}`,
    details: { reason: 'Paid after the order was cancelled or expired' },
  });

  await OrderService.markPaid(orderId);
  return Order.findOrderById(orderId);
}

async function confirmForCustomer(user, orderId) {
  const order = await Order.findOrderById(orderId);
  if (!order || order.user_id !== user.id) throw httpError(404, 'Order not found.');
  return confirmPayment(orderId);
}

async function handleWebhook(body) {
  AuditService.record({ category: 'system', action: 'payment.webhook' });
  const requestId = body.payment_request_id || body.id;
  const orderId = requestId ? await Order.findIdByPaymentRef(String(requestId)) : null;
  if (!orderId) {
    console.warn('HitPay webhook for an unknown payment request:', requestId);
    return;
  }
  await confirmPayment(orderId);
}

module.exports = { startPayment, confirmForCustomer, handleWebhook };