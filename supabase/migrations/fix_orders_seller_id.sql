-- ============================================
-- Fix orders missing seller_id
-- Orders were created without seller_id because the cart query
-- did not include seller_id in the listing select.
-- This backfills seller_id from the linked listing.
-- ============================================

UPDATE orders o
SET seller_id = l.seller_id
FROM listings l
WHERE o.listing_id = l.id
  AND o.seller_id IS NULL;
