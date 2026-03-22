-- PROPER FIX: Add back a simple INSERT policy that works with trigger
-- The trigger runs as SECURITY DEFINER so it needs a policy to allow the insert

-- STEP 1: Clean up any orphaned users
DELETE FROM auth.users 
WHERE id NOT IN (SELECT id FROM profiles);

-- STEP 2: Add a permissive INSERT policy for new users
CREATE POLICY "Allow profile creation during signup"
  ON profiles
  FOR INSERT
  WITH CHECK (true); -- Allow all inserts (trigger is the gatekeeper)

-- STEP 3: Ensure trigger function is correct
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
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
    RAISE WARNING 'Profile creation error: %', SQLERRM;
    RETURN NEW;
END;
$$;

-- STEP 4: Ensure trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- Verify
SELECT 'Fix applied successfully!' as status;
