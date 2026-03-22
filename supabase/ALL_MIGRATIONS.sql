-- ====================================================================
-- SHARE-BAN COMPLETE DATABASE SETUP
-- ====================================================================
-- Combined migrations for easy deployment
-- Version: 1.0
-- Created: February 5, 2026
--
-- USAGE:
-- 1. Copy this entire file
-- 2. Go to Supabase Dashboard > SQL Editor
-- 3. Paste and click "Run"
-- 4. After success, create test users in Authentication
-- 5. Update UUIDs in the seed section and re-run seed portion
-- ====================================================================


-- ====================================================================
-- PART 1: DATABASE SCHEMA
-- ====================================================================

-- ============================================
-- PROFILES TABLE (extends auth.users)
-- ============================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  role TEXT DEFAULT 'buyer' CHECK (role IN ('buyer', 'seller', 'admin')),
  avatar_url TEXT,
  preferred_currency TEXT DEFAULT 'USD',
  region TEXT DEFAULT 'global' CHECK (region IN ('global', 'cambodia')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_region ON profiles(region);

-- ============================================
-- SELLER KYC TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS seller_kyc (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  business_type TEXT CHECK (business_type IN ('individual', 'company')),
  country TEXT NOT NULL,
  phone TEXT,
  document_type TEXT CHECK (document_type IN ('national_id', 'passport', 'business_reg')),
  document_front_url TEXT,
  document_back_url TEXT,
  selfie_url TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES profiles(id),
  reviewed_at TIMESTAMPTZ,
  stripe_account_id TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_seller_kyc_status ON seller_kyc(status);
CREATE INDEX IF NOT EXISTS idx_seller_kyc_user_id ON seller_kyc(user_id);

-- ============================================
-- PRODUCTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  platform TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('vod', 'gaming', 'ai', 'music')),
  image_url TEXT,
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);
CREATE INDEX IF NOT EXISTS idx_products_platform ON products(platform);
CREATE INDEX IF NOT EXISTS idx_products_is_active ON products(is_active);

-- ============================================
-- LISTINGS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS listings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  seller_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  price DECIMAL(10,2) NOT NULL CHECK (price > 0),
  currency TEXT DEFAULT 'USD',
  quantity INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  region TEXT DEFAULT 'global' CHECK (region IN ('global', 'cambodia')),
  delivery_type TEXT DEFAULT 'instant' CHECK (delivery_type IN ('instant', 'manual')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_listings_product_id ON listings(product_id);
CREATE INDEX IF NOT EXISTS idx_listings_seller_id ON listings(seller_id);
CREATE INDEX IF NOT EXISTS idx_listings_is_active ON listings(is_active);
CREATE INDEX IF NOT EXISTS idx_listings_region ON listings(region);
CREATE INDEX IF NOT EXISTS idx_listings_price ON listings(price);

-- ============================================
-- SUBSCRIPTION KEYS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS subscription_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  listing_id UUID REFERENCES listings(id) ON DELETE CASCADE,
  encrypted_value TEXT NOT NULL,
  status TEXT DEFAULT 'available' CHECK (status IN ('available', 'reserved', 'sold')),
  reserved_at TIMESTAMPTZ,
  sold_at TIMESTAMPTZ,
  order_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscription_keys_listing_id ON subscription_keys(listing_id);
CREATE INDEX IF NOT EXISTS idx_subscription_keys_status ON subscription_keys(status);
CREATE INDEX IF NOT EXISTS idx_subscription_keys_order_id ON subscription_keys(order_id);

-- ============================================
-- CART ITEMS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  listing_id UUID REFERENCES listings(id) ON DELETE CASCADE,
  quantity INTEGER DEFAULT 1 CHECK (quantity > 0),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, listing_id)
);

CREATE INDEX IF NOT EXISTS idx_cart_items_user_id ON cart_items(user_id);

-- ============================================
-- WISHLISTS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS wishlists (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, product_id)
);

CREATE INDEX IF NOT EXISTS idx_wishlists_user_id ON wishlists(user_id);

