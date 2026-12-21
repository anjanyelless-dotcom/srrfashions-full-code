exports.up = (pgm) =>
  pgm.sql(`
CREATE TABLE customer_wishlist (
 user_id integer REFERENCES users(id) ON DELETE CASCADE,
 product_id integer REFERENCES products(id) ON DELETE CASCADE,
 color varchar(50) NOT NULL, created_at timestamptz DEFAULT now(),
 PRIMARY KEY(user_id,product_id,color)
);
ALTER TABLE orders ADD COLUMN courier_name varchar(100), ADD COLUMN tracking_number varchar(100), ADD COLUMN tracking_url varchar(1000);
`);
exports.down = (pgm) =>
  pgm.sql(
    "DROP TABLE customer_wishlist; ALTER TABLE orders DROP COLUMN courier_name,DROP COLUMN tracking_number,DROP COLUMN tracking_url",
  );
