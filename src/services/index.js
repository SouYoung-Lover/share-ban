/**
 * Share-Ban Services Index
 * Re-export all API services for clean imports
 */

// API service functions
export * from './api';
export { default as api } from './api';

// Re-export commonly used Supabase utilities
export { 
  supabase, 
  appConfig,
  handleError,
  isAuthError,
  getCurrentUser,
  getUserRole,
  isAdmin,
  isSeller,
  subscribeToOrder,
  subscribeToSellerOrders,
  uploadFile,
  deleteFile,
} from '../config/supabase';
