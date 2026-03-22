-- Restore Test Accounts (Admin, Seller, Buyer)
-- After running this, create corresponding auth users in Supabase Dashboard

-- Note: You'll need to create the actual auth users manually in Supabase Dashboard
-- Then update the UUIDs below to match the real user IDs

-- OPTION 1: If you want to create new test users
-- 1. Go to Supabase Dashboard → Authentication → Users
-- 2. Click "Add User" (via email)
-- 3. Create these accounts:
--    - admin@shareban.test (password: Admin123!)
--    - seller@shareban.test (password: Seller123!)
--    - buyer@shareban.test (password: Buyer123!)
-- 4. Copy their UUIDs and replace below

-- After creating auth users, insert profiles manually:
-- (Replace UUIDs with actual user IDs from auth.users)

-- Example - Update these UUIDs after creating auth users:
INSERT INTO profiles (id, email, full_name, role)
VALUES 
  ('REPLACE-WITH-ADMIN-UUID', 'admin@shareban.test', 'Admin User', 'admin'),
  ('REPLACE-WITH-SELLER-UUID', 'seller@shareban.test', 'Test Seller', 'seller'),
  ('REPLACE-WITH-BUYER-UUID', 'buyer@shareban.test', 'Test Buyer', 'buyer')
ON CONFLICT (id) DO UPDATE SET
  email = EXCLUDED.email,
  full_name = EXCLUDED.full_name,
  role = EXCLUDED.role;

-- Verify
SELECT id, email, full_name, role 
FROM profiles 
WHERE email LIKE '%shareban.test'
ORDER BY role;
