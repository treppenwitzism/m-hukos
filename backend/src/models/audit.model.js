const { pool } = require('../config/db');

async function insert(e) {
  await pool.query(
    `INSERT INTO audit_logs
       (category, action, actor_id, actor_name, actor_role, entity_type, entity_id,
        entity_label, details, ip, user_agent, method, path, status)
     VALUES (?, ?, ?, COALESCE(?, (SELECT name FROM users WHERE id = ?)), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      e.category, e.action, e.actor_id, e.actor_name, e.actor_id, e.actor_role,
      e.entity_type, e.entity_id, e.entity_label,
      e.details ? JSON.stringify(e.details) : null,
      e.ip, e.user_agent, e.method, e.path, e.status,
    ]
  );
}

async function list({ categories, action, q, from, to, limit, offset }) {
  const where = [`category IN (${categories.map(() => '?').join(', ')})`];
  const params = [...categories];

  if (action) { where.push('action = ?'); params.push(action); }
  if (q) {
    where.push('(actor_name LIKE ? OR entity_label LIKE ? OR action LIKE ?)');
    const like = `%${q}%`;
    params.push(like, like, like);
  }
  if (from) { where.push('created_at >= ?'); params.push(from); }
  if (to) { where.push('created_at < DATE_ADD(?, INTERVAL 1 DAY)'); params.push(to); }

  const clause = `WHERE ${where.join(' AND ')}`;
  const [rows] = await pool.query(
    `SELECT * FROM audit_logs ${clause} ORDER BY id DESC LIMIT ? OFFSET ?`,
    [...params, limit, offset]
  );
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM audit_logs ${clause}`, params);
  return { rows, total };
}

async function listActions(categories) {
  const [rows] = await pool.query(
    `SELECT DISTINCT action FROM audit_logs
     WHERE category IN (${categories.map(() => '?').join(', ')}) ORDER BY action`,
    categories
  );
  return rows.map((r) => r.action);
}

module.exports = { insert, list, listActions };