# RLS Debug Analysis

## Current Situation
- Frontend query: `subscription_keys` returns `[]` (empty array)
- Both test buttons fail with "No available keys for this listing" 
- Listing ID: `c4779c4f-21a2-4eca-8141-d29be16b6ed9`
- User claimed 3 keys exist in database

## Likely Cause: Row Level Security (RLS) Policies

The `subscription_keys` table likely has RLS policies that prevent:
- Buyers from seeing keys before purchase
- Non-owners from accessing keys
- Cross-user key access

## Possible RLS Configurations

### Option 1: Seller-Only Access
```sql
-- Only listing owners can see their keys
CREATE POLICY "Sellers can view their own keys" ON subscription_keys
FOR SELECT USING (
  listing_id IN (
    SELECT id FROM listings WHERE seller_id = auth.uid()
  )
);
```

### Option 2: No Buyer Access
```sql
-- Keys are hidden from buyers until after purchase
CREATE POLICY "Keys hidden from buyers" ON subscription_keys
FOR SELECT USING (false); -- Blocks all access
```

### Option 3: Purchase-Based Access
```sql
-- Only show keys to buyers after order confirmation
CREATE POLICY "Buyers see purchased keys" ON subscription_keys
FOR SELECT USING (
  id IN (
    SELECT subscription_key_id FROM orders 
    WHERE buyer_id = auth.uid() AND status = 'confirmed'
  )
);
```

## Solutions

1. **Check current RLS policies in Supabase dashboard**
2. **Modify policies to allow key reservation for authenticated buyers**
3. **Create service role function that bypasses RLS for reservation**

## Next Steps
1. Run enhanced purple test button to confirm user/seller relationship
2. Check Supabase dashboard for current RLS policies
3. Adjust policies or implementation based on findings