-- Allow admin-managed categories: drop hardcoded CHECK constraints
-- Products table
ALTER TABLE products DROP CONSTRAINT IF EXISTS products_category_check;

-- Discover categories table
ALTER TABLE discover_categories DROP CONSTRAINT IF EXISTS discover_categories_category_check;

-- Create product-images storage bucket (public read, admin upload only)
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', true)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for product-images bucket

-- Anyone can view product images
DROP POLICY IF EXISTS "Public product image read" ON storage.objects;
CREATE POLICY "Public product image read"
ON storage.objects FOR SELECT
USING (bucket_id = 'product-images');

-- Only admins can upload product images
DROP POLICY IF EXISTS "Admin product image insert" ON storage.objects;
CREATE POLICY "Admin product image insert"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND is_admin()
);

-- Only admins can update product images
DROP POLICY IF EXISTS "Admin product image update" ON storage.objects;
CREATE POLICY "Admin product image update"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND is_admin()
);

-- Only admins can delete product images
DROP POLICY IF EXISTS "Admin product image delete" ON storage.objects;
CREATE POLICY "Admin product image delete"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'product-images'
  AND is_admin()
);
