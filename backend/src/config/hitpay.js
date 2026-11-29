module.exports = {
  apiKey: process.env.HITPAY_API_KEY,
  apiUrl: process.env.HITPAY_API_URL || 'https://api.sandbox.hit-pay.com/v1',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:4200',
};