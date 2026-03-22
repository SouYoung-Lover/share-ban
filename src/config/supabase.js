/**
 * Share-Ban Supabase Configuration
 * Environment-aware client setup with error handling
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import 'react-native-url-polyfill/auto';

// ============================================
// ENVIRONMENT CONFIGURATION
// ============================================

// Determine environment (can be overridden)
const ENV = process.env.EXPO_PUBLIC_ENV || 'development';

// Environment-specific settings
const config = {
  development: {
    supabaseUrl: 'https://adqquntsbdhhccyaksjp.supabase.co',
    supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFkcXF1bnRzYmRoaGNjeWFrc2pwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxNTYxNjUsImV4cCI6MjA4NTczMjE2NX0.11pWW3pOvOr036XwqNIfM5KXjfIRopd6zOtRbahiREU',
    // Development flags
    enableLogging: true,
    mockPayments: true, // Use mocked Stripe/ABA in dev
  },
  staging: {
    // Use same project for now, can split later
    supabaseUrl: 'https://adqquntsbdhhccyaksjp.supabase.co',
    supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFkcXF1bnRzYmRoaGNjeWFrc2pwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAxNTYxNjUsImV4cCI6MjA4NTczMjE2NX0.11pWW3pOvOr036XwqNIfM5KXjfIRopd6zOtRbahiREU',
    enableLogging: true,
    mockPayments: true,
  },
  production: {
    // TODO: Replace with production Supabase project
    supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://adqquntsbdhhccyaksjp.supabase.co',
    supabaseAnonKey: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || '',
    enableLogging: false,
    mockPayments: false,
  },
};

// Get current environment config
const currentConfig = config[ENV] || config.development;

// Export config for use elsewhere
export const appConfig = {
  env: ENV,
  ...currentConfig,
};

// ============================================
// SUPABASE CLIENT
// ============================================

export const supabase = createClient(
  currentConfig.supabaseUrl,
  currentConfig.supabaseAnonKey,
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
    // Enable logging in development
    ...(currentConfig.enableLogging && {
      global: {
        headers: {
          'x-client-info': 'share-ban-app',
        },
      },
    }),
  }
);

// ============================================
// ERROR HANDLING UTILITIES
// ============================================

/**
 * Standard error handler for Supabase operations
 * @param {Error} error - Supabase error object
 * @returns {Error|null} - Formatted error or null
 */
export function handleError(error) {
  if (!error) return null;

  // Log in development — but suppress blank AbortErrors from cancelled
  // in-flight requests (rapid search, navigation away, etc.)
  if (currentConfig.enableLogging) {
    const hasInfo = error.message || error.code || error.name;
    if (hasInfo && error.name !== 'AbortError') {
      console.error('[Supabase Error]', error.message || error.name, { code: error.code, details: error.details, hint: error.hint });
    }
  }

  // Return formatted error
  return new Error(error.message || 'An unexpected error occurred');
}

/**
 * Check if error is an auth-related error
 * @param {Error} error - Error object
 * @returns {boolean}
 */
export function isAuthError(error) {
  if (!error) return false;
  const authCodes = ['PGRST301', 'PGRST401', 'invalid_grant', 'invalid_token'];
  return authCodes.some(code => 
    error.code === code || 
    error.message?.includes(code)
  );
}

// ============================================
// AUTH HELPERS
// ============================================

/**
 * Get current authenticated user
 * @returns {Promise<{user: Object, error: Error}>}
 */
export async function getCurrentUser() {
  const { data: { user }, error } = await supabase.auth.getUser();
  return { user, error: handleError(error) };
}

/**
 * Get current user's role from profiles table
 * @returns {Promise<{role: string, error: Error}>}
 */
export async function getUserRole() {
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { role: null, error: handleError(authError) };
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  return { role: data?.role || 'buyer', error: handleError(error) };
}

/**
 * Check if current user is admin
 * @returns {Promise<boolean>}
 */
export async function isAdmin() {
  const { role } = await getUserRole();
  return role === 'admin';
}

/**
 * Check if current user is seller
 * @returns {Promise<boolean>}
 */
export async function isSeller() {
  const { role } = await getUserRole();
  return role === 'seller' || role === 'admin';
}

// ============================================
// REALTIME SUBSCRIPTIONS
// ============================================

/**
 * Subscribe to order status changes
 * @param {string} orderId - Order UUID
 * @param {Function} callback - Callback for status changes
 * @returns {Object} - Subscription object (call .unsubscribe() to cleanup)
 */
export function subscribeToOrder(orderId, callback) {
  return supabase
    .channel(`order:${orderId}`)
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'orders',
        filter: `id=eq.${orderId}`,
      },
      (payload) => callback(payload.new)
    )
    .subscribe();
}

/**
 * Subscribe to new orders for seller
 * @param {string} sellerId - Seller UUID
 * @param {Function} callback - Callback for new orders
 * @returns {Object} - Subscription object
 */
export function subscribeToSellerOrders(sellerId, callback) {
  return supabase
    .channel(`seller-orders:${sellerId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'orders',
        filter: `seller_id=eq.${sellerId}`,
      },
      (payload) => callback(payload.new)
    )
    .subscribe();
}

// ============================================
// STORAGE HELPERS
// ============================================

/**
 * Upload file to Supabase Storage
 * @param {string} bucket - Storage bucket name
 * @param {string} path - File path in bucket
 * @param {File|Blob} file - File to upload
 * @returns {Promise<{url: string, error: Error}>}
 */
export async function uploadFile(bucket, path, file) {
  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (error) {
    return { url: null, error: handleError(error) };
  }

  // Get public URL
  const { data: { publicUrl } } = supabase.storage
    .from(bucket)
    .getPublicUrl(data.path);

  return { url: publicUrl, error: null };
}

/**
 * Delete file from Supabase Storage
 * @param {string} bucket - Storage bucket name
 * @param {string} path - File path in bucket
 * @returns {Promise<{error: Error}>}
 */
export async function deleteFile(bucket, path) {
  const { error } = await supabase.storage
    .from(bucket)
    .remove([path]);

  return { error: handleError(error) };
}

// Default export for convenience
export default supabase;
