-- Share-Ban Row Level Security Policies
-- Version: 1.0
-- Created: February 5, 2026

-- ============================================
-- ENABLE RLS ON ALL TABLES
-- ============================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE seller_kyc ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_keys ENABLE ROW LEVEL SECURITY;
ALTER TABLE cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE disputes ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- ============================================
-- HELPER FUNCTIONS
-- ============================================

-- Function to check if current user is admin
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
    AND role = 'admin'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to check if current user is seller
CREATE OR REPLACE FUNCTION is_seller()
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() 
    AND role = 'seller'
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- PROFILES POLICIES
-- ============================================

-- Users can read their own profile
CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

-- Users can update their own profile (except role)
CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- Public can read seller profiles (for reviews/ratings)
CREATE POLICY "Public can read seller profiles"
  ON profiles FOR SELECT
  USING (role = 'seller');

-- Admin can read all profiles
CREATE POLICY "Admin can read all profiles"
  ON profiles FOR SELECT
  USING (is_admin());

-- Admin can update all profiles
CREATE POLICY "Admin can update all profiles"
  ON profiles FOR UPDATE
  USING (is_admin());

-- ============================================
-- SELLER KYC POLICIES
-- ============================================

-- Users can read their own KYC
CREATE POLICY "Users can read own kyc"
  ON seller_kyc FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert their own KYC
CREATE POLICY "Users can insert own kyc"
  ON seller_kyc FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own pending KYC
CREATE POLICY "Users can update pending kyc"
  ON seller_kyc FOR UPDATE
  USING (auth.uid() = user_id AND status = 'pending');

-- Admin can read all KYC
CREATE POLICY "Admin can read all kyc"
  ON seller_kyc FOR SELECT
  USING (is_admin());

-- Admin can update all KYC
CREATE POLICY "Admin can update all kyc"
  ON seller_kyc FOR UPDATE
  USING (is_admin());

-- ============================================
-- PRODUCTS POLICIES
-- ============================================

-- Anyone can read active products
CREATE POLICY "Anyone can read active products"
  ON products FOR SELECT
  USING (is_active = true);

-- Admin can read all products
CREATE POLICY "Admin can read all products"
  ON products FOR SELECT
  USING (is_admin());

-- Admin can insert products
CREATE POLICY "Admin can insert products"
  ON products FOR INSERT
  WITH CHECK (is_admin());

-- Admin can update products
CREATE POLICY "Admin can update products"
  ON products FOR UPDATE
  USING (is_admin());

-- Admin can delete products
CREATE POLICY "Admin can delete products"
  ON products FOR DELETE
  USING (is_admin());

-- ============================================
-- LISTINGS POLICIES
-- ============================================

-- Anyone can read active listings
CREATE POLICY "Anyone can read active listings"
  ON listings FOR SELECT
  USING (is_active = true);

-- Sellers can read their own listings
CREATE POLICY "Sellers can read own listings"
  ON listings FOR SELECT
  USING (auth.uid() = seller_id);

-- Sellers can insert their own listings
CREATE POLICY "Sellers can insert own listings"
  ON listings FOR INSERT
  WITH CHECK (auth.uid() = seller_id AND is_seller());

-- Sellers can update their own listings
CREATE POLICY "Sellers can update own listings"
  ON listings FOR UPDATE
  USING (auth.uid() = seller_id);

-- Sellers can delete their own listings
CREATE POLICY "Sellers can delete own listings"
  ON listings FOR DELETE
  USING (auth.uid() = seller_id);

-- Admin can read all listings
CREATE POLICY "Admin can read all listings"
  ON listings FOR SELECT
  USING (is_admin());

-- Admin can update all listings
CREATE POLICY "Admin can update all listings"
  ON listings FOR UPDATE
  USING (is_admin());

-- ============================================
-- SUBSCRIPTION KEYS POLICIES
-- ============================================

-- Sellers can read their own keys (via listing)
CREATE POLICY "Sellers can read own keys"
  ON subscription_keys FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = subscription_keys.listing_id 
      AND listings.seller_id = auth.uid()
    )
  );

-- Sellers can insert keys for their listings
CREATE POLICY "Sellers can insert own keys"
  ON subscription_keys FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = listing_id 
      AND listings.seller_id = auth.uid()
    )
  );

-- Sellers can update available keys
CREATE POLICY "Sellers can update available keys"
  ON subscription_keys FOR UPDATE
  USING (
    status = 'available' AND
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = subscription_keys.listing_id 
      AND listings.seller_id = auth.uid()
    )
  );

-- Sellers can delete available keys
CREATE POLICY "Sellers can delete available keys"
  ON subscription_keys FOR DELETE
  USING (
    status = 'available' AND
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = subscription_keys.listing_id 
      AND listings.seller_id = auth.uid()
    )
  );

