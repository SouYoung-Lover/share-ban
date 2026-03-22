-- Share-Ban Seed Data for Development
-- Version: 1.0
-- Created: February 5, 2026
-- Run this AFTER creating test users in Supabase Auth Dashboard

-- ============================================
-- INSTRUCTIONS
-- ============================================
-- 1. First create these users in Supabase Auth Dashboard:
--    - admin@shareban.dev (password: Admin123!)
--    - seller1@shareban.dev (password: Seller123!)
--    - seller2@shareban.dev (password: Seller123!)
--    - buyer1@shareban.dev (password: Buyer123!)
--    - buyer2@shareban.dev (password: Buyer123!)
--
-- 2. Get the UUIDs from the auth.users table
-- 3. Replace the UUIDs below with actual UUIDs
-- 4. Run this seed file

-- ============================================
-- PLACEHOLDER UUIDs (REPLACE WITH REAL ONES)
-- ============================================
-- These will be replaced after creating users in Auth Dashboard
DO $$
DECLARE
  admin_id UUID := '00000000-0000-0000-0000-000000000001';
  seller1_id UUID := '00000000-0000-0000-0000-000000000002';
  seller2_id UUID := '00000000-0000-0000-0000-000000000003';
  buyer1_id UUID := '00000000-0000-0000-0000-000000000004';
  buyer2_id UUID := '00000000-0000-0000-0000-000000000005';
BEGIN
  -- Note: These inserts will be handled by the auth trigger
  -- This block is for updating roles after users are created
  
  UPDATE profiles SET role = 'admin' WHERE id = admin_id;
  UPDATE profiles SET role = 'seller', full_name = 'Key Master Shop' WHERE id = seller1_id;
  UPDATE profiles SET role = 'seller', full_name = 'Digital Keys Pro' WHERE id = seller2_id;
  UPDATE profiles SET role = 'buyer', full_name = 'Test Buyer One' WHERE id = buyer1_id;
  UPDATE profiles SET role = 'buyer', full_name = 'Test Buyer Two' WHERE id = buyer2_id;
END $$;

-- ============================================
-- PRODUCTS - VOD Category
-- ============================================
INSERT INTO products (id, name, platform, category, image_url, description) VALUES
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
 'Stream TV shows, hit movies, originals');

-- ============================================
-- PRODUCTS - Gaming Category
-- ============================================
INSERT INTO products (id, name, platform, category, image_url, description) VALUES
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
 'Access to 100+ Ubisoft PC games');

-- ============================================
-- PRODUCTS - AI Subscriptions Category
-- ============================================
INSERT INTO products (id, name, platform, category, image_url, description) VALUES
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
 'AI writing assistant for Notion');

-- ============================================
-- PRODUCTS - Music Category
-- ============================================
INSERT INTO products (id, name, platform, category, image_url, description) VALUES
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
 '120 million tracks ad-free');

-- ============================================
-- SAMPLE LISTINGS (Run after creating seller users)
-- ============================================
-- Note: Replace seller1_id and seller2_id with real UUIDs

DO $$
DECLARE
  seller1_id UUID := '00000000-0000-0000-0000-000000000002';
  seller2_id UUID := '00000000-0000-0000-0000-000000000003';
  netflix_id UUID;
  disney_id UUID;
  xbox_id UUID;
  chatgpt_id UUID;
  spotify_id UUID;