-- ============================================
-- ORDERS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id UUID REFERENCES profiles(id),
  seller_id UUID REFERENCES profiles(id),
  listing_id UUID REFERENCES listings(id),
  key_id UUID REFERENCES subscription_keys(id),
  amount DECIMAL(10,2) NOT NULL CHECK (amount > 0),
  currency TEXT DEFAULT 'USD',
  payment_method TEXT CHECK (payment_method IN ('stripe', 'aba_pay')),
  payment_intent_id TEXT,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'completed', 'refunded', 'disputed')),
  dispute_status TEXT CHECK (dispute_status IN ('open', 'resolved_buyer', 'resolved_seller')),
  trigger_job_id TEXT,
  escrow_release_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_orders_buyer_id ON orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_seller_id ON orders(seller_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);

-- Add foreign key from subscription_keys to orders
DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'fk_subscription_keys_order'
  ) THEN
    ALTER TABLE subscription_keys 
    ADD CONSTRAINT fk_subscription_keys_order 
    FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL;
  END IF;
END $$;

-- ============================================
-- TRANSACTIONS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  type TEXT CHECK (type IN ('payment', 'refund', 'payout')),
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'USD',
  stripe_id TEXT,
  status TEXT,
  metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_transactions_order_id ON transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_transactions_type ON transactions(type);

-- ============================================
-- DISPUTES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  buyer_id UUID REFERENCES profiles(id),
  seller_id UUID REFERENCES profiles(id),
  reason TEXT CHECK (reason IN ('invalid_key', 'wrong_region', 'already_used', 'other')),
  description TEXT,
  evidence_urls TEXT[],
  status TEXT DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  resolution TEXT CHECK (resolution IN ('refund_buyer', 'release_seller')),
  resolved_by UUID REFERENCES profiles(id),
  resolved_at TIMESTAMPTZ,
  admin_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_disputes_order_id ON disputes(order_id);
CREATE INDEX IF NOT EXISTS idx_disputes_status ON disputes(status);

-- ============================================
-- REVIEWS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE UNIQUE,
  buyer_id UUID REFERENCES profiles(id),
  seller_id UUID REFERENCES profiles(id),
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  comment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reviews_seller_id ON reviews(seller_id);
CREATE INDEX IF NOT EXISTS idx_reviews_rating ON reviews(rating);

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing triggers to avoid duplicates
DROP TRIGGER IF EXISTS update_profiles_updated_at ON profiles;
DROP TRIGGER IF EXISTS update_seller_kyc_updated_at ON seller_kyc;
DROP TRIGGER IF EXISTS update_products_updated_at ON products;
DROP TRIGGER IF EXISTS update_listings_updated_at ON listings;

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_seller_kyc_updated_at
  BEFORE UPDATE ON seller_kyc
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_products_updated_at
  BEFORE UPDATE ON products
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_listings_updated_at
  BEFORE UPDATE ON listings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'buyer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Failed to create profile for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger to avoid duplicates
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Trigger to auto-create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Function to update listing quantity when key status changes
CREATE OR REPLACE FUNCTION update_listing_quantity()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.status != 'available' AND NEW.status = 'available' THEN
    UPDATE listings SET quantity = quantity + 1 WHERE id = NEW.listing_id;
  ELSIF OLD.status = 'available' AND NEW.status IN ('reserved', 'sold') THEN
    UPDATE listings SET quantity = quantity - 1 WHERE id = NEW.listing_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_key_status_change ON subscription_keys;

CREATE TRIGGER on_key_status_change
  AFTER UPDATE OF status ON subscription_keys
  FOR EACH ROW
  EXECUTE FUNCTION update_listing_quantity();

-- Function to increment quantity when new key is added
CREATE OR REPLACE FUNCTION increment_listing_on_key_insert()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'available' THEN
    UPDATE listings SET quantity = quantity + 1 WHERE id = NEW.listing_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS on_key_insert ON subscription_keys;

CREATE TRIGGER on_key_insert
  AFTER INSERT ON subscription_keys
  FOR EACH ROW
  EXECUTE FUNCTION increment_listing_on_key_insert();


-- ====================================================================
-- PART 2: ROW LEVEL SECURITY (RLS)
-- ====================================================================

