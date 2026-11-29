const cfg = require('../config/hitpay');
const httpError = require('../utils/httpError');

async function call(method, path, form) {
  if (!cfg.apiKey) throw httpError(503, 'Online payments are not set up yet.');

  let res;
  try {
    res = await fetch(`${cfg.apiUrl}${path}`, {
      method,
      headers: {
        'X-BUSINESS-API-KEY': cfg.apiKey,
        'X-Requested-With': 'XMLHttpRequest',
        ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
      },
      body: form ? new URLSearchParams(form).toString() : undefined,
      signal: AbortSignal.timeout(10000),
    });
  } catch (err) {
    console.error('HitPay request failed:', err.message);
    throw httpError(502, 'The payment service could not be reached. Please try again.');
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    console.error('HitPay error', res.status, JSON.stringify(data));
    throw httpError(502, 'The payment service rejected the request.');
  }
  return data;
}

function createPaymentRequest({ amount, reference, redirectUrl, purpose, email }) {
  const form = {
    amount: Number(amount).toFixed(2),
    currency: 'PHP',
    reference_number: String(reference),
    redirect_url: redirectUrl,
    purpose,
  };
  if (email) form.email = email;
  return call('POST', '/payment-requests', form);
}

function getPaymentRequest(id) {
  return call('GET', `/payment-requests/${encodeURIComponent(id)}`);
}

module.exports = { createPaymentRequest, getPaymentRequest };