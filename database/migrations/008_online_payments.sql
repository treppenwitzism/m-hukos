ALTER TABLE orders
  MODIFY payment_method ENUM('counter', 'paymongo', 'online') NULL DEFAULT NULL;

UPDATE orders SET payment_method = 'online' WHERE payment_method = 'paymongo';

ALTER TABLE orders
  MODIFY payment_method ENUM('counter', 'online') NULL DEFAULT NULL;

ALTER TABLE orders
  ADD COLUMN payment_ref VARCHAR(100) NULL,
  ADD COLUMN payment_url VARCHAR(500) NULL;

CREATE INDEX idx_orders_payment_ref ON orders (payment_ref);