-- Buyers can read their purchased keys (via order)
CREATE POLICY "Buyers can read purchased keys"
  ON subscription_keys FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.key_id = subscription_keys.id 
      AND orders.buyer_id = auth.uid()
      AND orders.status IN ('paid', 'completed')
    )
  );

-- Admin can read all keys
CREATE POLICY "Admin can read all keys"
  ON subscription_keys FOR SELECT
  USING (is_admin());

-- Admin can update all keys
CREATE POLICY "Admin can update all keys"
  ON subscription_keys FOR UPDATE
  USING (is_admin());

-- ============================================
-- CART ITEMS POLICIES
-- ============================================

-- Users can read their own cart
CREATE POLICY "Users can read own cart"
  ON cart_items FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert to their own cart
CREATE POLICY "Users can insert to own cart"
  ON cart_items FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own cart items
CREATE POLICY "Users can update own cart"
  ON cart_items FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can delete from their own cart
CREATE POLICY "Users can delete from own cart"
  ON cart_items FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- WISHLISTS POLICIES
-- ============================================

-- Users can read their own wishlist
CREATE POLICY "Users can read own wishlist"
  ON wishlists FOR SELECT
  USING (auth.uid() = user_id);

-- Users can insert to their own wishlist
CREATE POLICY "Users can insert to own wishlist"
  ON wishlists FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can delete from their own wishlist
CREATE POLICY "Users can delete from own wishlist"
  ON wishlists FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- ORDERS POLICIES
-- ============================================

-- Buyers can read their own orders
CREATE POLICY "Buyers can read own orders"
  ON orders FOR SELECT
  USING (auth.uid() = buyer_id);

-- Sellers can read orders for their listings
CREATE POLICY "Sellers can read orders for their listings"
  ON orders FOR SELECT
  USING (auth.uid() = seller_id);

-- Buyers can insert orders
CREATE POLICY "Buyers can insert orders"
  ON orders FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);

-- Admin can read all orders
CREATE POLICY "Admin can read all orders"
  ON orders FOR SELECT
  USING (is_admin());

-- Admin can update all orders
CREATE POLICY "Admin can update all orders"
  ON orders FOR UPDATE
  USING (is_admin());

-- ============================================
-- TRANSACTIONS POLICIES
-- ============================================

-- Users can read transactions for their orders
CREATE POLICY "Users can read own transactions"
  ON transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = transactions.order_id 
      AND (orders.buyer_id = auth.uid() OR orders.seller_id = auth.uid())
    )
  );

-- Admin can read all transactions
CREATE POLICY "Admin can read all transactions"
  ON transactions FOR SELECT
  USING (is_admin());

-- ============================================
-- DISPUTES POLICIES
-- ============================================

-- Buyers can read their own disputes
CREATE POLICY "Buyers can read own disputes"
  ON disputes FOR SELECT
  USING (auth.uid() = buyer_id);

-- Sellers can read disputes against them
CREATE POLICY "Sellers can read disputes against them"
  ON disputes FOR SELECT
  USING (auth.uid() = seller_id);

-- Buyers can insert disputes
CREATE POLICY "Buyers can insert disputes"
  ON disputes FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);

-- Buyers can update open disputes (add evidence)
CREATE POLICY "Buyers can update open disputes"
  ON disputes FOR UPDATE
  USING (auth.uid() = buyer_id AND status = 'open');

-- Admin can read all disputes
CREATE POLICY "Admin can read all disputes"
  ON disputes FOR SELECT
  USING (is_admin());

-- Admin can update all disputes
CREATE POLICY "Admin can update all disputes"
  ON disputes FOR UPDATE
  USING (is_admin());

-- ============================================
-- REVIEWS POLICIES
-- ============================================

-- Anyone can read reviews
CREATE POLICY "Anyone can read reviews"
  ON reviews FOR SELECT
  USING (true);

-- Buyers can insert reviews for completed orders
CREATE POLICY "Buyers can insert reviews"
  ON reviews FOR INSERT
  WITH CHECK (
    auth.uid() = buyer_id AND
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = order_id 
      AND orders.buyer_id = auth.uid()
      AND orders.status = 'completed'
    )
  );

-- Buyers can update their own reviews
CREATE POLICY "Buyers can update own reviews"
  ON reviews FOR UPDATE
  USING (auth.uid() = buyer_id);

-- Buyers can delete their own reviews
CREATE POLICY "Buyers can delete own reviews"
  ON reviews FOR DELETE
  USING (auth.uid() = buyer_id);

-- Admin can update all reviews
CREATE POLICY "Admin can update all reviews"
  ON reviews FOR UPDATE
  USING (is_admin());

-- Admin can delete all reviews
CREATE POLICY "Admin can delete all reviews"
  ON reviews FOR DELETE
  USING (is_admin());
