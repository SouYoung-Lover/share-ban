-- Fix: Add INSERT policy for profiles table
-- This allows the auth trigger to insert profiles for new users

-- Service role can insert profiles (for trigger)
CREATE POLICY "Service role can insert profiles"
  ON profiles FOR INSERT
  WITH CHECK (true);

-- Note: This policy allows authenticated users to insert their own profile
-- in case the trigger fails or doesn't run
CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  WITH CHECK (auth.uid() = id);
