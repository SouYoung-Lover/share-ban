-- Fix: Allow users to read profiles of people they have orders with.
-- Uses SECURITY DEFINER functions to bypass RLS and avoid infinite recursion.

-- ============================================
-- STEP 1: Clean up any previous attempts
-- ============================================
DROP POLICY IF EXISTS "Users can read profiles of their order counterparts" ON profiles;
DROP FUNCTION IF EXISTS get_order_counterpart_ids();
DROP FUNCTION IF EXISTS get_seller_completed_sales_count(uuid);

-- ============================================
-- STEP 2: Helper function — get profile IDs of order counterparts
-- SECURITY DEFINER bypasses RLS on orders table (avoids recursion)
-- ============================================
CREATE OR REPLACE FUNCTION get_order_counterpart_ids()
RETURNS SETOF uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT buyer_id FROM orders WHERE seller_id = auth.uid()
  UNION
  SELECT seller_id FROM orders WHERE buyer_id = auth.uid();
$$;

-- ============================================
-- STEP 3: Helper function — count ALL completed sales for a seller
-- SECURITY DEFINER so any user can see accurate seller sales count
-- (e.g. buyer viewing product detail page)
-- ============================================
CREATE OR REPLACE FUNCTION get_seller_completed_sales_count(p_seller_id uuid)
RETURNS integer
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT COUNT(*)::integer FROM orders
  WHERE seller_id = p_seller_id AND status = 'completed';
$$;

-- ============================================
-- STEP 4: RLS policy — sellers can read buyer profiles, buyers can read seller profiles
-- ============================================
CREATE POLICY "Users can read profiles of their order counterparts"
  ON profiles FOR SELECT
  USING (id IN (SELECT get_order_counterpart_ids()));
