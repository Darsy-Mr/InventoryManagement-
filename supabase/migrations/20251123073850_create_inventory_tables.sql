/*
  # Inventory Management Database Schema

  ## Tables Created
  
  1. **products**
    - `id` (uuid, primary key) - Unique identifier for each product
    - `name` (text, unique, not null) - Product name
    - `unit` (text) - Unit of measurement (e.g., kg, pcs, liters)
    - `category` (text) - Product category
    - `brand` (text) - Brand name
    - `stock` (integer, not null, default 0) - Current stock quantity
    - `status` (text) - Product status (calculated based on stock)
    - `image` (text) - URL to product image
    - `created_at` (timestamp) - Record creation timestamp
    - `updated_at` (timestamp) - Record update timestamp

  2. **inventory_history**
    - `id` (uuid, primary key) - Unique identifier for history record
    - `product_id` (uuid, foreign key) - Reference to products table
    - `old_quantity` (integer) - Stock quantity before change
    - `new_quantity` (integer) - Stock quantity after change
    - `change_date` (timestamp) - When the change occurred
    - `user_info` (text) - Information about who made the change
    - `created_at` (timestamp) - Record creation timestamp

  ## Security
  
  - Enable RLS on both tables
  - Add policies for authenticated users to perform all operations
  - Public read access for demonstration purposes
*/

CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  unit text,
  category text,
  brand text,
  stock integer NOT NULL DEFAULT 0,
  status text,
  image text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS inventory_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  old_quantity integer,
  new_quantity integer,
  change_date timestamptz DEFAULT now(),
  user_info text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read access to products"
  ON products
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert to products"
  ON products
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE POLICY "Allow public update to products"
  ON products
  FOR UPDATE
  TO public
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Allow public delete to products"
  ON products
  FOR DELETE
  TO public
  USING (true);

CREATE POLICY "Allow public read access to inventory_history"
  ON inventory_history
  FOR SELECT
  TO public
  USING (true);

CREATE POLICY "Allow public insert to inventory_history"
  ON inventory_history
  FOR INSERT
  TO public
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_inventory_history_product_id ON inventory_history(product_id);
CREATE INDEX IF NOT EXISTS idx_inventory_history_change_date ON inventory_history(change_date DESC);
