-- Cancel a pending order: release the reserved key and delete the order.
-- SECURITY DEFINER so it bypasses RLS (no DELETE policy on orders for buyers).

DROP FUNCTION IF EXISTS cancel_pending_order(UUID);

CREATE OR REPLACE FUNCTION cancel_pending_order(p_order_id UUID)
RETURNS JSONB
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_order RECORD;
  v_caller UUID;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'Not authenticated');
  END IF;

  -- Only the buyer can cancel their own pending order
  SELECT * INTO v_order
  FROM orders
  WHERE id = p_order_id
    AND buyer_id = v_caller
    AND status = 'pending';

  IF NOT FOUND THEN
    RETURN jsonb_build_object('success', false, 'error', 'Order not found or not pending');
  END IF;

  -- Release the reserved key back to available and re-increment listing quantity
  IF v_order.key_id IS NOT NULL THEN
    UPDATE subscription_keys
    SET status = 'available', reserved_by = NULL, reserved_at = NULL
    WHERE id = v_order.key_id AND status = 'reserved';

    -- Increment listing quantity back
    UPDATE listings
    SET quantity = quantity + 1
    WHERE id = v_order.listing_id;
  END IF;

  -- Delete the pending order
  DELETE FROM orders WHERE id = p_order_id AND status = 'pending';

  RETURN jsonb_build_object('success', true);
END;
$$;

GRANT EXECUTE ON FUNCTION cancel_pending_order(UUID) TO authenticated;
