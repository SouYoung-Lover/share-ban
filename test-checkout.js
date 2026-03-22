/**
 * Test Script for Week 4: Order Creation APIs
 * Run this script to verify checkout functions work correctly
 * 
 * Usage:
 *   1. Start the app with `npm start`
 *   2. Sign in with a test buyer account
 *   3. Add items to cart
 *   4. Run tests from the app's developer menu OR
 *   5. Use this file as reference for manual testing
 * 
 * Test Checklist:
 * 
 * ✅ TEST 1: Reserve Key
 *    - Call reserveKey(listingId) with a listing that has available keys
 *    - Expected: Returns reserved key object with status 'reserved'
 *    - Verify: Key's reserved_at timestamp is set
 * 
 * ✅ TEST 2: Reserve Key - No Available Keys
 *    - Call reserveKey(listingId) with a listing with no available keys
 *    - Expected: Returns error "No available keys for this listing"
 * 
 * ✅ TEST 3: Create Single Order
 *    - Call createOrder(cartItem, reservedKey, 'stripe')
 *    - Expected: Returns order object with status 'pending'
 *    - Verify: Order has buyer_id, seller_id, listing_id, key_id, amount
 * 
 * ✅ TEST 4: Create Orders From Cart
 *    - Add 2-3 items to cart with varying quantities
 *    - Call createOrdersFromCart('stripe')
 *    - Expected: Returns all orders and totalAmount
 *    - Verify: Number of orders = sum of all quantities
 *    - Verify: All keys reserved
 * 
 * ✅ TEST 5: Confirm Orders Payment
 *    - Call confirmOrdersPayment(orderIds) with pending orders
 *    - Expected: Orders status updated to 'paid'
 *    - Verify: Keys status updated to 'sold'
 * 
 * ✅ TEST 6: Full Checkout Flow
 *    - Add items to cart
 *    - Call checkout('stripe')
 *    - Expected: Orders created, confirmed, cart cleared
 *    - Verify: Listing quantities decremented
 * 
 * ✅ TEST 7: Checkout - Insufficient Keys
 *    - Add item with quantity > available keys
 *    - Call checkout('stripe')
 *    - Expected: Error returned
 *    - Verify: No partial orders created
 *    - Verify: No keys left reserved
 * 
 * ✅ TEST 8: Rollback on Failure
 *    - Simulate failure mid-checkout
 *    - Expected: All reserved keys released back to 'available'
 *    - Verify: No orphaned orders in database
 */

// SQL Queries for Manual Verification (run in Supabase SQL Editor):

/*
-- Check available keys for a listing
SELECT id, listing_id, status, reserved_at, sold_at, order_id
FROM subscription_keys
WHERE listing_id = 'YOUR_LISTING_ID'
ORDER BY status;

-- Check orders created
SELECT id, buyer_id, seller_id, listing_id, key_id, amount, status, created_at
FROM orders
WHERE buyer_id = 'YOUR_USER_ID'
ORDER BY created_at DESC;

-- Check cart items
SELECT ci.*, l.price, l.quantity, p.name
FROM cart_items ci
JOIN listings l ON ci.listing_id = l.id
JOIN products p ON l.product_id = p.id
WHERE ci.user_id = 'YOUR_USER_ID';

-- Check listing quantities after checkout
SELECT id, product_id, price, quantity
FROM listings
WHERE id IN ('LISTING_ID_1', 'LISTING_ID_2');

-- Reset test data (CAUTION: Only in development!)
-- Delete test orders
DELETE FROM orders WHERE buyer_id = 'YOUR_TEST_USER_ID';

-- Reset keys to available
UPDATE subscription_keys
SET status = 'available', reserved_at = NULL, sold_at = NULL, order_id = NULL
WHERE listing_id = 'YOUR_LISTING_ID';

-- Reset listing quantity
UPDATE listings SET quantity = 10 WHERE id = 'YOUR_LISTING_ID';
*/

// Example Test Code (can be run in React Native debugger or console):

/*
import { 
  checkout, 
  reserveKey, 
  createOrdersFromCart,
  confirmOrdersPayment,
  getCart,
  clearCart 
} from './src/services/api';

// Test 1: Reserve a key
async function testReserveKey() {
  const listingId = 'your-listing-id';
  const result = await reserveKey(listingId);
  console.log('Reserve Key Result:', result);
}

// Test 6: Full checkout
async function testCheckout() {
  console.log('Starting checkout test...');
  
  // First check cart has items
  const { data: cart } = await getCart();
  console.log('Cart items:', cart?.length || 0);
  
  if (!cart || cart.length === 0) {
    console.log('Cart is empty. Add items first.');
    return;
  }
  
  // Perform checkout
  const result = await checkout('stripe');
  
  if (result.error) {
    console.error('Checkout failed:', result.error.message);
  } else {
    console.log('Checkout successful!');
    console.log('Orders created:', result.data.orderCount);
    console.log('Total amount:', result.data.totalAmount);
    console.log('Order IDs:', result.data.orders.map(o => o.id));
  }
}
*/

console.log('Week 4 Checkout Test Reference');
console.log('See comments in this file for test procedures');
console.log('Run SQL queries in Supabase SQL Editor to verify data');
