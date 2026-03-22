// Share-Ban: Encrypt Key Edge Function
// AES-256-GCM encryption for subscription keys

import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import { encode as base64Encode, decode as base64Decode } from "https://deno.land/std@0.177.0/encoding/base64.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Get encryption key from Supabase Secrets
const ENCRYPTION_KEY = Deno.env.get('SHAREBAN_ENCRYPTION_KEY');

interface EncryptRequest {
  plaintext: string;
}

interface EncryptResponse {
  encrypted: string;
  iv: string;
}

async function encryptKey(plaintext: string): Promise<EncryptResponse> {
  // Validate encryption key exists
  if (!ENCRYPTION_KEY) {
    throw new Error('Encryption key not configured');
  }

  // Decode the base64 encryption key
  const keyData = base64Decode(ENCRYPTION_KEY);
  
  // Import the key for AES-GCM
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyData,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt']
  );

  // Generate random IV (12 bytes for GCM)
  const iv = crypto.getRandomValues(new Uint8Array(12));

  // Encode plaintext to bytes
  const encoder = new TextEncoder();
  const plaintextBytes = encoder.encode(plaintext);

  // Encrypt
  const encryptedBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    cryptoKey,
    plaintextBytes
  );

  // Return base64-encoded encrypted data and IV
  return {
    encrypted: base64Encode(new Uint8Array(encryptedBuffer)),
    iv: base64Encode(iv),
  };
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

    // Parse request body
    const body: EncryptRequest = await req.json();

    if (!body.plaintext || typeof body.plaintext !== 'string') {
      throw new Error('Missing or invalid plaintext');
    }

    if (body.plaintext.length > 1000) {
      throw new Error('Plaintext too long (max 1000 chars)');
    }

    // Encrypt the key
    const result = await encryptKey(body.plaintext);

    // Combine encrypted data and IV with a separator for storage
    const combined = `${result.iv}:${result.encrypted}`;

    return new Response(
      JSON.stringify({ encrypted_value: combined }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Encryption error:', error.message);
    
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});

/* 
SETUP INSTRUCTIONS:
==================
1. Generate a 256-bit key (32 bytes) and base64 encode it:
   
   In terminal:
   openssl rand -base64 32
   
   Or in Node.js:
   require('crypto').randomBytes(32).toString('base64')

2. Add the key to Supabase Secrets:
   - Go to Supabase Dashboard > Settings > Secrets
   - Add: SHAREBAN_ENCRYPTION_KEY = <your-base64-key>

3. Deploy the function:
   supabase functions deploy encrypt-key

4. Test the function:
   curl -X POST \
     -H "Authorization: Bearer <your-anon-key>" \
     -H "Content-Type: application/json" \
     -d '{"plaintext": "NETFLIX-XXXX-YYYY-ZZZZ"}' \
     https://<project-ref>.supabase.co/functions/v1/encrypt-key

USAGE IN APP:
============
const { data, error } = await supabase.functions.invoke('encrypt-key', {
  body: { plaintext: 'NETFLIX-XXXX-YYYY-ZZZZ' }
});

// Store data.encrypted_value in subscription_keys table
*/
