// Quick test script to verify Supabase connection
// Run this with: node test-supabase.js

import { createClient } from '@supabase/supabase-js';

// Replace with your actual credentials
const SUPABASE_URL = 'https://your-project.supabase.co';
const SUPABASE_ANON_KEY = 'your-anon-key';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

async function testConnection() {
  console.log('Testing Supabase connection...\n');
  
  try {
    // Test 1: Check if we can connect
    const { data, error } = await supabase.auth.getSession();
    
    if (error) {
      console.error('❌ Connection failed:', error.message);
      return;
    }
    
    console.log('✅ Successfully connected to Supabase!');
    console.log('📊 Project URL:', SUPABASE_URL);
    console.log('🔑 API Key configured:', SUPABASE_ANON_KEY.substring(0, 20) + '...');
    
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

testConnection();
