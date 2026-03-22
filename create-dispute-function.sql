-- Function to create a dispute and update order status
-- This runs with elevated privileges to bypass RLS

DROP FUNCTION IF EXISTS create_dispute(UUID, UUID, TEXT, TEXT);

CREATE OR REPLACE FUNCTION create_dispute(
  p_order_id UUID,
  p_seller_id UUID,
  p_reason TEXT,
  p_description TEXT
)
RETURNS TABLE (
  id UUID,
  order_id UUID,
  buyer_id UUID,
  seller_id UUID,
  reason TEXT,
  description TEXT,
  status TEXT,
  created_at TIMESTAMPTZ
)
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_buyer_id UUID;
  v_order RECORD;
  v_dispute_id UUID;
BEGIN
  -- Get the authenticated user
  v_buyer_id := auth.uid();
  
  IF v_buyer_id IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  
  -- Verify order belongs to buyer and is in paid status
  SELECT * INTO v_order
  FROM orders
  WHERE orders.id = p_order_id
    AND orders.buyer_id = v_buyer_id
    AND orders.status = 'paid';
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found, does not belong to user, or cannot be disputed';
  END IF;
  
  -- Check escrow window (48 hours from created_at or escrow_release_at)
  IF v_order.escrow_release_at IS NOT NULL AND NOW() >= v_order.escrow_release_at THEN
    RAISE EXCEPTION 'Escrow period has ended';
  END IF;
  
  -- Check if dispute already exists
  IF EXISTS (SELECT 1 FROM disputes WHERE disputes.order_id = p_order_id) THEN
    RAISE EXCEPTION 'Dispute already exists for this order';
  END IF;
  
  -- Insert dispute
  INSERT INTO disputes (order_id, buyer_id, seller_id, reason, description, status)
  VALUES (p_order_id, v_buyer_id, p_seller_id, p_reason, p_description, 'open')
  RETURNING disputes.id INTO v_dispute_id;
  
  -- Update order status
  UPDATE orders
  SET 
    status = 'disputed',
    dispute_status = 'open'
  WHERE orders.id = p_order_id;
  
  -- Return the created dispute
  RETURN QUERY
  SELECT 
    disputes.id,
    disputes.order_id,
    disputes.buyer_id,
    disputes.seller_id,
    disputes.reason,
    disputes.description,
    disputes.status,
    disputes.created_at
  FROM disputes
  WHERE disputes.id = v_dispute_id;
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION create_dispute(UUID, UUID, TEXT, TEXT) TO authenticated;
