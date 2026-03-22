-- Add duration column to listings table
-- This allows each listing to specify a subscription duration

-- Add duration column
ALTER TABLE listings
ADD COLUMN IF NOT EXISTS duration VARCHAR(20) DEFAULT '1_month';

-- Add duration_months for sorting/filtering purposes (nullable for lifetime)
ALTER TABLE listings
ADD COLUMN IF NOT EXISTS duration_months INTEGER;

-- Update existing listings to have default duration values
UPDATE listings
SET duration = '1_month',
    duration_months = 1
WHERE duration IS NULL;

-- Add a check constraint for valid duration values
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'listings_duration_check'
    ) THEN
        ALTER TABLE listings
        ADD CONSTRAINT listings_duration_check 
        CHECK (duration IN ('1_month', '3_months', '6_months', '12_months', 'lifetime'));
    END IF;
END $$;

-- Create index on duration for faster filtering
CREATE INDEX IF NOT EXISTS idx_listings_duration ON listings(duration);

-- Create composite index for grouping by product + region + duration
CREATE INDEX IF NOT EXISTS idx_listings_product_region_duration 
ON listings(product_id, region, duration) WHERE is_active = true AND deleted_at IS NULL;

COMMENT ON COLUMN listings.duration IS 'Subscription duration period (1_month, 3_months, 6_months, 12_months, lifetime)';
COMMENT ON COLUMN listings.duration_months IS 'Number of months for the subscription (NULL for lifetime)';
