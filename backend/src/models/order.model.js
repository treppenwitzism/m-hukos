const { pool } = require('../config/db');

async function findMenuItemsByIds(ids, db = pool) {
  const [rows] = await db.query(
    'SELECT id, name, price, is_available, points_reward, points_cost FROM menu_items WHERE id IN (?) AND is_deleted = 0',
    [ids]
  );
  return rows;
}

async function createOrder({ user_id, total, scheduled_for, points_spent = 0 }, db = pool) {
  const [result] = await db.query(
    'INSERT INTO orders (user_id, total, scheduled_for, points_spent) VALUES (?, ?, ?, ?)',
    [user_id, total, scheduled_for, points_spent]
  );
  return result.insertId;
}

// One INSERT for all lines
async function createOrderItems(orderId, lines, db = pool) {
  const values = lines.map((line) => [
    orderId, line.menu_item_id, line.quantity, line.unit_price,
    line.points_each ?? 0, line.points_cost_each ?? 0,
  ]);
  await db.query(
    'INSERT INTO order_items (order_id, menu_item_id, quantity, unit_price, points_each, points_cost_each) VALUES ?',
    [values]
  );
}

// Adds an "items" list to each order, using one query for all of them
async function attachItems(orders) {
  if (orders.length === 0) return [];

  const [items] = await pool.query(
    `SELECT oi.order_id, oi.id, oi.menu_item_id, mi.name, oi.quantity, oi.unit_price, oi.points_each, oi.points_cost_each
     FROM order_items oi
     JOIN menu_items mi ON mi.id = oi.menu_item_id
     WHERE oi.order_id IN (?)
     ORDER BY oi.id`,
    [orders.map((order) => order.id)]
  );

  return orders.map((order) => ({
    ...order,
    items: items
      .filter((item) => item.order_id === order.id)
      .map(({ order_id, ...item }) => ({
        ...item,
        line_total: Math.round(item.unit_price * 100 * item.quantity) / 100,
      })),
  }));
}

async function findOrderById(id) {
  const [rows] = await pool.query(
    'SELECT id, user_id, status, total, points_spent, payment_method, scheduled_for, created_at FROM orders WHERE id = ?',
    [id]
  );
  if (!rows[0]) return null;
  const [order] = await attachItems([rows[0]]);
  return order;
}

async function listOrdersByUser(userId, limit = 50) {
  const [rows] = await pool.query(
    `SELECT id, user_id, status, total, points_spent, payment_method, scheduled_for, created_at
     FROM orders WHERE user_id = ?
     ORDER BY created_at DESC, id DESC LIMIT ?`,
    [userId, limit]
  );
  return attachItems(rows);
}

// Changes only if still pending
async function cancelIfPending(id, db = pool) {
  const [result] = await db.query(
    "UPDATE orders SET status = 'cancelled' WHERE id = ? AND status = 'pending'",
    [id]
  );
  return result.affectedRows === 1;
}

// Also only changes if still pending
async function markPaidIfPending(id, db = pool) {
  const [result] = await db.query(
    "UPDATE orders SET status = 'paid' WHERE id = ? AND status = 'pending'",
    [id]
  );
  return result.affectedRows === 1;
}

async function markFulfilled(id, db = pool) {
  const [result] = await db.query(
    "UPDATE orders SET status = 'fulfilled' WHERE id = ? AND status = 'paid'",
    [id]
  );
  return result.affectedRows === 1;
}

async function listScheduled(from, to, db = pool) {
  const [rows] = await db.query(
    `SELECT o.id, o.status, o.total, o.scheduled_for, u.name AS customer_name
       FROM orders o
       JOIN users u ON u.id = o.user_id
      WHERE o.scheduled_for IS NOT NULL
        AND o.scheduled_for >= ? AND o.scheduled_for < ?
        AND o.status IN ('pending', 'paid')
      ORDER BY o.scheduled_for ASC`,
    [from, to]
  );
  return rows;
}

async function setPaymentMethod(id, method, db = pool) {
  await db.query('UPDATE orders SET payment_method = ? WHERE id = ?', [method, id]);
}

async function findStalePending({ onlineBefore, counterBefore }, db = pool) {
  const [rows] = await db.query(
    `SELECT id, user_id, points_spent FROM orders
      WHERE status = 'pending'
        AND (
          (payment_method = 'counter' AND created_at < ?)
          OR (COALESCE(payment_method, 'online') <> 'counter' AND created_at < ?)
        )`,
    [counterBefore, onlineBefore]
  );
  return rows;
}

async function expireIfPending(id, db = pool) {
  const [result] = await db.query(
    "UPDATE orders SET status = 'expired' WHERE id = ? AND status = 'pending'",
    [id]
  );
  return result.affectedRows === 1;
}

async function setPaymentRequest(id, ref, url, db = pool) {
  await db.query('UPDATE orders SET payment_ref = ?, payment_url = ? WHERE id = ?', [ref, url, id]);
}

async function findPaymentInfo(id, db = pool) {
  const [rows] = await db.query('SELECT payment_ref, payment_url FROM orders WHERE id = ?', [id]);
  return rows[0] || null;
}

async function findIdByPaymentRef(ref, db = pool) {
  const [rows] = await db.query('SELECT id FROM orders WHERE payment_ref = ? LIMIT 1', [ref]);
  return rows[0] ? rows[0].id : null;
}

module.exports = {
  findMenuItemsByIds,
  createOrder,
  createOrderItems,
  findOrderById,
  listOrdersByUser,
  cancelIfPending,
  markPaidIfPending,
  markFulfilled,
  listScheduled,
  setPaymentMethod,
  findStalePending,
  expireIfPending,
  setPaymentRequest,
  findPaymentInfo,
  findIdByPaymentRef,
};