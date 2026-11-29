const { rateLimit } = require('express-rate-limit');

const FIFTEEN_MIN = 15 * 60 * 1000;

const apiLimiter = rateLimit({
  windowMs: FIFTEEN_MIN,
  limit: 2000,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many requests. Please slow down and try again in a few minutes.' },
  skip: (req) => req.path.startsWith('/payments/webhooks/'), 
});

// Wrong passwords: only failed logins count
const loginLimiter = rateLimit({
  windowMs: FIFTEEN_MIN,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please wait 15 minutes and try again.' },
});

// Account creation: every attempt counts, so nobody can mass-register fake accounts
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many sign-ups from this connection. Please try again later.' },
});

module.exports = { apiLimiter, loginLimiter, registerLimiter };