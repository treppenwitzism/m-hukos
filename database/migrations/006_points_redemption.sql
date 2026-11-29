ALTER TABLE menu_items
  ADD COLUMN points_cost INT UNSIGNED NULL DEFAULT NULL AFTER points_reward;

ALTER TABLE order_items
  ADD COLUMN points_cost_each INT UNSIGNED NOT NULL DEFAULT 0 AFTER points_each;

ALTER TABLE orders
  ADD COLUMN points_spent INT UNSIGNED NOT NULL DEFAULT 0 AFTER points_earned;