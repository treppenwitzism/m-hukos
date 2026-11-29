require('dotenv').config();
const bcrypt = require('bcryptjs');
const { pool } = require('../src/config/db');

async function main() {
  const [name, email, password, role] = process.argv.slice(2);

  if (!name || !email || !password || !['customer', 'staff', 'admin'].includes(role)) {
    console.log('Usage: node scripts/create-user.js "Full Name" email@example.com password role');
    console.log('role: customer, staff or admin');
    process.exit(1);
  }
  if (password.length < 8) {
    console.log('The password needs at least 8 characters.');
    process.exit(1);
  }

  const hash = await bcrypt.hash(password, 10);
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name = VALUES(name), password_hash = VALUES(password_hash), role = VALUES(role)`,
    [name, email.trim().toLowerCase(), hash, role]
  );
  console.log(`${role} account ready: ${email}`);
  await pool.end();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});