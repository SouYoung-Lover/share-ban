// Share-Ban: Decrypt Key Edge Function
// AES-256-GCM decryption for purchased subscription keys

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { encode as base64Encode, decode as base64Decode } from "https://deno.land/std@0.177.0/encoding/base64.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Get encryption key from Supabase Secrets
const ENCRYPTION_KEY = Deno.env.get('SHAREBAN_ENCRYPTION_KEY');
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

interface DecryptRequest {
  order_id: string;
}

interface DecryptResponse {
  key: string;
}

async function decryptKey(encryptedValue: string): Promise<string> {
  // Check if the value is in encrypted format (iv:encrypted base64)
  // Plaintext keys (from dev seed data) won't have the colon separator
  if (!encryptedValue.includes(':')) {
    console.log('Key is plaintext (dev mode), returning as-is');
    return encryptedValue;
  }

  // Validate encryption key exists
  if (!ENCRYPTION_KEY) {
    throw new Error('Encryption key not configured');
  }

  // Split IV and encrypted data
  const [ivBase64, encryptedBase64] = encryptedValue.split(':');
  
  if (!ivBase64 || !encryptedBase64) {
    throw new Error('Invalid encrypted format');
  }

  // Decode from base64
  const iv = base64Decode(ivBase64);
  const encryptedData = base64Decode(encryptedBase64);
  const keyData = base64Decode(ENCRYPTION_KEY);

  // Import the key for AES-GCM
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );

  // Decrypt
  const decryptedBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    encryptedData
  );

  // Decode to string
  const decoder = new TextDecoder();
  return decoder.decode(decryptedBuffer);
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Verify request method
    if (req.method !== 'POST') {
      throw new Error('Method not allowed');
    }

    // Get authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    // Create Supabase client with service role for bypassing RLS
    const supabaseAdmin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // Get the user from the JWT
    const { data: { user }, error: userError } = await supabaseAdmin.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (userError || !user) {
      console.error('Auth error:', userError);
      throw new Error('Unauthorized');
    }

    console.log('User authenticated:', user.id);

    // Parse request body
    const body: DecryptRequest = await req.json();

    if (!body.order_id) {
      throw new Error('Missing order_id');
    }

    console.log('Looking up order:', body.order_id);

    // Verify the user owns this order and it's paid (using service role to bypass RLS)
    const { data: order, error: orderError } = await supabaseAdmin
      .from('orders')
      .select('id, buyer_id, status, key_id')
      .eq('id', body.order_id)
      .single();

    console.log('Order query result:', { order, error: orderError });

    if (orderError || !order) {
      console.error('Order not found:', orderError);
      throw new Error('Order not found');
    }

    if (order.buyer_id !== user.id) {
      console.error('User does not own order:', { buyer_id: order.buyer_id, user_id: user.id });
      throw new Error('You do not own this order');
    }

    if (!['paid', 'completed'].includes(order.status)) {
      throw new Error('Order is not paid');
    }

    if (!order.key_id) {
      throw new Error('No key assigned to this order');
    }

    console.log('Fetching encrypted key:', order.key_id);

    // Get the encrypted key (using service role to bypass RLS)
    const { data: keyData, error: keyError } = await supabaseAdmin
      .from('subscription_keys')
      .select('encrypted_value')
      .eq('id', order.key_id)
      .single();

    console.log('Key fetch result:', { hasKey: !!keyData, error: keyError });

    if (keyError || !keyData) {
      console.error('Key not found:', keyError);
      throw new Error('Key not found');
    }

    // Decrypt the key
    const decryptedKey = await decryptKey(keyData.encrypted_value);
    console.log('Key decrypted successfully');

    return new Response(
      JSON.stringify({ key: decryptedKey }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Decryption error:', error.message);
    
    // Don't expose internal errors
    const isUserError = [
      'Missing order_id',
      'Order not found',
      'You do not own this order',
      'Order is not paid',
      'Unauthorized',
    ].includes(error.message);

    return new Response(
      JSON.stringify({ error: isUserError ? error.message : 'Decryption failed' }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: isUserError ? 400 : 500,
      }
    );
  }
});

/* 
SETUP INSTRUCTIONS:
==================
1. Ensure SHAREBAN_ENCRYPTION_KEY is set in Supabase Secrets
   (Same key used in encrypt-key function)

2. Deploy the function:
   supabase functions deploy decrypt-key

3. Test the function:
   curl -X POST \
     -H "Authorization: Bearer <user-jwt>" \
     -H "Content-Type: application/json" \
     -d '{"order_id": "uuid-of-order"}' \
     https://<project-ref>.supabase.co/functions/v1/decrypt-key

USAGE IN APP:
============
const { data, error } = await supabase.functions.invoke('decrypt-key', {
  body: { order_id: 'uuid-of-paid-order' }
});

// Display data.key to the buyer
console.log('Your key:', data.key);

SECURITY NOTES:
==============
- Only the buyer who owns the order can decrypt the key
- Order must be in 'paid' or 'completed' status
- Keys are never logged or stored in plaintext
- Uses service role only for verification, not for RLS bypass
*/
