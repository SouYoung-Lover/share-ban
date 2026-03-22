-- Withdrawals table for seller payouts
CREATE TABLE IF NOT EXISTS withdrawals (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  seller_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL CHECK (amount > 0),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  bank_last4 TEXT DEFAULT '0000',
  account_holder TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Index for seller lookups
CREATE INDEX IF NOT EXISTS idx_withdrawals_seller_id ON withdrawals(seller_id);

-- RLS
ALTER TABLE withdrawals ENABLE ROW LEVEL SECURITY;

-- Sellers can read their own withdrawals
CREATE POLICY "Sellers can read own withdrawals"
  ON withdrawals FOR SELECT
  USING (auth.uid() = seller_id);

-- Sellers can insert their own withdrawals
CREATE POLICY "Sellers can insert own withdrawals"
  ON withdrawals FOR INSERT
  WITH CHECK (auth.uid() = seller_id);

-- Admins can read all withdrawals
CREATE POLICY "Admins can read all withdrawals"
  ON withdrawals FOR SELECT
  USING (is_admin());

-- Admins can update withdrawal status
CREATE POLICY "Admins can update withdrawals"
  ON withdrawals FOR UPDATE
  USING (is_admin());
