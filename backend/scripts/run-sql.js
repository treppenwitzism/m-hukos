// Usage: node scripts/run-sql.js path/to/file.sql
require('dotenv').config();
const fs = require('fs');
const mysql = require('mysql2/promise');

async function main() {
  const file = process.argv[2];
  if (!file) {
    console.log('Usage: node scripts/run-sql.js path/to/file.sql');
    process.exit(1);
  }

  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.DB_SSL === 'true' ? { minVersion: 'TLSv1.2', rejectUnauthorized: true } : undefined,
    multipleStatements: true,
  });

  const db = process.env.DB_NAME;
  await conn.query(`CREATE DATABASE IF NOT EXISTS \`${db}\``);
  await conn.changeUser({ database: db });
  await conn.query(fs.readFileSync(file, 'utf8'));

  console.log(`Ran ${file} on ${db}`);
  await conn.end();
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});