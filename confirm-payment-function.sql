-- Function to confirm payment for orders
-- This runs with elevated privileges to bypass RLS

-- Drop existing function first (if exists)
DROP FUNCTION IF EXISTS confirm_order_payment(UUID, TEXT);

CREATE OR REPLACE FUNCTION confirm_order_payment(
  p_order_id UUID,
  p_payment_intent_id TEXT
)
RETURNS TABLE (
  id UUID,
  buyer_id UUID,
  seller_id UUID,
  listing_id UUID,
  key_id UUID,
  amount DECIMAL,
  currency TEXT,
  status TEXT,
  payment_method TEXT,
  payment_intent_id TEXT,
  created_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  escrow_release_at TIMESTAMPTZ,
  dispute_status TEXT,
  trigger_job_id TEXT
)
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_order RECORD;
  v_buyer_id UUID;
BEGIN
  -- Get the authenticated user
  v_buyer_id := auth.uid();
  
  IF v_buyer_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  -- Verify order belongs to buyer and is in pending status
  SELECT * INTO v_order
  FROM orders
  WHERE orders.id = p_order_id
    AND orders.buyer_id = v_buyer_id
    AND orders.status = 'pending';
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found, does not belong to user, or is not pending';
  END IF;
  
  -- Update order status to paid with 2-minute escrow window (DEV MODE — change to 48 hours for production)
  UPDATE orders
  SET 
    status = 'paid',
    payment_intent_id = p_payment_intent_id,
    completed_at = NOW(),
    escrow_release_at = NOW() + INTERVAL '2 minutes'
  WHERE orders.id = p_order_id;
  
  -- Update key status to sold (if key exists)
  IF v_order.key_id IS NOT NULL THEN
    UPDATE subscription_keys
    SET 
      status = 'sold',
      sold_at = NOW()
    WHERE subscription_keys.id = v_order.key_id;
  END IF;
  
  -- Return updated order
  RETURN QUERY
  SELECT 
    orders.id,
    orders.buyer_id,
    orders.seller_id,
    orders.listing_id,
    orders.key_id,
    orders.amount,
    orders.currency,
    orders.status,
    orders.payment_method,
    orders.payment_intent_id,
    orders.created_at,
    orders.completed_at,
    orders.escrow_release_at,
    orders.dispute_status,
    orders.trigger_job_id
  FROM orders
  WHERE orders.id = p_order_id;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION confirm_order_payment(UUID, TEXT) TO authenticated;
