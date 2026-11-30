const express = require('express');
const controller = require('../controllers/menu.controller');
const { requireAuth, requireRole } = require('../middleware/auth');
const { audit } = require('../middleware/audit');

const router = express.Router();

router.use(requireAuth, requireRole('admin'));

router.post('/categories',
  audit('category.create', { entity: 'category' }),
  controller.createCategory);

router.post('/items',
  audit('menu.create', { entity: 'menu_item' }),
  controller.createItem);

router.patch('/items/:id',
  audit('menu.update', { entity: 'menu_item', table: 'menu_items' }),
  controller.updateItem);

router.patch('/items/:id/availability',
  audit('menu.availability', { entity: 'menu_item', table: 'menu_items' }),
  controller.setAvailability);

router.delete('/items/:id',
  audit('menu.delete', { entity: 'menu_item', table: 'menu_items' }),
  controller.deleteItem);

module.exports = router;