const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const routes = require('./routes');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.set('trust proxy', Number(process.env.TRUST_PROXY || 0));

app.use(helmet());

const origins = (process.env.CORS_ORIGINS || process.env.CLIENT_URL || 'http://localhost:4200')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
app.use(cors({ origin: origins }));

app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));

app.use('/api', apiLimiter, routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;