BEGIN
  -- Get product IDs
  SELECT id INTO netflix_id FROM products WHERE name = 'Netflix Premium' LIMIT 1;
  SELECT id INTO disney_id FROM products WHERE name = 'Disney+ Premium' LIMIT 1;
  SELECT id INTO xbox_id FROM products WHERE name = 'Xbox Game Pass Ultimate' LIMIT 1;
  SELECT id INTO chatgpt_id FROM products WHERE name = 'ChatGPT Plus' LIMIT 1;
  SELECT id INTO spotify_id FROM products WHERE name = 'Spotify Premium' LIMIT 1;

  -- Seller 1 Listings
  INSERT INTO listings (id, product_id, seller_id, price, currency, quantity, region, delivery_type)
  VALUES
  (gen_random_uuid(), netflix_id, seller1_id, 8.99, 'USD', 0, 'global', 'instant'),
  (gen_random_uuid(), disney_id, seller1_id, 5.99, 'USD', 0, 'global', 'instant'),
  (gen_random_uuid(), xbox_id, seller1_id, 12.49, 'USD', 0, 'global', 'instant'),
  (gen_random_uuid(), chatgpt_id, seller1_id, 15.99, 'USD', 0, 'global', 'instant'),
  (gen_random_uuid(), spotify_id, seller1_id, 4.99, 'USD', 0, 'global', 'instant');

  -- Seller 2 Listings (different prices for competition)
  INSERT INTO listings (id, product_id, seller_id, price, currency, quantity, region, delivery_type)
  VALUES
  (gen_random_uuid(), netflix_id, seller2_id, 9.49, 'USD', 0, 'global', 'instant'),
  (gen_random_uuid(), disney_id, seller2_id, 6.49, 'USD', 0, 'global', 'instant'),
  (gen_random_uuid(), xbox_id, seller2_id, 11.99, 'USD', 0, 'global', 'instant'),
  (gen_random_uuid(), chatgpt_id, seller2_id, 14.99, 'USD', 0, 'global', 'instant'),
  (gen_random_uuid(), spotify_id, seller2_id, 5.49, 'USD', 0, 'global', 'instant');

  -- Cambodia-specific listings (KHR)
  INSERT INTO listings (id, product_id, seller_id, price, currency, quantity, region, delivery_type)
  VALUES
  (gen_random_uuid(), netflix_id, seller1_id, 36000, 'KHR', 0, 'cambodia', 'instant'),
  (gen_random_uuid(), spotify_id, seller1_id, 20000, 'KHR', 0, 'cambodia', 'instant');

END $$;

-- ============================================
-- SAMPLE SUBSCRIPTION KEYS
-- Note: These are FAKE test keys - never use real keys
-- Keys will be encrypted via Edge Function in production
-- ============================================
DO $$
DECLARE
  listing_rec RECORD;
  i INTEGER;
BEGIN
  -- Add 3 sample keys to each listing
  FOR listing_rec IN SELECT id FROM listings LOOP
    FOR i IN 1..3 LOOP
      INSERT INTO subscription_keys (listing_id, encrypted_value, status)
      VALUES (
        listing_rec.id,
        'TEST-KEY-' || listing_rec.id || '-' || i || '-XXXX-XXXX-XXXX',
        'available'
      );
    END LOOP;
  END LOOP;
END $$;

-- ============================================
-- SELLER KYC (Approved for test sellers)
-- ============================================
DO $$
DECLARE
  seller1_id UUID := '00000000-0000-0000-0000-000000000002';
  seller2_id UUID := '00000000-0000-0000-0000-000000000003';
  admin_id UUID := '00000000-0000-0000-0000-000000000001';
BEGIN
  INSERT INTO seller_kyc (user_id, business_name, business_type, country, phone, status, reviewed_by, reviewed_at)
  VALUES
  (seller1_id, 'Key Master Shop', 'individual', 'US', '+1-555-0101', 'approved', admin_id, NOW()),
  (seller2_id, 'Digital Keys Pro', 'company', 'KH', '+855-12-345678', 'approved', admin_id, NOW());
END $$;

-- ============================================
-- VERIFICATION QUERIES
-- ============================================
-- Run these to verify seed data:

-- SELECT COUNT(*) as product_count FROM products;
-- SELECT COUNT(*) as listing_count FROM listings;
-- SELECT COUNT(*) as key_count FROM subscription_keys;
-- SELECT p.name, l.price, l.quantity, l.region FROM listings l JOIN products p ON l.product_id = p.id;
