-- Add image_url column to carousel_ads (image-only ads, no text/gradient)
ALTER TABLE carousel_ads ADD COLUMN IF NOT EXISTS image_url TEXT;

-- Drop old text/gradient columns that are no longer needed
-- (keeping them won't break anything, but clean up is nice)
-- ALTER TABLE carousel_ads DROP COLUMN IF EXISTS title;
-- ALTER TABLE carousel_ads DROP COLUMN IF EXISTS tagline;
-- ALTER TABLE carousel_ads DROP COLUMN IF EXISTS gradient_colors;

-- Enable RLS
ALTER TABLE carousel_ads ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist, then recreate
DROP POLICY IF EXISTS "Anyone can read active carousel ads" ON carousel_ads;
DROP POLICY IF EXISTS "Admins have full access to carousel ads" ON carousel_ads;

-- Public read for active ads (mobile app reads with anon key)
CREATE POLICY "Anyone can read active carousel ads"
ON carousel_ads FOR SELECT
TO public
USING (is_active = true);

-- Admins can do everything (uses your existing is_admin() function)
CREATE POLICY "Admins have full access to carousel ads"
ON carousel_ads FOR ALL
TO authenticated
USING (is_admin())
WITH CHECK (is_admin());

-- Create storage bucket for ad images
INSERT INTO storage.buckets (id, name, public)
VALUES ('ad-images', 'ad-images', true)
ON CONFLICT (id) DO NOTHING;

-- Anyone can view ad images (public bucket)
DROP POLICY IF EXISTS "Public read ad images" ON storage.objects;
CREATE POLICY "Public read ad images"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'ad-images');

-- Only admins can upload ad images
DROP POLICY IF EXISTS "Admins can upload ad images" ON storage.objects;
CREATE POLICY "Admins can upload ad images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'ad-images' AND is_admin());

-- Admins can update/delete ad images
DROP POLICY IF EXISTS "Admins can update ad images" ON storage.objects;
CREATE POLICY "Admins can update ad images"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id = 'ad-images' AND is_admin());

DROP POLICY IF EXISTS "Admins can delete ad images" ON storage.objects;
CREATE POLICY "Admins can delete ad images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'ad-images' AND is_admin());
