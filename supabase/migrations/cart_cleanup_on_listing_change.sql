-- Automatically remove cart items when a listing is modified or deleted
-- This ensures buyers don't have stale items in their cart after sellers make changes
-- Applies to all users: buyers, sellers (who can buy), and admins

-- Function to clean up cart items when listing changes
CREATE OR REPLACE FUNCTION cleanup_cart_items_on_listing_change()
RETURNS TRIGGER AS $$
BEGIN
  -- If listing is deleted or marked as deleted
  IF (TG_OP = 'DELETE' OR (NEW.deleted_at IS NOT NULL AND OLD.deleted_at IS NULL)) THEN
    -- Remove all cart items referencing this listing
    DELETE FROM cart_items 
    WHERE listing_id = COALESCE(NEW.id, OLD.id);
    
    RETURN NEW;
  END IF;

  -- If listing is deactivated (is_active changed from true to false)
  IF (NEW.is_active = false AND OLD.is_active = true) THEN
    -- Remove all cart items referencing this listing
    DELETE FROM cart_items 
    WHERE listing_id = NEW.id;
    
    RETURN NEW;
  END IF;

  -- If price changed, quantity changed to 0, or region/duration changed
  IF (NEW.price != OLD.price 
      OR (NEW.quantity = 0 AND OLD.quantity > 0)
      OR NEW.region != OLD.region 
      OR NEW.duration != OLD.duration) THEN
    -- Remove all cart items referencing this listing
    DELETE FROM cart_items 
    WHERE listing_id = NEW.id;
    
    RETURN NEW;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS trigger_cleanup_cart_on_listing_change ON listings;

-- Create trigger that fires on listing updates and deletes
CREATE TRIGGER trigger_cleanup_cart_on_listing_change
  AFTER UPDATE OR DELETE ON listings
  FOR EACH ROW
  EXECUTE FUNCTION cleanup_cart_items_on_listing_change();

COMMENT ON FUNCTION cleanup_cart_items_on_listing_change() IS 
  'Removes ALL cart items (for any user: buyer, seller, admin) when seller modifies listing (price, quantity, status, region, duration) or deletes it.';
