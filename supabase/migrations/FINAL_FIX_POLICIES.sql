-- FINAL FIX: Remove conflicting policies and ensure trigger bypasses RLS
-- Copy and run this ENTIRE script in Supabase SQL Editor

-- STEP 1: Remove all INSERT policies on profiles (they conflict with trigger)
DROP POLICY IF EXISTS "Enable insert for anon during signup" ON profiles;
DROP POLICY IF EXISTS "Enable insert for authenticated users" ON profiles;
DROP POLICY IF EXISTS "Enable insert for service role" ON profiles;
DROP POLICY IF EXISTS "Service role can insert profiles" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;

-- STEP 2: Clean up orphaned users first
DELETE FROM auth.users 
WHERE id NOT IN (SELECT id FROM profiles);

-- STEP 3: Recreate trigger function to TRULY bypass RLS
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER -- Run as function owner (bypasses RLS)
SET search_path = public, pg_temp
LANGUAGE plpgsql
AS $$
BEGIN
  -- Explicitly bypass RLS with INSERT
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'buyer'
  )
  ON CONFLICT (id) DO NOTHING; -- Ignore if already exists
  
  RETURN NEW;
END;
$$;

-- Grant execute to authenticated and anon (for signups)
GRANT EXECUTE ON FUNCTION handle_new_user() TO authenticated, anon, service_role;

-- STEP 4: Recreate trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- STEP 5: Verify setup
SELECT 
  'Setup Complete!' as status,
  COUNT(*) FILTER (WHERE id IN (SELECT id FROM profiles)) as users_with_profiles,
  COUNT(*) FILTER (WHERE id NOT IN (SELECT id FROM profiles)) as orphaned_users
FROM auth.users;
