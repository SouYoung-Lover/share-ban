-- ====================================================================
-- SHARE-BAN: SIMPLE USER SETUP
-- ====================================================================
-- This script simplifies user creation after running ALL_MIGRATIONS.sql
-- ====================================================================

-- STEP 1: Check if products were created successfully
SELECT COUNT(*) as product_count FROM products;
-- Expected: 20 products

-- STEP 2: Use Supabase UI to create users
-- Go to Authentication > Users > Add User (Email)
-- Create these 3 users:
--   Email: admin@shareban.dev    | Password: Admin123!
--   Email: seller1@shareban.dev  | Password: Seller123!
--   Email: buyer1@shareban.dev   | Password: Buyer123!

-- STEP 3: After UI user creation, run this to see their IDs
SELECT 
  id,
  email,
  created_at,
  (SELECT role FROM profiles WHERE profiles.id = auth.users.id) as current_role
FROM auth.users 
ORDER BY created_at DESC 
LIMIT 10;

-- STEP 4: Copy the 3 UUIDs from above, then update roles below and run:

-- Replace these UUIDs with your actual user IDs from STEP 3
DO $$
DECLARE
  v_admin_id UUID := '7c5c8f06-3241-4d6d-942a-2a8e8bfd4a70';
  v_seller_id UUID := '2bfb0f04-a18b-4014-9acb-e97a33425546';
  v_buyer_id UUID := 'a6b9b918-9a73-4bb4-95ad-a388ec95f1c0';
BEGIN
  -- First, ensure profiles exist (in case trigger failed)
  INSERT INTO profiles (id, email, full_name, role)
  SELECT 
    au.id,
    au.email,
    '',
    'buyer'
  FROM auth.users au
  WHERE au.id IN (v_admin_id, v_seller_id, v_buyer_id)
  ON CONFLICT (id) DO NOTHING;
  
  -- Now update admin
  UPDATE profiles 
  SET role = 'admin', full_name = 'Admin User' 
  WHERE id = v_admin_id;
  
  -- Update seller
  UPDATE profiles 
  SET role = 'seller', full_name = 'Key Master Shop' 
  WHERE id = v_seller_id;
  
  -- Update buyer (already buyer by default, but set name)
  UPDATE profiles 
  SET full_name = 'Test Buyer' 
  WHERE id = v_buyer_id;
  
  RAISE NOTICE 'Profiles created and roles updated successfully!';
END $$;

-- STEP 5: Verify roles were set correctly
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.role,
  p.created_at
FROM profiles p
ORDER BY 
  CASE p.role
    WHEN 'admin' THEN 1
    WHEN 'seller' THEN 2
    WHEN 'buyer' THEN 3
  END;

-- STEP 6: Create sample listings and keys (run AFTER roles are set)
-- This creates listings for the seller account
DO $$
DECLARE
  v_seller_id UUID := '2bfb0f04-a18b-4014-9acb-e97a33425546';
  v_netflix_id UUID;
  v_spotify_id UUID;
  v_chatgpt_id UUID;
  v_listing1_id UUID;
  v_listing2_id UUID;
  v_listing3_id UUID;
BEGIN
  -- Get product IDs
  SELECT id INTO v_netflix_id FROM products WHERE name = 'Netflix Premium' LIMIT 1;
  SELECT id INTO v_spotify_id FROM products WHERE name = 'Spotify Premium' LIMIT 1;
  SELECT id INTO v_chatgpt_id FROM products WHERE name = 'ChatGPT Plus' LIMIT 1;
  
  -- Create listings
  INSERT INTO listings (id, product_id, seller_id, price, currency, quantity, region)
  VALUES 
    (gen_random_uuid(), v_netflix_id, v_seller_id, 8.99, 'USD', 0, 'global')
    RETURNING id INTO v_listing1_id;
    
  INSERT INTO listings (id, product_id, seller_id, price, currency, quantity, region)
  VALUES
    (gen_random_uuid(), v_spotify_id, v_seller_id, 4.99, 'USD', 0, 'global')
    RETURNING id INTO v_listing2_id;
    
  INSERT INTO listings (id, product_id, seller_id, price, currency, quantity, region)
  VALUES
    (gen_random_uuid(), v_chatgpt_id, v_seller_id, 15.99, 'USD', 0, 'global')
    RETURNING id INTO v_listing3_id;
  
  -- Add sample keys (3 per listing)
  -- Netflix keys
  INSERT INTO subscription_keys (listing_id, encrypted_value, status)
  VALUES 
    (v_listing1_id, 'DEMO-NETFLIX-KEY-001', 'available'),
    (v_listing1_id, 'DEMO-NETFLIX-KEY-002', 'available'),
    (v_listing1_id, 'DEMO-NETFLIX-KEY-003', 'available');
  
  -- Spotify keys
  INSERT INTO subscription_keys (listing_id, encrypted_value, status)
  VALUES 
    (v_listing2_id, 'DEMO-SPOTIFY-KEY-001', 'available'),
    (v_listing2_id, 'DEMO-SPOTIFY-KEY-002', 'available'),
    (v_listing2_id, 'DEMO-SPOTIFY-KEY-003', 'available');
  
  -- ChatGPT keys
  INSERT INTO subscription_keys (listing_id, encrypted_value, status)
  VALUES 
    (v_listing3_id, 'DEMO-CHATGPT-KEY-001', 'available'),
    (v_listing3_id, 'DEMO-CHATGPT-KEY-002', 'available'),
    (v_listing3_id, 'DEMO-CHATGPT-KEY-003', 'available');
  
  RAISE NOTICE '✅ Created 3 listings with 9 keys total!';
END $$;

-- STEP 7: Verify everything is set up
SELECT 
  'Products' as table_name, 
  COUNT(*)::text as count 
FROM products
UNION ALL
SELECT 
  'Listings', 
  COUNT(*)::text 
FROM listings
UNION ALL
SELECT 
  'Keys', 
  COUNT(*)::text 
FROM subscription_keys
UNION ALL
SELECT 
  'Users', 
  COUNT(*)::text 
FROM profiles;

-- STEP 8: View sample listings
SELECT 
  l.id,
  p.name as product,
  l.price,
  l.currency,
  l.quantity,
  prof.full_name as seller,
  prof.role
FROM listings l
JOIN products p ON l.product_id = p.id
JOIN profiles prof ON l.seller_id = prof.id;

-- ====================================================================
-- DONE! You can now test the app
-- ====================================================================
-- Test login credentials:
--   Admin:  admin@shareban.dev / Admin123!
--   Seller: seller1@shareban.dev / Seller123!
--   Buyer:  buyer1@shareban.dev / Buyer123!
-- ====================================================================
