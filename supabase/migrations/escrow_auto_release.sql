-- ============================================
-- Escrow Auto-Release System
-- Automatically releases funds to sellers after the 48-hour escrow window
-- and handles dispute refunds (key release back to available)
-- ============================================

-- 1. Function: auto-release expired escrow orders
-- Changes status from 'paid' to 'completed' when escrow_release_at has passed
-- and no dispute is open
CREATE OR REPLACE FUNCTION process_escrow_releases()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  released_count INTEGER := 0;
BEGIN
  UPDATE orders
  SET 
    status = 'completed',
    completed_at = COALESCE(completed_at, NOW())
  WHERE status = 'paid'
    AND escrow_release_at IS NOT NULL
    AND escrow_release_at <= NOW()
    AND (dispute_status IS NULL)  -- skip orders with active disputes
  ;
  
  GET DIAGNOSTICS released_count = ROW_COUNT;
  
  -- Log the release (optional, helpful for debugging)
  IF released_count > 0 THEN
    RAISE NOTICE 'Escrow auto-release: % order(s) completed', released_count;
  END IF;
  
  RETURN released_count;
END;
$$;

-- 2. Function: refund order (for dispute resolution)
-- Marks the disputed key as 'invalid' — it should NOT be resold since it was reported faulty.
-- The seller must upload a new working key if they want to list that product again.
CREATE OR REPLACE FUNCTION refund_order(p_order_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order RECORD;
BEGIN
  SELECT * INTO v_order FROM orders WHERE id = p_order_id;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;
  
  -- Update order status
  UPDATE orders
  SET status = 'refunded',
      dispute_status = 'resolved_buyer'
  WHERE id = p_order_id;
  
  -- Key stays as 'sold' — do NOT return it to 'available'.
  -- Key was reported faulty; recycling it would scam the next buyer.
  -- 'sold' is already the correct state (key was delivered), no status change needed.
  -- Seller must supply a new working key separately.
END;
$$;

-- 3. Function: release to seller (for dispute resolution)
-- Completes the order — seller keeps the money
CREATE OR REPLACE FUNCTION release_to_seller(p_order_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE orders
  SET status = 'completed',
      dispute_status = 'resolved_seller',
      completed_at = COALESCE(completed_at, NOW())
  WHERE id = p_order_id;
  
  -- Update dispute record
  UPDATE disputes
  SET status = 'resolved',
      resolution = 'release_seller',
      resolved_at = NOW()
  WHERE order_id = p_order_id
    AND status = 'open';
END;
$$;

-- 4. Enable pg_cron extension (if available on your Supabase plan)
-- Free tier: pg_cron is available, run this in the SQL editor
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- 5. Schedule auto-release to run every 1 minute
-- This checks for expired escrow windows and releases them
SELECT cron.schedule(
  'escrow-auto-release',         -- job name
  '* * * * *',                   -- every 1 minute
  'SELECT process_escrow_releases();'
);

-- Grant permissions
GRANT EXECUTE ON FUNCTION process_escrow_releases() TO service_role;
GRANT EXECUTE ON FUNCTION refund_order(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION release_to_seller(UUID) TO service_role;
