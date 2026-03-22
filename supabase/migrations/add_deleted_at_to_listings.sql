-- Add deleted_at column to listings table for soft deletes
-- This separates deletion (permanent) from is_active (pause/activate)

ALTER TABLE listings 
ADD COLUMN IF NOT EXISTS deleted_at TIMESTAMPTZ DEFAULT NULL;

-- Create index for filtering deleted listings
CREATE INDEX IF NOT EXISTS idx_listings_deleted_at ON listings(deleted_at);

-- Update any existing inactive listings to be active (in case they were deleted before)
-- This is optional - only run if you want to restore previously "deleted" listings
-- UPDATE listings SET is_active = true WHERE is_active = false;
