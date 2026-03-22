-- COMPLETE CLEANUP: Delete ALL users and start fresh
-- This will remove all existing accounts and fix the trigger permanently

-- STEP 1: DELETE EVERYTHING (fresh start)
-- WARNING: This deletes all users! Only use in development
TRUNCATE profiles CASCADE;
DELETE FROM auth.users;

-- STEP 2: Create the correct trigger function
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Try to insert, ignore if already exists
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'buyer'
  )
  ON CONFLICT (id) DO NOTHING;
  
  RETURN NEW;
EXCEPTION
  WHEN others THEN
    -- Log but don't fail
    RAISE WARNING 'Profile creation failed: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- STEP 3: Recreate trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- STEP 4: Ensure INSERT policy exists
DROP POLICY IF EXISTS "Allow profile creation during signup" ON profiles;
CREATE POLICY "Allow profile creation during signup"
  ON profiles
  FOR INSERT
  WITH CHECK (true);

-- STEP 5: Verify
SELECT 
  'Cleanup complete! Try signing up now.' as status,
  COUNT(*) as remaining_users
FROM auth.users;
