ALTER TABLE menu_items
  ADD COLUMN is_promoted TINYINT(1) NOT NULL DEFAULT 0 AFTER is_available;