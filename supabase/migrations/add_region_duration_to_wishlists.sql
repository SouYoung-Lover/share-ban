-- Add region and duration columns to wishlists table
-- This allows wishlisting specific product variants (product + region + duration)

-- Add region column
ALTER TABLE wishlists
ADD COLUMN IF NOT EXISTS region VARCHAR(20);

-- Add duration column
ALTER TABLE wishlists
ADD COLUMN IF NOT EXISTS duration VARCHAR(20);

-- Drop old unique constraint (user_id, product_id)
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'wishlists_user_id_product_id_key'
    ) THEN
        ALTER TABLE wishlists DROP CONSTRAINT wishlists_user_id_product_id_key;
    END IF;
END $$;

-- Add new unique constraint (user_id, product_id, region, duration)
-- This allows same product with different region/duration combinations
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'wishlists_user_product_variant_key'
    ) THEN
        ALTER TABLE wishlists
        ADD CONSTRAINT wishlists_user_product_variant_key 
        UNIQUE (user_id, product_id, region, duration);
    END IF;
END $$;

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_wishlists_user_variants 
ON wishlists(user_id, product_id, region, duration);

COMMENT ON COLUMN wishlists.region IS 'Product region (global, cambodia, us, eu, uk, asia, other)';
COMMENT ON COLUMN wishlists.duration IS 'Subscription duration (1_month, 3_months, 6_months, 12_months, lifetime)';
