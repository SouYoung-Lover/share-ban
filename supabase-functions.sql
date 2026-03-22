-- =====================================================
-- KEY RESERVATION FUNCTION (Bypasses RLS)
-- =====================================================
-- This function allows buyers to reserve keys without seeing the actual key values
-- Maintains security while enabling checkout functionality

CREATE OR REPLACE FUNCTION reserve_subscription_key(
  p_listing_id UUID,
  p_user_id UUID DEFAULT auth.uid()
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER  -- This runs with elevated privileges, bypassing RLS
AS $$
DECLARE
  v_key_record RECORD;
  v_result jsonb;
BEGIN
  -- Input validation
  IF p_listing_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Listing ID is required'
    );
  END IF;
  
  IF p_user_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false, 
      'error', 'User must be authenticated'
    );
  END IF;
  
  -- Verify the listing exists and is active
  IF NOT EXISTS (
    SELECT 1 FROM listings 
    WHERE id = p_listing_id 
    AND is_active = true 
    AND deleted_at IS NULL
  ) THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Listing not found or not available'
    );
  END IF;
  
  -- Find and reserve an available key (atomic operation)
  UPDATE subscription_keys 
  SET 
    status = 'reserved',
    reserved_at = NOW()
  WHERE id = (
    SELECT id 
    FROM subscription_keys 
    WHERE listing_id = p_listing_id 
    AND status = 'available'
    ORDER BY created_at ASC  -- FIFO
    LIMIT 1
    FOR UPDATE SKIP LOCKED  -- Handle concurrency
  )
  RETURNING id, status, reserved_at INTO v_key_record;
  
  -- Check if reservation was successful
  IF v_key_record.id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'No available keys for this listing'
    );
  END IF;
  
  -- Return success with key info (but no actual key value for security)
  RETURN jsonb_build_object(
    'success', true,
    'data', jsonb_build_object(
      'id', v_key_record.id,
      'status', v_key_record.status,
      'reserved_at', v_key_record.reserved_at,
      'listing_id', p_listing_id
    )
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Database error: ' || SQLERRM
    );
END;
$$;

-- =====================================================
-- RELEASE RESERVED KEY FUNCTION 
-- =====================================================
-- For rollback functionality when orders fail

CREATE OR REPLACE FUNCTION release_reserved_key(
  p_key_id UUID
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_updated_count INTEGER;
BEGIN
  -- Input validation
  IF p_key_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Key ID is required'
    );
  END IF;
  
  -- Release the key back to available (only if reserved)
  UPDATE subscription_keys 
  SET 
    status = 'available',
    reserved_at = NULL
  WHERE id = p_key_id 
  AND status = 'reserved';
  
  GET DIAGNOSTICS v_updated_count = ROW_COUNT;
  
  IF v_updated_count = 0 THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Key not found or not reserved by this user'
    );
  END IF;
  
  RETURN jsonb_build_object(
    'success', true,
    'message', 'Key released successfully'
  );
  
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Database error: ' || SQLERRM
    );
END;
$$;

-- =====================================================
-- USAGE EXAMPLES
-- =====================================================
/*
-- Reserve a key for a listing
SELECT reserve_subscription_key('c4779c4f-21a2-4eca-8141-d29be16b6ed9');

-- Release a reserved key
SELECT release_reserved_key('key-uuid-here');

-- Check available keys for a listing (admin query)
SELECT COUNT(*) FROM subscription_keys 
WHERE listing_id = 'c4779c4f-21a2-4eca-8141-d29be16b6ed9' 
AND status = 'available';
*/