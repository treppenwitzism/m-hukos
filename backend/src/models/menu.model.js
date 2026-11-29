const { pool } = require('../config/db');

const toItem = (row) => ({ ...row, is_available: Boolean(row.is_available) });

// The only columns an admin may edit.
const EDITABLE = ['category_id', 'name', 'description', 'price', 'image_url', 'points_reward', 'points_cost', 'is_promoted'];

async function listCategoriesWithItems() {
  const [categories] = await pool.query(
    'SELECT id, name, sort_order FROM categories ORDER BY sort_order, id'
  );
  const [items] = await pool.query(
    `SELECT id, category_id, name, description, price, image_url, is_available, points_reward, points_cost, is_promoted,
          (SELECT ROUND(AVG(r.rating), 1) FROM reviews r
            WHERE r.menu_item_id = menu_items.id AND r.status = 'visible') AS avg_rating,
          (SELECT COUNT(*) FROM reviews r
            WHERE r.menu_item_id = menu_items.id AND r.status = 'visible') AS review_count
     FROM menu_items WHERE is_deleted = 0 ORDER BY name`
  );
  return categories.map((category) => ({
    ...category,
    items: items.filter((item) => item.category_id === category.id).map((row) => toItem(row, { avg_rating: row.avg_rating, review_count: row.review_count })),
  }));
}

async function findItemById(id) {
  const [rows] = await pool.query(
    `SELECT id, category_id, name, description, price, image_url, is_available, points_reward, points_cost, is_promoted
     FROM menu_items WHERE id = ? AND is_deleted = 0`,
    [id]
  );
  return rows[0] ? toItem(rows[0]) : null;
}

async function findCategoryById(id) {
  const [rows] = await pool.query(
    'SELECT id, name, sort_order FROM categories WHERE id = ?',
    [id]
  );
  return rows[0] || null;
}

async function createCategory({ name, sort_order }) {
  const [result] = await pool.query(
    'INSERT INTO categories (name, sort_order) VALUES (?, ?)',
    [name, sort_order]
  );
  return result.insertId;
}

async function createItem({ category_id, name, description, price, image_url, points_reward, points_cost, is_promoted }) {
  const [result] = await pool.query(
    'INSERT INTO menu_items (category_id, name, description, price, image_url, points_reward, points_cost, is_promoted) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [category_id, name, description, price, image_url, points_reward, points_cost, is_promoted]
  );
  return result.insertId;
}

async function updateItem(id, fields) {
  const sets = [];
  const values = [];
  for (const column of EDITABLE) {
    if (fields[column] !== undefined) {
      sets.push(`${column} = ?`);
      values.push(fields[column]);
    }
  }
  if (sets.length === 0) return;
  await pool.query(`UPDATE menu_items SET ${sets.join(', ')} WHERE id = ?`, [...values, id]);
}

async function setAvailability(id, isAvailable) {
  await pool.query('UPDATE menu_items SET is_available = ? WHERE id = ?', [isAvailable ? 1 : 0, id]);
}

// Soft delete as past orders still point to this row.
async function softDeleteItem(id) {
  await pool.query('UPDATE menu_items SET is_deleted = 1 WHERE id = ?', [id]);
}

async function countPromoted(excludeId = 0) {
  const [rows] = await pool.query(
    'SELECT COUNT(*) AS n FROM menu_items WHERE is_promoted = 1 AND is_deleted = 0 AND id <> ?',
    [excludeId]
  );
  return rows[0].n;
}

module.exports = {
  listCategoriesWithItems,
  findItemById,
  findCategoryById,
  createCategory,
  createItem,
  updateItem,
  setAvailability,
  softDeleteItem,
  countPromoted
};