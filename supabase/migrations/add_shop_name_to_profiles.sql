-- Add shop_name column to profiles table
-- This allows sellers to have a separate shop name from their personal full name

-- Add shop_name column
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS shop_name VARCHAR(100);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_profiles_shop_name 
ON profiles(shop_name);

COMMENT ON COLUMN profiles.shop_name IS 'Seller shop name (optional, separate from personal full_name)';
