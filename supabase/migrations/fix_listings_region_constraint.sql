-- Update listings table region constraint to support more regions
-- This allows sellers to specify different regions for their listings

-- Drop the old constraint
ALTER TABLE listings DROP CONSTRAINT IF EXISTS listings_region_check;

-- Add new constraint with expanded region options
ALTER TABLE listings 
ADD CONSTRAINT listings_region_check 
CHECK (region IN ('global', 'cambodia', 'us', 'eu', 'uk', 'asia', 'other'));
