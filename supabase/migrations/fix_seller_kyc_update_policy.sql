-- Week 3 Bug Fix: Add UPDATE policy for seller_kyc table
-- This allows sellers to resubmit KYC after rejection

-- Policy: Users can update their own KYC records
CREATE POLICY "Users can update own KYC"
ON seller_kyc
FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Verify the policy was created
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies 
WHERE tablename = 'seller_kyc'
ORDER BY policyname;
