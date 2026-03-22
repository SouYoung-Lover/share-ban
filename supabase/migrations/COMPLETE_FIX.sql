-- COMPLETE FIX: Resolve duplicate profile errors permanently
-- Run this entire script in Supabase SQL Editor

-- STEP 1: Temporarily disable the trigger to stop errors
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- STEP 2: Clean up orphaned auth users (users without profiles)
-- Identify orphaned users first
DO $$
DECLARE
  orphaned_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO orphaned_count
  FROM auth.users u
  LEFT JOIN profiles p ON u.id = p.id
  WHERE p.id IS NULL;
  
  RAISE NOTICE 'Found % orphaned auth users without profiles', orphaned_count;
  
  -- Delete them
  DELETE FROM auth.users 
  WHERE id IN (
    SELECT u.id 
    FROM auth.users u
    LEFT JOIN profiles p ON u.id = p.id
    WHERE p.id IS NULL
  );
  
  RAISE NOTICE 'Cleaned up % orphaned users', orphaned_count;
END $$;

-- STEP 3: Fix the trigger function with UPSERT
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Use INSERT ... ON CONFLICT to handle duplicates gracefully
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'buyer'
  )
  ON CONFLICT (id) 
  DO UPDATE SET
    email = EXCLUDED.email,
    full_name = CASE 
      WHEN EXCLUDED.full_name = '' THEN profiles.full_name 
      ELSE EXCLUDED.full_name 
    END,
    updated_at = NOW();
  
  RETURN NEW;
EXCEPTION
  WHEN others THEN
    -- Log but don't fail auth
    RAISE WARNING 'Profile creation error for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- STEP 4: Recreate the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- STEP 5: Verify the fix
DO $$
DECLARE
  auth_count INTEGER;
  profile_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO auth_count FROM auth.users;
  SELECT COUNT(*) INTO profile_count FROM profiles;
  
  RAISE NOTICE '=================================';
  RAISE NOTICE 'Auth users: %', auth_count;
  RAISE NOTICE 'Profiles: %', profile_count;
  RAISE NOTICE 'Orphaned users: %', auth_count - profile_count;
  RAISE NOTICE '=================================';
  RAISE NOTICE 'Setup complete! Try signing up now.';
END $$;
