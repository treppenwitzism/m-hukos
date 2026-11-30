const express = require('express');
const controller = require('../controllers/auth.controller');
const { requireAuth } = require('../middleware/auth');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimit');
const { audit } = require('../middleware/audit');

const router = express.Router();

router.post('/register', registerLimiter,
  audit('auth.register', {
    entity: 'user', category: 'security', failAction: 'auth.register_failed',
    actorFromResponse: true, details: (req) => ({ email: req.body?.email }),
  }),
  controller.register);

router.post('/login', loginLimiter,
  audit('auth.login', {
    entity: 'user', category: 'security', failAction: 'auth.login_failed',
    actorFromResponse: true, details: (req) => ({ email: req.body?.email }),
  }),
  controller.login);

router.get('/me', requireAuth, controller.me);

module.exports = router;