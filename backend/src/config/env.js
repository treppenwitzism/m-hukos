const REQUIRED = ['DB_HOST', 'DB_USER', 'DB_NAME', 'JWT_SECRET'];

function checkEnv() {
  const missing = REQUIRED.filter((key) => !process.env[key]);
  if (missing.length > 0) {
    console.error(`Missing in .env: ${missing.join(', ')}`);
    process.exit(1);
  }

  if (process.env.NODE_ENV !== 'production') return;

  const problems = [];
  const secret = process.env.JWT_SECRET;
  if (secret.length < 32 || secret.startsWith('change-me')) {
    problems.push('JWT_SECRET must be a random string of at least 32 characters.');
  }
  if (!/^https:\/\//.test(process.env.CLIENT_URL || '')) {
    problems.push('CLIENT_URL must be the https address of the website.');
  }
  if (problems.length > 0) {
    console.error('Unsafe production settings:\n- ' + problems.join('\n- '));
    process.exit(1);
  }

  if (!process.env.HITPAY_API_KEY) {
    console.warn('Warning: HITPAY_API_KEY is not set, so online payments will not work.');
  }
  if ((process.env.HITPAY_API_URL || '').includes('sandbox')) {
    console.warn('Warning: HITPAY_API_URL still points to the HitPay sandbox.');
  }
}

module.exports = { checkEnv };