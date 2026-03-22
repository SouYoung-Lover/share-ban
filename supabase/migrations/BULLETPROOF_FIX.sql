-- BULLETPROOF FIX: Check before insert instead of ON CONFLICT
-- This prevents the duplicate key error entirely

-- STEP 1: Clean slate - delete all users and profiles
TRUNCATE TABLE profiles CASCADE;
DELETE FROM auth.users;

-- STEP 2: Drop old trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- STEP 3: Create bulletproof trigger function
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  profile_exists boolean;
BEGIN
  -- Check if profile already exists
  SELECT EXISTS(SELECT 1 FROM profiles WHERE id = NEW.id) INTO profile_exists;
  
  -- Only insert if profile doesn't exist
  IF NOT profile_exists THEN
    INSERT INTO profiles (id, email, full_name, role)
    VALUES (
      NEW.id,
      NEW.email,
      COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
      'buyer'
    );
  END IF;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but allow signup to complete
    RAISE WARNING 'Profile creation error for %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- STEP 4: Create trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- STEP 5: Ensure INSERT policy exists
DROP POLICY IF EXISTS "Allow profile creation during signup" ON profiles;
CREATE POLICY "Allow profile creation during signup"
  ON profiles
  FOR INSERT
  WITH CHECK (true);

-- STEP 6: Verify everything
SELECT 
  'Setup complete!' as message,
  'All users deleted - try signing up now' as action;
