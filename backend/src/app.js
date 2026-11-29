// Middleware first, then routes, then error handling.
const express = require('express');
const cors = require('cors');

const routes = require('./routes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:4200' }));

app.use(express.json());

app.use(express.urlencoded({ extended: false }));

app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