-- Enable RLS on all tables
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

DROP POLICY IF EXISTS "Users can read own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Public can read seller profiles" ON profiles;
DROP POLICY IF EXISTS "Admin can read all profiles" ON profiles;
DROP POLICY IF EXISTS "Admin can update all profiles" ON profiles;

CREATE POLICY "Users can read own profile"
  ON profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Public can read seller profiles"
  ON profiles FOR SELECT
  USING (role = 'seller');

CREATE POLICY "Admin can read all profiles"
  ON profiles FOR SELECT
  USING (is_admin());

CREATE POLICY "Admin can update all profiles"
  ON profiles FOR UPDATE
  USING (is_admin());

-- ============================================
-- SELLER KYC POLICIES
-- ============================================

DROP POLICY IF EXISTS "Users can read own kyc" ON seller_kyc;
DROP POLICY IF EXISTS "Users can insert own kyc" ON seller_kyc;
DROP POLICY IF EXISTS "Users can update pending kyc" ON seller_kyc;
DROP POLICY IF EXISTS "Admin can read all kyc" ON seller_kyc;
DROP POLICY IF EXISTS "Admin can update all kyc" ON seller_kyc;

CREATE POLICY "Users can read own kyc"
  ON seller_kyc FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own kyc"
  ON seller_kyc FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update pending kyc"
  ON seller_kyc FOR UPDATE
  USING (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "Admin can read all kyc"
  ON seller_kyc FOR SELECT
  USING (is_admin());

CREATE POLICY "Admin can update all kyc"
  ON seller_kyc FOR UPDATE
  USING (is_admin());

-- ============================================
-- PRODUCTS POLICIES
-- ============================================

DROP POLICY IF EXISTS "Anyone can read active products" ON products;
DROP POLICY IF EXISTS "Admin can read all products" ON products;
DROP POLICY IF EXISTS "Admin can insert products" ON products;
DROP POLICY IF EXISTS "Admin can update products" ON products;
DROP POLICY IF EXISTS "Admin can delete products" ON products;

CREATE POLICY "Anyone can read active products"
  ON products FOR SELECT
  USING (is_active = true);

CREATE POLICY "Admin can read all products"
  ON products FOR SELECT
  USING (is_admin());

CREATE POLICY "Admin can insert products"
  ON products FOR INSERT
  WITH CHECK (is_admin());

CREATE POLICY "Admin can update products"
  ON products FOR UPDATE
  USING (is_admin());

CREATE POLICY "Admin can delete products"
  ON products FOR DELETE
  USING (is_admin());

-- ============================================
-- LISTINGS POLICIES
-- ============================================

DROP POLICY IF EXISTS "Anyone can read active listings" ON listings;
DROP POLICY IF EXISTS "Sellers can read own listings" ON listings;
DROP POLICY IF EXISTS "Sellers can insert own listings" ON listings;
DROP POLICY IF EXISTS "Sellers can update own listings" ON listings;
DROP POLICY IF EXISTS "Sellers can delete own listings" ON listings;
DROP POLICY IF EXISTS "Admin can read all listings" ON listings;
DROP POLICY IF EXISTS "Admin can update all listings" ON listings;

CREATE POLICY "Anyone can read active listings"
  ON listings FOR SELECT
  USING (is_active = true);

CREATE POLICY "Sellers can read own listings"
  ON listings FOR SELECT
  USING (auth.uid() = seller_id);

CREATE POLICY "Sellers can insert own listings"
  ON listings FOR INSERT
  WITH CHECK (auth.uid() = seller_id AND is_seller());

CREATE POLICY "Sellers can update own listings"
  ON listings FOR UPDATE
  USING (auth.uid() = seller_id);

CREATE POLICY "Sellers can delete own listings"
  ON listings FOR DELETE
  USING (auth.uid() = seller_id);

CREATE POLICY "Admin can read all listings"
  ON listings FOR SELECT
  USING (is_admin());

CREATE POLICY "Admin can update all listings"
  ON listings FOR UPDATE
  USING (is_admin());

-- ============================================
-- SUBSCRIPTION KEYS POLICIES
-- ============================================

DROP POLICY IF EXISTS "Sellers can read own keys" ON subscription_keys;
DROP POLICY IF EXISTS "Sellers can insert own keys" ON subscription_keys;
DROP POLICY IF EXISTS "Sellers can update available keys" ON subscription_keys;
DROP POLICY IF EXISTS "Sellers can delete available keys" ON subscription_keys;
DROP POLICY IF EXISTS "Buyers can read purchased keys" ON subscription_keys;
DROP POLICY IF EXISTS "Admin can read all keys" ON subscription_keys;
DROP POLICY IF EXISTS "Admin can update all keys" ON subscription_keys;

CREATE POLICY "Sellers can read own keys"
  ON subscription_keys FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = subscription_keys.listing_id 
      AND listings.seller_id = auth.uid()
    )
  );

