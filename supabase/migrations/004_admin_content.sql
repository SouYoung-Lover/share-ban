-- ====================================================================
-- SHARE-BAN: ADMIN CONTENT TABLES
-- ====================================================================
-- Week 2: Admin-managed content (Carousel, Categories, Deals)
-- ====================================================================

-- ============================================
-- CAROUSEL ADS TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS carousel_ads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT,
  tagline TEXT,
  image_url TEXT,
  gradient_colors TEXT[] DEFAULT ARRAY['#06b6d4', '#8b5cf6', '#1e1b4b'],
  link_type TEXT CHECK (link_type IN ('product', 'category', 'external', 'none')) DEFAULT 'none',
  link_value TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_carousel_ads_active ON carousel_ads(is_active, sort_order);

-- ============================================
-- DISCOVER CATEGORIES TABLE
-- ============================================
CREATE TABLE IF NOT EXISTS discover_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category TEXT NOT NULL CHECK (category IN ('vod', 'gaming', 'ai', 'music')),
  display_name TEXT NOT NULL,
  icon TEXT DEFAULT 'apps',
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_discover_categories_active ON discover_categories(is_active, sort_order);

-- ============================================
-- SUBSCRIPTION DEALS TABLE (Promo Ads with CTA)
-- ============================================
CREATE TABLE IF NOT EXISTS subscription_deals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  image_url TEXT,
  gradient_colors TEXT[] DEFAULT ARRAY['#06b6d4', '#2563eb'],
  icon TEXT DEFAULT 'sparkles',
  cta_text TEXT DEFAULT 'Shop Now',
  cta_link_type TEXT CHECK (cta_link_type IN ('product', 'category', 'external', 'none')) DEFAULT 'none',
  cta_link_value TEXT,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_subscription_deals_active ON subscription_deals(is_active, sort_order);

-- ============================================
-- HOMEPAGE SECTIONS TABLE (Admin controls section visibility/order)
-- ============================================
CREATE TABLE IF NOT EXISTS homepage_sections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  section_type TEXT NOT NULL CHECK (section_type IN ('category_products', 'subscription_deal', 'carousel')),
  section_key TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  sort_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  config JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_homepage_sections_active ON homepage_sections(is_active, sort_order);

-- ============================================
-- TRIGGERS
-- ============================================
DROP TRIGGER IF EXISTS update_carousel_ads_updated_at ON carousel_ads;
DROP TRIGGER IF EXISTS update_discover_categories_updated_at ON discover_categories;
DROP TRIGGER IF EXISTS update_subscription_deals_updated_at ON subscription_deals;
DROP TRIGGER IF EXISTS update_homepage_sections_updated_at ON homepage_sections;

CREATE TRIGGER update_carousel_ads_updated_at
  BEFORE UPDATE ON carousel_ads
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_discover_categories_updated_at
  BEFORE UPDATE ON discover_categories
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_subscription_deals_updated_at
  BEFORE UPDATE ON subscription_deals
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_homepage_sections_updated_at
  BEFORE UPDATE ON homepage_sections
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================
ALTER TABLE carousel_ads ENABLE ROW LEVEL SECURITY;
ALTER TABLE discover_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE subscription_deals ENABLE ROW LEVEL SECURITY;
ALTER TABLE homepage_sections ENABLE ROW LEVEL SECURITY;

-- Public can read active content
CREATE POLICY "Anyone can read active carousel ads"
  ON carousel_ads FOR SELECT
  USING (is_active = true);

CREATE POLICY "Anyone can read active discover categories"
  ON discover_categories FOR SELECT
  USING (is_active = true);

CREATE POLICY "Anyone can read active subscription deals"
  ON subscription_deals FOR SELECT
  USING (is_active = true);

CREATE POLICY "Anyone can read active homepage sections"
  ON homepage_sections FOR SELECT
  USING (is_active = true);

-- Admin can manage all content
CREATE POLICY "Admin can manage carousel ads"
  ON carousel_ads FOR ALL
  USING (is_admin());

CREATE POLICY "Admin can manage discover categories"
  ON discover_categories FOR ALL
  USING (is_admin());

CREATE POLICY "Admin can manage subscription deals"
  ON subscription_deals FOR ALL
  USING (is_admin());

CREATE POLICY "Admin can manage homepage sections"
  ON homepage_sections FOR ALL
  USING (is_admin());

-- ============================================
-- SEED DATA
-- ============================================

-- Seed Carousel Ads
INSERT INTO carousel_ads (title, subtitle, tagline, gradient_colors, link_type, sort_order) VALUES
('CHEAP AS DUCK', 'UP TO EVEN', 'Up to even 98% off!', ARRAY['#06b6d4', '#8b5cf6', '#1e1b4b'], 'none', 1),
('Ultimate Gaming Access', 'GAMING SUBSCRIPTIONS', 'All Major Platforms', ARRAY['#16a34a', '#166534', '#0f172a'], 'category', 2),
('Get More Pay Less', 'SUBSCRIPTION BUNDLES', 'Limited Time Offers', ARRAY['#dc2626', '#7f1d1d', '#0f172a'], 'none', 3)
ON CONFLICT DO NOTHING;

-- Seed Discover Categories
INSERT INTO discover_categories (category, display_name, icon, sort_order) VALUES
('gaming', 'Games', 'game-controller', 1),
('vod', 'VOD', 'tv', 2),
('ai', 'AI Services', 'sparkles', 3),
('music', 'Music', 'musical-notes', 4)
ON CONFLICT DO NOTHING;

-- Seed Subscription Deals
INSERT INTO subscription_deals (title, description, icon, cta_text, gradient_colors, sort_order) VALUES
('Subscription Deals!', 'Save big on your favorite streaming services', 'sparkles', 'Shop Now', ARRAY['#06b6d4', '#2563eb'], 1)
ON CONFLICT DO NOTHING;

-- Seed Homepage Sections (controls what appears on dashboard)
INSERT INTO homepage_sections (section_key, section_type, display_name, sort_order, config) VALUES
('carousel', 'carousel', 'Hero Carousel', 1, '{}'),
('discover_categories', 'category_products', 'Discover Categories', 2, '{}'),
('gaming_products', 'category_products', 'Gaming Subscriptions', 3, '{"category": "gaming"}'),
('vod_products', 'category_products', 'VOD Subscriptions', 4, '{"category": "vod"}'),
('ai_products', 'category_products', 'AI Subscriptions', 5, '{"category": "ai"}'),
('music_products', 'category_products', 'Music Subscriptions', 6, '{"category": "music"}'),
('subscription_deal_1', 'subscription_deal', 'Subscription Deal Banner', 7, '{}')
ON CONFLICT (section_key) DO NOTHING;

-- ============================================
-- SUCCESS
-- ============================================
DO $$ 
BEGIN 
  RAISE NOTICE '✅ Admin content tables created successfully!';
END $$;
