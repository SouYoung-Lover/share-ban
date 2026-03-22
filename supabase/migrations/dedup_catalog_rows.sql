-- Remove duplicate discover_categories rows, keeping the oldest per slug
DELETE FROM discover_categories
WHERE id NOT IN (
  SELECT DISTINCT ON (category) id
  FROM discover_categories
  ORDER BY category, created_at ASC
);

-- Remove duplicate products rows, keeping the oldest per name+category
DELETE FROM products
WHERE id NOT IN (
  SELECT DISTINCT ON (name, category) id
  FROM products
  ORDER BY name, category, created_at ASC
);

-- Add unique constraints to prevent future duplicates
ALTER TABLE discover_categories
  DROP CONSTRAINT IF EXISTS discover_categories_category_unique,
  ADD CONSTRAINT discover_categories_category_unique UNIQUE (category);

ALTER TABLE products
  DROP CONSTRAINT IF EXISTS products_name_category_unique,
  ADD CONSTRAINT products_name_category_unique UNIQUE (name, category);
