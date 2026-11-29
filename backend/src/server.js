// Loads settings from .env
require('dotenv').config();
require('./config/env').checkEnv();

const app = require('./app');
const { start: startQrCleanup } = require('./jobs/expireQrTokens');
const { start: startOrderExpiry } = require('./jobs/expirePendingOrders');

const port = Number(process.env.PORT) || 3000;

app.listen(port, () => {
  console.log(`API running on http://localhost:${port}`);
  console.log(`Health check: http://localhost:${port}/api/health`);
   startQrCleanup();
});
