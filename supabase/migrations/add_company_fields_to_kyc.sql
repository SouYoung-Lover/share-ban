-- Add company-specific fields to seller_kyc table
ALTER TABLE seller_kyc
  ADD COLUMN IF NOT EXISTS company_reg_number TEXT,
  ADD COLUMN IF NOT EXISTS company_address TEXT;