CREATE POLICY "Sellers can insert own keys"
  ON subscription_keys FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM listings 
      WHERE listings.id = listing_id 
      AND listings.seller_id = auth.uid()
    )
  );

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

CREATE POLICY "Admin can read all keys"
  ON subscription_keys FOR SELECT
  USING (is_admin());

CREATE POLICY "Admin can update all keys"
  ON subscription_keys FOR UPDATE
  USING (is_admin());

-- ============================================
-- CART ITEMS POLICIES
-- ============================================

DROP POLICY IF EXISTS "Users can read own cart" ON cart_items;
DROP POLICY IF EXISTS "Users can insert to own cart" ON cart_items;
DROP POLICY IF EXISTS "Users can update own cart" ON cart_items;
DROP POLICY IF EXISTS "Users can delete from own cart" ON cart_items;

CREATE POLICY "Users can read own cart"
  ON cart_items FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert to own cart"
  ON cart_items FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cart"
  ON cart_items FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete from own cart"
  ON cart_items FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- WISHLISTS POLICIES
-- ============================================

DROP POLICY IF EXISTS "Users can read own wishlist" ON wishlists;
DROP POLICY IF EXISTS "Users can insert to own wishlist" ON wishlists;
DROP POLICY IF EXISTS "Users can delete from own wishlist" ON wishlists;

CREATE POLICY "Users can read own wishlist"
  ON wishlists FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert to own wishlist"
  ON wishlists FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete from own wishlist"
  ON wishlists FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- ORDERS POLICIES
-- ============================================

DROP POLICY IF EXISTS "Buyers can read own orders" ON orders;
DROP POLICY IF EXISTS "Sellers can read orders for their listings" ON orders;
DROP POLICY IF EXISTS "Buyers can insert orders" ON orders;
DROP POLICY IF EXISTS "Admin can read all orders" ON orders;
DROP POLICY IF EXISTS "Admin can update all orders" ON orders;

CREATE POLICY "Buyers can read own orders"
  ON orders FOR SELECT
  USING (auth.uid() = buyer_id);

CREATE POLICY "Sellers can read orders for their listings"
  ON orders FOR SELECT
  USING (auth.uid() = seller_id);

CREATE POLICY "Buyers can insert orders"
  ON orders FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Admin can read all orders"
  ON orders FOR SELECT
  USING (is_admin());

CREATE POLICY "Admin can update all orders"
  ON orders FOR UPDATE
  USING (is_admin());

-- ============================================
-- TRANSACTIONS POLICIES
-- ============================================

DROP POLICY IF EXISTS "Users can read own transactions" ON transactions;
DROP POLICY IF EXISTS "Admin can read all transactions" ON transactions;

CREATE POLICY "Users can read own transactions"
  ON transactions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM orders 
      WHERE orders.id = transactions.order_id 
      AND (orders.buyer_id = auth.uid() OR orders.seller_id = auth.uid())
    )
  );

CREATE POLICY "Admin can read all transactions"
  ON transactions FOR SELECT
  USING (is_admin());

-- ============================================
-- DISPUTES POLICIES
-- ============================================

