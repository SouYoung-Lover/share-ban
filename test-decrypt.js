// Test decrypt-key Edge Function
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://adqquntsbdhhccyaksjp.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFkcXF1bnRzYmRoaGNjeWFrc2pwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxNTYxNjUsImV4cCI6MjA4NTczMjE2NX0.11pWW3pOvOr036XwqNIfM5KXjfIRopd6zOtRbahiREU';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testDecryption() {
  console.log('🔐 Testing Key Decryption');
  console.log('====================================\n');

  // Sign in as the test buyer
  const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
    email: 'buyer@shareban.test',
    password: 'Buyer123!',
  });

  if (authError) {
    console.error('❌ Auth error:', authError.message);
    return;
  }

  console.log('✅ Signed in as:', authData.user.email);
  console.log('User ID:', authData.user.id);
  console.log('');

  // Get a paid order for this user
  const { data: orders, error: ordersError } = await supabase
    .from('orders')
    .select('id, status, key_id, amount, listing_id')
    .eq('buyer_id', authData.user.id)
    .eq('status', 'paid')
    .limit(1);

  if (ordersError || !orders || orders.length === 0) {
    console.error('❌ No paid orders found');
    console.error('Error:', ordersError);
    return;
  }

  const order = orders[0];
  console.log('📦 Testing with order:');
  console.log('   Order ID:', order.id);
  console.log('   Status:', order.status);
  console.log('   Key ID:', order.key_id);
  console.log('   Amount:', order.amount);
  console.log('');

  // Try to decrypt the key
  console.log('🔓 Calling decrypt-key Edge Function...');
  const { data, error } = await supabase.functions.invoke('decrypt-key', {
    body: { order_id: order.id },
  });

  if (error) {
    console.error('❌ Decryption failed:', error);
    return;
  }

  if (data.error) {
    console.error('❌ Function returned error:', data.error);
    return;
  }

  console.log('✅ Decryption successful!');
  console.log('');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('🔑 Decrypted Key:', data.key);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');
  console.log('🎉 Buyer flow is fully functional!');
}

testDecryption().catch(console.error);
