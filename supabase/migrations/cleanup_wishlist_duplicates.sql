-- Cleanup duplicate wishlist entries after adding region/duration columns
-- This script removes duplicates and sets default values for NULL fields

-- Step 1: Update NULL region/duration to default values
UPDATE wishlists
SET 
  region = 'global',
  duration = '1_month'
WHERE region IS NULL OR duration IS NULL;

-- Step 2: Remove duplicate entries (keep the oldest one per user/product/region/duration)
DELETE FROM wishlists a
WHERE EXISTS (
  SELECT 1 FROM wishlists b
  WHERE a.user_id = b.user_id
    AND a.product_id = b.product_id
    AND a.region = b.region
    AND a.duration = b.duration
    AND a.id > b.id  -- Keep the one with the smaller ID (older)
);

-- Step 3: Verify no duplicates remain
-- Run this separately to check:
-- SELECT product_id, user_id, region, duration, COUNT(*) 
-- FROM wishlists 
-- GROUP BY product_id, user_id, region, duration 
-- HAVING COUNT(*) > 1;