DROP POLICY IF EXISTS "Buyers can read own disputes" ON disputes;
DROP POLICY IF EXISTS "Sellers can read disputes against them" ON disputes;
DROP POLICY IF EXISTS "Buyers can insert disputes" ON disputes;
DROP POLICY IF EXISTS "Buyers can update open disputes" ON disputes;
DROP POLICY IF EXISTS "Admin can read all disputes" ON disputes;
DROP POLICY IF EXISTS "Admin can update all disputes" ON disputes;

CREATE POLICY "Buyers can read own disputes"
  ON disputes FOR SELECT
  USING (auth.uid() = buyer_id);

CREATE POLICY "Sellers can read disputes against them"
  ON disputes FOR SELECT
  USING (auth.uid() = seller_id);

CREATE POLICY "Buyers can insert disputes"
  ON disputes FOR INSERT
  WITH CHECK (auth.uid() = buyer_id);

CREATE POLICY "Buyers can update open disputes"
  ON disputes FOR UPDATE
  USING (auth.uid() = buyer_id AND status = 'open');

CREATE POLICY "Admin can read all disputes"
  ON disputes FOR SELECT
  USING (is_admin());

CREATE POLICY "Admin can update all disputes"
  ON disputes FOR UPDATE
  USING (is_admin());

-- ============================================
-- REVIEWS POLICIES
-- ============================================

DROP POLICY IF EXISTS "Anyone can read reviews" ON reviews;
DROP POLICY IF EXISTS "Buyers can insert reviews" ON reviews;
DROP POLICY IF EXISTS "Buyers can update own reviews" ON reviews;
DROP POLICY IF EXISTS "Buyers can delete own reviews" ON reviews;
DROP POLICY IF EXISTS "Admin can update all reviews" ON reviews;
DROP POLICY IF EXISTS "Admin can delete all reviews" ON reviews;

CREATE POLICY "Anyone can read reviews"
  ON reviews FOR SELECT
  USING (true);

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

CREATE POLICY "Buyers can update own reviews"
  ON reviews FOR UPDATE
  USING (auth.uid() = buyer_id);

CREATE POLICY "Buyers can delete own reviews"
  ON reviews FOR DELETE
  USING (auth.uid() = buyer_id);

CREATE POLICY "Admin can update all reviews"
  ON reviews FOR UPDATE
  USING (is_admin());

CREATE POLICY "Admin can delete all reviews"
  ON reviews FOR DELETE
  USING (is_admin());


-- ====================================================================
-- PART 3: SEED DATA
-- ====================================================================
-- NOTE: Run this section AFTER creating test users in Auth Dashboard
-- Then update the UUIDs below and re-run this section only
-- ====================================================================

-- PRODUCTS - All Categories
INSERT INTO products (id, name, platform, category, image_url, description) VALUES
-- VOD
(gen_random_uuid(), 'Netflix Premium', 'Netflix', 'vod', 
 'https://upload.wikimedia.org/wikipedia/commons/0/08/Netflix_2015_logo.svg',
 '4K UHD streaming with 4 screens'),
(gen_random_uuid(), 'Disney+ Premium', 'Disney+', 'vod',
 'https://upload.wikimedia.org/wikipedia/commons/3/3e/Disney%2B_logo.svg',
 'Stream Disney, Marvel, Star Wars and more'),
(gen_random_uuid(), 'HBO Max', 'HBO', 'vod',
 'https://upload.wikimedia.org/wikipedia/commons/1/17/HBO_Max_Logo.svg',
 'Premium HBO content and exclusive movies'),
(gen_random_uuid(), 'Amazon Prime Video', 'Amazon', 'vod',
 'https://upload.wikimedia.org/wikipedia/commons/f/f1/Prime_Video.svg',
 'Watch movies, TV shows and originals'),
(gen_random_uuid(), 'Hulu Premium', 'Hulu', 'vod',
 'https://upload.wikimedia.org/wikipedia/commons/e/e4/Hulu_Logo.svg',
 'Stream TV shows, hit movies, originals'),
-- Gaming
(gen_random_uuid(), 'Xbox Game Pass Ultimate', 'Xbox', 'gaming',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b9/Xbox_one_logo.svg/512px-Xbox_one_logo.svg.png',
 '100+ high-quality games on console, PC, and cloud'),
(gen_random_uuid(), 'PlayStation Plus Premium', 'PlayStation', 'gaming',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/PlayStation_logo.svg/512px-PlayStation_logo.svg.png',
 'Online multiplayer + 400+ games catalog'),
(gen_random_uuid(), 'Nintendo Switch Online', 'Nintendo', 'gaming',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/Nintendo_Switch_logo%2C_square.svg/512px-Nintendo_Switch_logo%2C_square.svg.png',
 'Online play + classic games library'),
(gen_random_uuid(), 'EA Play Pro', 'EA', 'gaming',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Electronic-Arts-Logo.svg/512px-Electronic-Arts-Logo.svg.png',
 'Full access to EA games and early trials'),
(gen_random_uuid(), 'Ubisoft+ Premium', 'Ubisoft', 'gaming',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/78/Ubisoft_logo.svg/512px-Ubisoft_logo.svg.png',
 'Access to 100+ Ubisoft PC games'),
-- AI
(gen_random_uuid(), 'ChatGPT Plus', 'OpenAI', 'ai',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/ChatGPT_logo.svg/512px-ChatGPT_logo.svg.png',
 'GPT-4 access with priority and faster responses'),
(gen_random_uuid(), 'Claude Pro', 'Anthropic', 'ai',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1a/Anthropic_logo.svg/512px-Anthropic_logo.svg.png',
 'Priority access to Claude AI'),
(gen_random_uuid(), 'Midjourney Standard', 'Midjourney', 'ai',
 'https://upload.wikimedia.org/wikipedia/commons/e/e6/Midjourney_Emblem.png',
 '15 GPU hours for AI image generation'),
(gen_random_uuid(), 'GitHub Copilot', 'GitHub', 'ai',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Octicons-mark-github.svg/512px-Octicons-mark-github.svg.png',
 'AI pair programmer in your IDE'),
(gen_random_uuid(), 'Notion AI', 'Notion', 'ai',
 'https://upload.wikimedia.org/wikipedia/commons/e/e9/Notion-logo.svg',
 'AI writing assistant for Notion'),
-- Music
(gen_random_uuid(), 'Spotify Premium', 'Spotify', 'music',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/84/Spotify_icon.svg/512px-Spotify_icon.svg.png',
 'Ad-free music, offline downloads, high quality'),
(gen_random_uuid(), 'Apple Music', 'Apple', 'music',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5f/Apple_Music_icon.svg/512px-Apple_Music_icon.svg.png',
 '100 million songs with spatial audio'),
(gen_random_uuid(), 'YouTube Music Premium', 'YouTube', 'music',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6a/Youtube_Music_icon.svg/512px-Youtube_Music_icon.svg.png',
 'Ad-free music and background play'),
(gen_random_uuid(), 'Tidal HiFi', 'Tidal', 'music',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/7/74/Tidal_%28service%29_logo.svg/512px-Tidal_%28service%29_logo.svg.png',
 'Lossless and hi-res audio streaming'),
(gen_random_uuid(), 'Deezer Premium', 'Deezer', 'music',
 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/07/Deezer_logo.svg/512px-Deezer_logo.svg.png',
 '120 million tracks ad-free')
ON CONFLICT DO NOTHING;

-- ====================================================================
-- FIX: Add INSERT policies for profiles table (Migration 005)
-- ====================================================================
-- This allows the auth trigger to insert profiles for new users
-- and provides fallback if trigger fails

-- Service role can insert profiles (for trigger)
CREATE POLICY IF NOT EXISTS "Service role can insert profiles"
  ON profiles FOR INSERT
  WITH CHECK (true);

-- Users can insert their own profile (fallback if trigger fails)
CREATE POLICY IF NOT EXISTS "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- ====================================================================
-- SUCCESS MESSAGE
-- ====================================================================
DO $$
BEGIN
  RAISE NOTICE '✅ Share-Ban database setup complete!';
  RAISE NOTICE '📋 Next steps:';
  RAISE NOTICE '1. Create test users in Authentication dashboard';
  RAISE NOTICE '2. Get their UUIDs from auth.users table';
  RAISE NOTICE '3. See 003_seed_data.sql for sample listings/keys setup';
END $$;
