/**
 * Share-Ban API Service Layer
 * Centralized Supabase query functions for the app
 */

import { supabase, handleError } from '../config/supabase';

// ============================================
// PRODUCTS API
// ============================================

/**
 * Fetch all active products
 * @param {string} category - Optional category filter (vod, gaming, ai, music)
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getProducts(category = null) {
  let query = supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .order('name');

  if (category) {
    query = query.eq('category', category);
  }

  const { data, error } = await query;
  return { data, error: handleError(error) };
}

/**
 * Fetch a single product by ID
 * @param {string} productId - Product UUID
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function getProductById(productId) {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', productId)
    .single();

  return { data, error: handleError(error) };
}

/**
 * Search products by name
 * @param {string} searchTerm - Search query
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function searchProducts(searchTerm) {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('is_active', true)
    .ilike('name', `%${searchTerm}%`)
    .order('name')
    .limit(20);

  return { data, error: handleError(error) };
}

/**
 * Advanced search with filters
 * Returns "virtual products" grouped by unique (product + region + duration) combinations
 * @param {Object} params - Search parameters
 * @param {string} params.query - Search query (optional)
 * @param {string} params.category - Category filter (optional)
 * @param {string} params.platform - Platform filter (optional)
 * @param {string} params.region - Region filter (optional)
 * @param {number} params.minPrice - Minimum price filter (optional)
 * @param {number} params.maxPrice - Maximum price filter (optional)
 * @param {string} params.sortBy - Sort field (price, name, created_at)
 * @param {boolean} params.sortAsc - Sort ascending (default: true for name, false for price)
 * @param {number} params.limit - Max results (default: 50)
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function advancedSearchProducts({
  query = '',
  category = null,
  platform = null,
  region = null,
  minPrice = null,
  maxPrice = null,
  sortBy = 'name',
  sortAsc = true,
  limit = 50
} = {}) {
  let dbQuery = supabase
    .from('products')
    .select(`
      *,
      listings:listings(*)
    `)
    .eq('is_active', true);

  // Apply text search
  // Strip characters that break the PostgREST .or() filter string
  // (commas split conditions; parens are nested-group syntax)
  if (query && query.trim()) {
    const safeQuery = query.trim().replace(/[,()]/g, ' ');
    dbQuery = dbQuery.or(`name.ilike.%${safeQuery}%,platform.ilike.%${safeQuery}%`);
  }

  // Apply category filter
  if (category) {
    dbQuery = dbQuery.eq('category', category.toLowerCase());
  }

  // Apply platform filter
  if (platform) {
    dbQuery = dbQuery.ilike('platform', `%${platform}%`);
  }

  // Apply sorting
  dbQuery = dbQuery.order(sortBy, { ascending: sortAsc }).limit(limit);

  const { data, error } = await dbQuery;

  if (error) {
    return { data: null, error: handleError(error) };
  }

  // Helper to format duration for display
  const formatDuration = (duration) => {
    const durationMap = {
      '1_month': '1 Month',
      '3_months': '3 Months',
      '6_months': '6 Months',
      '12_months': '12 Months',
      'lifetime': 'Lifetime'
    };
    return durationMap[duration] || duration || '1 Month';
  };

  const formatRegion = (regionId) => {
    const regionMap = {
      'global': 'Global',
      'cambodia': 'Cambodia',
      'us': 'US',
      'eu': 'EU',
      'uk': 'UK',
      'asia': 'Asia',
      'other': 'Other'
    };
    return regionMap[regionId] || regionId || 'Global';
  };

  // Group listings by product + region + duration to create "virtual products"
  let virtualProducts = [];
  
  data?.forEach(product => {
    // Only count active listings that are not deleted
    let activeListings = product.listings?.filter(l => l.quantity > 0 && l.is_active && !l.deleted_at) || [];
    
    // Apply region filter (include global results too)
    if (region) {
      activeListings = activeListings.filter(l => l.region === region || l.region === 'global');
    }
    
    // Group by region + duration
    const groups = {};
    activeListings.forEach(listing => {
      const key = `${listing.region || 'global'}_${listing.duration || '1_month'}`;
      if (!groups[key]) {
        groups[key] = {
          listings: [],
          region: listing.region || 'global',
          duration: listing.duration || '1_month',
          duration_months: listing.duration_months
        };
      }
      groups[key].listings.push(listing);
    });
    
    // Create a virtual product for each unique combination
    Object.values(groups).forEach(group => {
      const minListingPrice = Math.min(...group.listings.map(l => l.price));
      const durationDisplay = formatDuration(group.duration);
      const regionDisplay = formatRegion(group.region);
      
      virtualProducts.push({
        ...product,
        // Unique ID for this virtual product (product_id + region + duration)
        virtualId: `${product.id}_${group.region}_${group.duration}`,
        // Display name includes duration
        displayName: `${product.name} + ${durationDisplay}`,
        // Original product name (for details)
        originalName: product.name,
        // Pricing  
        minPrice: minListingPrice,
        listingCount: group.listings.length,
        // Region/Duration info
        region: group.region,
        regionDisplay: regionDisplay,
        duration: group.duration,
        durationDisplay: durationDisplay,
        duration_months: group.duration_months,
        // Keep listings array for this specific combination
        listings: group.listings
      });
    });
  });

  // Filter by price range
  if (minPrice !== null) {
    virtualProducts = virtualProducts.filter(p => p.minPrice !== null && p.minPrice >= minPrice);
  }
  if (maxPrice !== null) {
    virtualProducts = virtualProducts.filter(p => p.minPrice !== null && p.minPrice <= maxPrice);
  }

  // Sort by price if requested
  if (sortBy === 'price') {
    virtualProducts.sort((a, b) => {
      if (a.minPrice === null) return 1;
      if (b.minPrice === null) return -1;
      return sortAsc ? a.minPrice - b.minPrice : b.minPrice - a.minPrice;
    });
  } else if (sortBy === 'name') {
    virtualProducts.sort((a, b) => {
      return sortAsc 
        ? a.displayName.localeCompare(b.displayName)
        : b.displayName.localeCompare(a.displayName);
    });
  }

  return { data: virtualProducts, error: null };
}

/**
 * Get all unique platforms from products
 * @returns {Promise<{data: Array<string>, error: Error}>}
 */
export async function getUniquePlatforms() {
  const { data, error } = await supabase
    .from('products')
    .select('platform')
    .eq('is_active', true);

  if (error) {
    return { data: null, error: handleError(error) };
  }

  const platforms = [...new Set(data?.map(p => p.platform).filter(Boolean))].sort();
  return { data: platforms, error: null };
}

/**
 * Get distinct product names (platforms) for a specific category.
 * Does NOT fetch logos — only name and platform text.
 */
export async function getPlatformsByCategory(category) {
  const { data, error } = await supabase
    .from('products')
    .select('name, platform')
    .eq('is_active', true)
    .eq('category', category);

  if (error) {
    return { data: null, error: handleError(error) };
  }

  const platforms = [...new Set(data?.map(p => p.platform).filter(Boolean))].sort();
  return { data: platforms, error: null };
}

// ============================================
// LISTINGS API
// ============================================

/**
 * Fetch listings for a product with seller info
 * @param {string} productId - Product UUID
 * @param {string} region - Optional region filter (null = all regions)
 * @param {string} duration - Optional duration filter (null = all durations)
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getListingsForProduct(productId, region = null, duration = null) {
  let query = supabase
    .from('listings')
    .select(`
      *,
      seller:profiles!seller_id (
        id,
        full_name,
        shop_name,
        avatar_url,
        shop_avatar_url
      ),
      product:products!product_id (
        id,
        name,
        platform,
        category,
        image_url
      )
    `)
    .eq('product_id', productId)
    .eq('is_active', true)
    .is('deleted_at', null)
    .gt('quantity', 0)
    .order('price', { ascending: true });

  // Only filter by region if specified
  if (region) {
    query = query.eq('region', region);
  }

  // Only filter by duration if specified
  if (duration) {
    query = query.eq('duration', duration);
  }

  const { data, error } = await query;
  return { data, error: handleError(error) };
}

/**
 * Fetch a single listing by ID with full details
 * @param {string} listingId - Listing UUID
 * @returns {Promise<Object>}
 */
export async function getListingById(listingId) {
  const { data, error } = await supabase
    .from('listings')
    .select(`
      *,
      seller:profiles!seller_id (
        id,
        full_name,
        shop_name,
        avatar_url,
        shop_avatar_url,
        created_at
      ),
      product:products!product_id (
        id,
        name,
        platform,
        category,
        image_url,
        description
      )
    `)
    .eq('id', listingId)
    .single();

  if (error) {
    console.error('Error fetching listing:', error);
    return null;
  }

  // Get seller stats from reviews table
  const { data: sellerReviews } = await supabase
    .from('reviews')
    .select('rating')
    .eq('seller_id', data.seller.id);

  const { data: salesCount } = await supabase
    .rpc('get_seller_completed_sales_count', { p_seller_id: data.seller.id });

  const totalSales = salesCount || 0;
  const avgRating = sellerReviews?.length > 0
    ? sellerReviews.reduce((sum, r) => sum + r.rating, 0) / sellerReviews.length
    : 0;

  return {
    ...data,
    seller_sales: totalSales,
    seller_rating: avgRating || 0
  };
}

/**
 * Fetch all active listings with product info (for dashboard)
 * @param {string} region - Region filter
 * @param {number} limit - Max results
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getFeaturedListings(region = 'global', limit = 20) {
  const { data, error } = await supabase
    .from('listings')
    .select(`
      *,
      product:products!product_id (
        id,
        name,
        platform,
        category,
        image_url
      ),
      seller:profiles!seller_id (
        id,
        full_name,
        shop_name
      )
    `)
    .eq('is_active', true)
    .is('deleted_at', null)
    .eq('region', region)
    .gt('quantity', 0)
    .order('created_at', { ascending: false })
    .limit(limit);

  return { data, error: handleError(error) };
}

/**
 * Fetch seller's own listings
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getMyListings() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('listings')
    .select(`
      *,
      product:products!product_id (
        id,
        name,
        platform,
        category,
        image_url
      ),
      subscription_keys!listing_id (
        id,
        status
      )
    `)
    .eq('seller_id', user.id)
    .is('deleted_at', null)
    .order('created_at', { ascending: false });

  // Calculate available_keys for each listing
  if (data) {
    data.forEach(listing => {
      const availableKeys = listing.subscription_keys?.filter(k => k.status === 'available').length || 0;
      const soldKeys = listing.subscription_keys?.filter(k => k.status === 'sold').length || 0;
      listing.available_keys = availableKeys;
      listing.total_sold = soldKeys;
    });
  }

  return { data, error: handleError(error) };
}

/**
 * Create a new listing
 * @param {Object} listingData - Listing details
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function createListing(listingData) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('listings')
    .insert({
      ...listingData,
      seller_id: user.id,
    })
    .select()
    .single();

  return { data, error: handleError(error) };
}

/**
 * Update a listing
 * @param {string} listingId - Listing UUID
 * @param {Object} updates - Fields to update
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function updateListing(listingId, updates) {
  const { data, error } = await supabase
    .from('listings')
    .update(updates)
    .eq('id', listingId)
    .select()
    .single();

  return { data, error: handleError(error) };
}

// ============================================
// SUBSCRIPTION KEYS API
// ============================================

/**
 * Get subscription keys for a listing
 * @param {string} listingId - Listing UUID
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getSubscriptionKeys(listingId) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('subscription_keys')
    .select('*')
    .eq('listing_id', listingId)
    .order('created_at', { ascending: false });

  return { data, error: handleError(error) };
}

/**
 * Add a new subscription key (encrypts via Edge Function)
 * @param {string} listingId - Listing UUID
 * @param {string} plainKey - Unencrypted key value
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function addSubscriptionKey(listingId, plainKey) {
  // First encrypt the key via Edge Function
  const { data: encryptedData, error: encryptError } = await supabase.functions.invoke('encrypt-key', {
    body: { plaintext: plainKey },
  });

  if (encryptError) {
    return { data: null, error: new Error('Failed to encrypt key') };
  }

  // Insert the encrypted key
  const { data, error } = await supabase
    .from('subscription_keys')
    .insert({
      listing_id: listingId,
      encrypted_value: encryptedData.encrypted_value,
      status: 'available',
    })
    .select()
    .single();

  return { data, error: handleError(error) };
}

/**
 * Get decrypted key for a paid order
 * @param {string} orderId - Order UUID
 * @returns {Promise<{data: {key: string}, error: Error}>}
 */
export async function getDecryptedKey(orderId) {
  console.log('🔐 getDecryptedKey called with order:', orderId);
  
  try {
    const response = await supabase.functions.invoke('decrypt-key', {
      body: { order_id: orderId },
    });

    const { data, error } = response;

    if (error) {
      // Try to read the actual error message from the response body
      let errorMessage = error.message;
      try {
        const responseBody = await response.response?.json();
        console.error('🔐 Function error body:', responseBody);
        errorMessage = responseBody?.error || errorMessage;
      } catch (e) {
        console.error('🔐 Could not parse error body');
      }
      console.error('🔐 Edge Function error:', errorMessage);
      return { data: null, error: new Error(errorMessage) };
    }

    if (data?.error) {
      console.error('🔐 Function returned error:', data.error);
      return { data: null, error: new Error(data.error) };
    }

    console.log('🔐 Decryption successful');
    return { data, error: null };
  } catch (err) {
    console.error('🔐 Caught exception:', err);
    return { data: null, error: err };
  }
}

/**
 * Get available keys count for a listing (seller only)
 * @param {string} listingId - Listing UUID
 * @returns {Promise<{count: number, error: Error}>}
 */
export async function getKeyCount(listingId) {
  const { count, error } = await supabase
    .from('subscription_keys')
    .select('*', { count: 'exact', head: true })
    .eq('listing_id', listingId)
    .eq('status', 'available');

  return { count, error: handleError(error) };
}

// ============================================
// CART API
// ============================================

/**
 * Get user's cart items with listing and product details
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getCart() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('cart_items')
    .select(`
      *,
      listing:listings!listing_id (
        id,
        price,
        currency,
        quantity,
        region,
        duration,
        is_active,
        deleted_at,
        seller_id,
        seller:profiles!seller_id (
          id,
          full_name,
          shop_name
        ),
        product:products!product_id (
          id,
          name,
          platform,
          image_url
        )
      )
    `)
    .eq('user_id', user.id);

  // Filter out cart items with deleted/inactive listings or missing products
  const validCartItems = data?.filter(item => 
    item.listing && 
    item.listing.is_active && 
    !item.listing.deleted_at && 
    item.listing.product
  ) || [];

  return { data: validCartItems, error: handleError(error) };
}

/**
 * Add item to cart
 * @param {string} listingId - Listing UUID
 * @param {number} quantity - Quantity to add
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function addToCart(listingId, quantity = 1) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  // Upsert to handle adding more of same item
  const { data, error } = await supabase
    .from('cart_items')
    .upsert(
      {
        user_id: user.id,
        listing_id: listingId,
        quantity,
      },
      { onConflict: 'user_id,listing_id' }
    )
    .select()
    .single();

  return { data, error: handleError(error) };
}

/**
 * Update cart item quantity
 * @param {string} cartItemId - Cart item UUID
 * @param {number} quantity - New quantity
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function updateCartItem(cartItemId, quantity) {
  const { data, error } = await supabase
    .from('cart_items')
    .update({ quantity })
    .eq('id', cartItemId)
    .select()
    .single();

  return { data, error: handleError(error) };
}

/**
 * Remove item from cart
 * @param {string} cartItemId - Cart item UUID
 * @returns {Promise<{error: Error}>}
 */
export async function removeFromCart(cartItemId) {
  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('id', cartItemId);

  return { error: handleError(error) };
}

/**
 * Clear entire cart
 * @returns {Promise<{error: Error}>}
 */
export async function clearCart() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: new Error('Not authenticated') };

  const { error } = await supabase
    .from('cart_items')
    .delete()
    .eq('user_id', user.id);

  return { error: handleError(error) };
}

// ============================================
// WISHLIST API
// ============================================

/**
 * Get user's wishlist with product details and cheapest price
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getWishlist() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data: wishlistItems, error } = await supabase
    .from('wishlists')
    .select(`
      *,
      product:products!product_id (
        id,
        name,
        platform,
        category,
        image_url,
        description
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) return { data: null, error: handleError(error) };

  // Fetch cheapest price for each wishlist item variant
  const enrichedItems = await Promise.all(
    (wishlistItems || []).map(async (item) => {
      // Get cheapest listing for this specific variant
      const { data: listings } = await supabase
        .from('listings')
        .select('price')
        .eq('product_id', item.product_id)
        .eq('region', item.region || 'global')
        .eq('duration', item.duration || '1_month')
        .eq('is_active', true)
        .is('deleted_at', null)
        .order('price', { ascending: true })
        .limit(1);

      return {
        ...item,
        cheapestPrice: listings && listings.length > 0 ? listings[0].price : null
      };
    })
  );

  return { data: enrichedItems, error: null };
}

/**
 * Add product to wishlist (with region and duration for virtual products)
 * @param {string} productId - Product UUID
 * @param {string} region - Region (defaults to 'global')
 * @param {string} duration - Duration (defaults to '1_month')
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function addToWishlist(productId, region = null, duration = null) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('wishlists')
    .insert({
      user_id: user.id,
      product_id: productId,
      region: region || 'global',
      duration: duration || '1_month',
    })
    .select()
    .single();

  return { data, error: handleError(error) };
}

/**
 * Remove product from wishlist
 * @param {string} productId - Product UUID
 * @param {string} region - Region (defaults to 'global')
 * @param {string} duration - Duration (defaults to '1_month')
 * @returns {Promise<{error: Error}>}
 */
export async function removeFromWishlist(productId, region = null, duration = null) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: new Error('Not authenticated') };

  // Use default values if not provided
  const queryRegion = region || 'global';
  const queryDuration = duration || '1_month';

  const { error } = await supabase
    .from('wishlists')
    .delete()
    .eq('user_id', user.id)
    .eq('product_id', productId)
    .eq('region', queryRegion)
    .eq('duration', queryDuration);

  return { error: handleError(error) };
}

/**
 * Check if product is in wishlist
 * @param {string} productId - Product UUID
 * @param {string} region - Region (optional)
 * @param {string} duration - Duration (optional)
 * @returns {Promise<{isInWishlist: boolean, error: Error}>}
 */
export async function isInWishlist(productId, region = null, duration = null) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { isInWishlist: false, error: null };

  try {
    // Use default values if not provided
    const queryRegion = region || 'global';
    const queryDuration = duration || '1_month';

    const { data, error } = await supabase
      .from('wishlists')
      .select('id')
      .eq('user_id', user.id)
      .eq('product_id', productId)
      .eq('region', queryRegion)
      .eq('duration', queryDuration)
      .maybeSingle();

    if (error) {
      console.warn('isInWishlist error:', error);
      return { isInWishlist: false, error: handleError(error) };
    }

    return { isInWishlist: !!data, error: null };
  } catch (err) {
    console.error('isInWishlist exception:', err);
    return { isInWishlist: false, error: err };
  }
}

// ============================================
// ORDERS API
// ============================================

/**
 * Get user's orders (as buyer)
 * @param {string} status - Optional status filter
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getMyOrders(status = null) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  let query = supabase
    .from('orders')
    .select(`
      *,
      listing:listings!listing_id (
        id,
        duration,
        region,
        product:products!product_id (
          id,
          name,
          platform,
          category,
          image_url
        )
      ),
      seller:profiles!seller_id (
        id,
        full_name,
        shop_name
      )
    `)
    .eq('buyer_id', user.id)
    .order('created_at', { ascending: false });

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  return { data, error: handleError(error) };
}

/**
 * Get seller's orders (orders for their listings)
 * @param {string} status - Optional status filter
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getSellerOrders(status = null) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  let query = supabase
    .from('orders')
    .select(`
      *,
      listing:listings!listing_id (
        id,
        duration,
        product:products!product_id (
          id,
          name,
          platform,
          image_url,
          category
        )
      ),
      buyer:profiles!buyer_id (
        id,
        full_name,
        email,
        avatar_url
      )
    `)
    .eq('seller_id', user.id)
    .order('created_at', { ascending: false });

  if (status) {
    query = query.eq('status', status);
  }

  const { data, error } = await query;
  return { data, error: handleError(error) };
}

/**
 * Get single order details
 * @param {string} orderId - Order UUID
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function getOrderById(orderId) {
  const { data, error } = await supabase
    .from('orders')
    .select(`
      *,
      listing:listings!listing_id (
        id,
        price,
        product:products!product_id (
          id,
          name,
          platform,
          image_url,
          description
        )
      ),
      seller:profiles!seller_id (
        id,
        full_name,
        shop_name,
        avatar_url,
        shop_avatar_url
      ),
      buyer:profiles!buyer_id (
        id,
        full_name,
        email,
        avatar_url
      )
    `)
    .eq('id', orderId)
    .single();

  return { data, error: handleError(error) };
}

/**
 * Reserve an available key for a listing
 * @param {string} listingId - Listing UUID
 * @returns {Promise<{data: Object, error: Error}>} - Reserved key object
 */
export async function reserveKey(listingId) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  // Use database function with elevated privileges to reserve key
  const { data, error } = await supabase.rpc('reserve_subscription_key', {
    p_listing_id: listingId,
    p_user_id: user.id
  });

  if (error) {
    console.error('Database function error:', error);
    return { data: null, error: new Error('Database error during key reservation') };
  }

  if (!data || !data.success) {
    const errorMessage = data?.error || 'Unknown error during key reservation';
    return { data: null, error: new Error(errorMessage) };
  }

  return { data: data.data, error: null };
}

/**
 * Release a reserved key back to available (for rollback)
 * @param {string} keyId - Key UUID
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function releaseReservedKey(keyId) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  // Use database function with elevated privileges to release key
  const { data, error } = await supabase.rpc('release_reserved_key', {
    p_key_id: keyId
  });

  if (error) {
    console.error('Database function error:', error);
    return { data: null, error: new Error('Database error during key release') };
  }

  if (!data || !data.success) {
    const errorMessage = data?.error || 'Unknown error during key release';
    return { data: null, error: new Error(errorMessage) };
  }

  return { data: { message: data.message }, error: null };
}

/**
 * Create a single order from a cart item
 * @param {Object} cartItem - Cart item with listing details
 * @param {Object} reservedKey - The reserved key object
 * @param {string} paymentMethod - Payment method ('stripe' or 'aba_pay')
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function createOrder(cartItem, reservedKey, paymentMethod) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const listing = cartItem.listing;
  
  // Create the order
  const { data: order, error: orderError } = await supabase
    .from('orders')
    .insert({
      buyer_id: user.id,
      seller_id: listing.seller_id,
      listing_id: listing.id,
      key_id: reservedKey.id,
      amount: listing.price,
      currency: 'USD',
      payment_method: paymentMethod,
      status: 'pending',
    })
    .select()
    .single();

  if (orderError) {
    return { data: null, error: handleError(orderError) };
  }

  // Link the key to the order
  await supabase
    .from('subscription_keys')
    .update({ order_id: order.id })
    .eq('id', reservedKey.id);

  return { data: order, error: null };
}

/**
 * Process entire cart and create orders for each item
 * Each cart item quantity creates that many separate orders (1 order = 1 key)
 * @param {string} paymentMethod - Payment method ('stripe' or 'aba_pay')
 * @returns {Promise<{data: {orders: Array, totalAmount: number}, error: Error}>}
 */
export async function createOrdersFromCart(paymentMethod = 'stripe') {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  // Get cart items
  const { data: cartItems, error: cartError } = await getCart();
  if (cartError || !cartItems || cartItems.length === 0) {
    return { data: null, error: new Error('Cart is empty or failed to load') };
  }

  const createdOrders = [];
  const reservedKeys = [];
  let totalAmount = 0;

  try {
    // Process each cart item
    for (const cartItem of cartItems) {
      const listing = cartItem.listing;
      const quantity = cartItem.quantity || 1;

      // Create one order per quantity unit (each order gets one key)
      for (let i = 0; i < quantity; i++) {
        // Reserve a key
        const { data: reservedKey, error: keyError } = await reserveKey(listing.id);
        if (keyError || !reservedKey) {
          throw new Error(`Not enough keys available for ${listing.product?.name || 'product'}. Only ${i} of ${quantity} available.`);
        }
        reservedKeys.push(reservedKey);

        // Create the order
        const { data: order, error: orderError } = await createOrder(cartItem, reservedKey, paymentMethod);
        if (orderError || !order) {
          throw new Error(`Failed to create order for ${listing.product?.name || 'product'}`);
        }

        createdOrders.push(order);
        totalAmount += parseFloat(listing.price);
      }
    }

    // All orders created successfully
    return {
      data: {
        orders: createdOrders,
        totalAmount,
        orderCount: createdOrders.length,
      },
      error: null
    };
  } catch (error) {
    // Rollback: Release all reserved keys
    for (const key of reservedKeys) {
      await releaseReservedKey(key.id);
    }
    
    // Delete any created orders (they're still pending, so safe to delete)
    for (const order of createdOrders) {
      await supabase.from('orders').delete().eq('id', order.id);
    }

    return { data: null, error: error };
  }
}

/**
 * Confirm payment for orders (mock payment processing)
 * Updates order status to 'paid' and key status to 'sold'
 * @param {Array<string>} orderIds - Array of order UUIDs to confirm
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function confirmOrdersPayment(orderIds) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  console.log('confirmOrdersPayment: Starting payment confirmation for', orderIds.length, 'orders');
  console.log('confirmOrdersPayment: User ID:', user.id);
  console.log('confirmOrdersPayment: Order IDs:', orderIds);

  const updatedOrders = [];

  for (const orderId of orderIds) {
    console.log(`Confirming payment for order: ${orderId}`);
    
    // Generate mock payment intent ID
    const paymentIntentId = `mock_pi_${Date.now()}_${orderId.slice(0, 8)}`;
    
    // Call database function to confirm payment
    const { data, error } = await supabase
      .rpc('confirm_order_payment', {
        p_order_id: orderId,
        p_payment_intent_id: paymentIntentId
      });

    if (error) {
      console.error('Failed to confirm payment:', error);
      return { data: null, error: handleError(error) };
    }

    if (!data || data.length === 0) {
      console.error('No order returned from confirm_order_payment');
      return { data: null, error: new Error('Failed to confirm payment') };
    }

    const order = data[0];
    console.log('Order payment confirmed successfully:', order);
    updatedOrders.push(order);
  }

  console.log('All orders confirmed successfully:', updatedOrders.length);

  return {
    data: {
      orders: updatedOrders,
      message: `${updatedOrders.length} order(s) confirmed`,
    },
    error: null
  };
}

/**
 * Complete checkout: Create orders from cart, confirm payment, and clear cart
 * This is the main function to call from CheckoutScreen
 * @param {string} paymentMethod - Payment method ('stripe' or 'aba_pay')
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function checkout(paymentMethod = 'stripe') {
  // Step 1: Create orders from cart
  const { data: orderData, error: createError } = await createOrdersFromCart(paymentMethod);
  if (createError || !orderData) {
    return { data: null, error: createError };
  }

  // Step 2: Confirm payment (mocked for now)
  const orderIds = orderData.orders.map(order => order.id);
  const { data: confirmData, error: confirmError } = await confirmOrdersPayment(orderIds);
  if (confirmError) {
    return { data: null, error: confirmError };
  }

  // Step 3: Clear cart
  const { error: clearError } = await clearCart();
  if (clearError) {
    console.warn('Failed to clear cart after checkout:', clearError);
    // Don't fail the checkout if cart clearing fails
  }

  // Note: listing.quantity is automatically decremented by the database trigger
  // `on_key_status_change` when keys go from 'available' → 'reserved'/'sold'.
  // No manual quantity update needed here.

  return {
    data: {
      orders: confirmData.orders,
      totalAmount: orderData.totalAmount,
      orderCount: orderData.orderCount,
      message: `Successfully placed ${orderData.orderCount} order(s)!`,
    },
    error: null
  };
}

// ============================================
// DISPUTES API
// ============================================

/**
 * Create a dispute for an order
 * @param {Object} disputeData - Dispute details
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function createDispute(disputeData) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  // Use database function with SECURITY DEFINER to bypass RLS
  const { data, error } = await supabase
    .rpc('create_dispute', {
      p_order_id: disputeData.order_id,
      p_seller_id: disputeData.seller_id,
      p_reason: disputeData.reason,
      p_description: disputeData.description,
    })
    .single();

  if (error) {
    console.error('❌ Create dispute error:', error);
    return { data: null, error: handleError(error) };
  }

  // Update evidence_urls on the created dispute
  if (disputeData.evidence_urls?.length && data?.id) {
    const { error: updateError } = await supabase
      .from('disputes')
      .update({ evidence_urls: disputeData.evidence_urls })
      .eq('id', data.id);

    if (updateError) {
      console.warn('⚠️ Failed to attach evidence URLs:', updateError);
    }
  }

  console.log('✅ Dispute created:', data);
  return { data, error: null };
}

/**
 * Get disputes for user (as buyer or seller)
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getMyDisputes() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('disputes')
    .select(`
      *,
      order:orders!order_id (
        id,
        amount,
        listing:listings!listing_id (
          product:products!product_id (
            name,
            image_url
          )
        )
      )
    `)
    .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`)
    .order('created_at', { ascending: false });

  return { data, error: handleError(error) };
}

// ============================================
// REVIEWS API
// ============================================

/**
 * Create a review for a completed order
 * @param {Object} reviewData - Review details
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function createReview(reviewData) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('reviews')
    .insert({
      ...reviewData,
      buyer_id: user.id,
    })
    .select()
    .single();

  return { data, error: handleError(error) };
}

/**
 * Get order IDs that the current buyer has already reviewed
 * @returns {Promise<{data: Set<string>, error: Error}>}
 */
export async function getMyRatedOrderIds() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: new Set(), error: null };

  const { data, error } = await supabase
    .from('reviews')
    .select('order_id')
    .eq('buyer_id', user.id);

  const ids = new Set((data || []).map(r => r.order_id));
  return { data: ids, error: handleError(error) };
}

/**
 * Get reviews for a seller
 * @param {string} sellerId - Seller UUID
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getSellerReviews(sellerId) {
  const { data, error } = await supabase
    .from('reviews')
    .select(`
      *,
      buyer:profiles!buyer_id (
        id,
        full_name,
        avatar_url
      )
    `)
    .eq('seller_id', sellerId)
    .order('created_at', { ascending: false });

  return { data, error: handleError(error) };
}

/**
 * Get seller's average rating
 * @param {string} sellerId - Seller UUID
 * @returns {Promise<{average: number, count: number, error: Error}>}
 */
export async function getSellerRating(sellerId) {
  const { data, error } = await supabase
    .from('reviews')
    .select('rating')
    .eq('seller_id', sellerId);

  if (error || !data || data.length === 0) {
    return { average: 0, count: 0, error: handleError(error) };
  }

  const sum = data.reduce((acc, r) => acc + r.rating, 0);
  return {
    average: sum / data.length,
    count: data.length,
    error: null,
  };
}

// ============================================
// PROFILE API
// ============================================

/**
 * Get current user's profile
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function getMyProfile() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  return { data, error: handleError(error) };
}

/**
 * Update current user's profile
 * @param {Object} updates - Fields to update
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function updateMyProfile(updates) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  // Remove role from updates (can't self-promote)
  const { role, ...safeUpdates } = updates;

  const { data, error } = await supabase
    .from('profiles')
    .update(safeUpdates)
    .eq('id', user.id)
    .select()
    .single();

  return { data, error: handleError(error) };
}

/**
 * Upload a profile or shop avatar image and save the public URL to the profile.
 * @param {string} localUri - Local file URI from ImagePicker
 * @param {'avatar_url'|'shop_avatar_url'} field - Profile field to update
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function uploadAvatar(localUri, field = 'avatar_url') {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  try {
    // React Native cannot fetch() local file:// URIs — use FormData instead.
    const ext = localUri.split('.').pop()?.split('?')[0]?.toLowerCase() || 'jpg';
    const mimeType = `image/${ext === 'jpg' ? 'jpeg' : ext}`;
    const filePath = `${user.id}/${field}.${ext}`;

    const formData = new FormData();
    formData.append('file', { uri: localUri, name: `${field}.${ext}`, type: mimeType });

    // Upload to the 'avatars' storage bucket (upsert to overwrite previous)
    const { error: uploadError } = await supabase.storage
      .from('avatars')
      .upload(filePath, formData, { contentType: mimeType, upsert: true });

    if (uploadError) throw uploadError;

    // Get the public URL — append a cache-busting timestamp so React Native
    // treats the new upload as a fresh image (the storage path never changes).
    const { data: { publicUrl } } = supabase.storage
      .from('avatars')
      .getPublicUrl(filePath);

    const cacheBustedUrl = `${publicUrl}?t=${Date.now()}`;

    // Save URL to profile
    return await updateMyProfile({ [field]: cacheBustedUrl });
  } catch (err) {
    return { data: null, error: err };
  }
}

// ============================================
// SELLER DASHBOARD API
// ============================================

/**
 * Get seller's dashboard statistics
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function getSellerStats() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  try {
    // Get total revenue from completed orders
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('amount, status, created_at')
      .eq('seller_id', user.id);

    if (ordersError) throw ordersError;

    // Get listings count
    const { count: listingsCount, error: listingsError } = await supabase
      .from('listings')
      .select('*', { count: 'exact', head: true })
      .eq('seller_id', user.id)
      .eq('is_active', true);

    if (listingsError) throw listingsError;

    // Get total keys count
    const { data: listings } = await supabase
      .from('listings')
      .select('id')
      .eq('seller_id', user.id);

    let totalKeys = 0;
    let availableKeys = 0;
    
    if (listings && listings.length > 0) {
      const listingIds = listings.map(l => l.id);
      const { count: keysCount } = await supabase
        .from('subscription_keys')
        .select('*', { count: 'exact', head: true })
        .in('listing_id', listingIds);
      
      const { count: availableCount } = await supabase
        .from('subscription_keys')
        .select('*', { count: 'exact', head: true })
        .in('listing_id', listingIds)
        .eq('status', 'available');
      
      totalKeys = keysCount || 0;
      availableKeys = availableCount || 0;
    }

    // Get seller rating
    const { data: reviews } = await supabase
      .from('reviews')
      .select('rating')
      .eq('seller_id', user.id);

    const avgRating = reviews && reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

    // Calculate stats
    const completedOrders = orders?.filter(o => o.status === 'completed') || [];
    const pendingOrders = orders?.filter(o => o.status === 'paid') || [];
    const totalRevenue = completedOrders.reduce((sum, o) => sum + (o.amount * 0.9), 0); // 90% after commission
    const pendingRevenue = pendingOrders.reduce((sum, o) => sum + (o.amount * 0.9), 0);

    // Calculate this month's revenue
    const now = new Date();
    const thisMonth = orders?.filter(o => {
      const orderDate = new Date(o.created_at);
      return orderDate.getMonth() === now.getMonth() && 
             orderDate.getFullYear() === now.getFullYear() &&
             o.status === 'completed';
    }) || [];
    const monthlyRevenue = thisMonth.reduce((sum, o) => sum + (o.amount * 0.9), 0);

    const totalOrders = orders?.length || 0;
    const completionRate = totalOrders > 0
      ? Math.round((completedOrders.length / totalOrders) * 100)
      : 0;

    return {
      data: {
        totalRevenue,
        pendingRevenue,
        monthlyRevenue,
        totalOrders,
        completedOrders: completedOrders.length,
        pendingOrders: pendingOrders.length,
        activeListings: listingsCount || 0,
        totalKeys,
        availableKeys,
        averageRating: avgRating,
        completionRate,
        totalReviews: reviews?.length || 0,
      },
      error: null
    };
  } catch (error) {
    return { data: null, error: handleError(error) };
  }
}

// ============================================
// WITHDRAWALS
// ============================================

export async function requestWithdrawal(amount, bankInfo = {}) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('withdrawals')
    .insert({
      seller_id: user.id,
      amount,
      bank_last4: bankInfo.accountNumber ? bankInfo.accountNumber.slice(-4) : '0000',
      account_holder: bankInfo.accountHolder || '',
      status: 'pending',
    })
    .select()
    .single();

  if (error) return { data: null, error: handleError(error) };
  return { data, error: null };
}

export async function getWithdrawals() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: [], error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('withdrawals')
    .select('*')
    .eq('seller_id', user.id)
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: handleError(error) };
  return { data: data || [], error: null };
}

/**
 * Delete a listing (soft delete - sets deleted_at timestamp)
 * @param {string} listingId - Listing UUID
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function deleteListing(listingId) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('listings')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', listingId)
    .eq('seller_id', user.id) // Ensure ownership
    .select()
    .single();

  return { data, error: handleError(error) };
}

/**
 * Add multiple subscription keys at once
 * @param {string} listingId - Listing UUID
 * @param {string[]} keys - Array of plain text keys
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function addBulkSubscriptionKeys(listingId, keys) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  try {
    // Verify listing ownership
    const { data: listing, error: listingError } = await supabase
      .from('listings')
      .select('id, seller_id')
      .eq('id', listingId)
      .single();

    if (listingError) throw listingError;
    if (listing.seller_id !== user.id) {
      throw new Error('Not authorized to add keys to this listing');
    }

    // Add each key (in a real app, we'd encrypt via Edge Function)
    const keysToInsert = keys.map(key => ({
      listing_id: listingId,
      encrypted_value: key, // In production, encrypt via Edge Function
      status: 'available',
    }));

    const { data, error } = await supabase
      .from('subscription_keys')
      .insert(keysToInsert)
      .select();

    if (error) throw error;

    // Update listing quantity
    await supabase
      .from('listings')
      .update({ quantity: keys.length })
      .eq('id', listingId);

    return { data: { added: data.length }, error: null };
  } catch (error) {
    return { data: null, error: handleError(error) };
  }
}

/**
 * Update existing KYC application
 * @param {Object} updates - KYC updates
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function updateSellerKYC(updates) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('seller_kyc')
    .update({
      ...updates,
      status: 'pending', // Reset status on resubmission
      updated_at: new Date().toISOString(),
    })
    .eq('user_id', user.id)
    .select();

  // Handle case where update returns array or empty
  if (error) return { data: null, error: handleError(error) };
  if (!data || data.length === 0) {
    return { data: null, error: new Error('KYC record not found') };
  }
  
  return { data: data[0], error: null };
}

// ============================================
// SELLER KYC API
// ============================================

/**
 * Submit seller KYC application
 * @param {Object} kycData - KYC details
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function submitSellerKYC(kycData) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('seller_kyc')
    .insert({
      ...kycData,
      user_id: user.id,
    })
    .select()
    .single();

  return { data, error: handleError(error) };
}

/**
 * Get user's KYC status
 * @returns {Promise<{data: Object, error: Error}>}
 */
export async function getMyKYC() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('seller_kyc')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return { data, error: handleError(error) };
}

// ============================================
// ADMIN CONTENT API (Carousel, Categories, Deals)
// ============================================

/**
 * Fetch active carousel ads
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getCarouselAds() {
  const { data, error } = await supabase
    .from('carousel_ads')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  return { data, error: handleError(error) };
}

/**
 * Fetch active discover categories
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getDiscoverCategories() {
  const { data, error } = await supabase
    .from('discover_categories')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  return { data, error: handleError(error) };
}

/**
 * Fetch active subscription deals
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getSubscriptionDeals() {
  const { data, error } = await supabase
    .from('subscription_deals')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  return { data, error: handleError(error) };
}

/**
 * Fetch active homepage sections
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getHomepageSections() {
  const { data, error } = await supabase
    .from('homepage_sections')
    .select('*')
    .eq('is_active', true)
    .order('sort_order', { ascending: true });

  return { data, error: handleError(error) };
}

/**
 * Fetch products by category with listings count
 * Returns "virtual products" grouped by unique (product + region + duration) combinations
 * @param {string} category - Category filter (vod, gaming, ai, music)
 * @param {number} limit - Max results
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getProductsByCategory(category, limit = 10) {
  const { data, error } = await supabase
    .from('products')
    .select(`
      *,
      listings:listings(*)
    `)
    .eq('category', category)
    .eq('is_active', true)
    .order('name')
    .limit(limit);

  // Helper to format duration for display
  const formatDuration = (duration) => {
    const durationMap = {
      '1_month': '1 Month',
      '3_months': '3 Months',
      '6_months': '6 Months',
      '12_months': '12 Months',
      'lifetime': 'Lifetime'
    };
    return durationMap[duration] || duration || '1 Month';
  };

  const formatRegion = (regionId) => {
    const regionMap = {
      'global': 'Global',
      'cambodia': 'Cambodia',
      'us': 'US',
      'eu': 'EU',
      'uk': 'UK',
      'asia': 'Asia',
      'other': 'Other'
    };
    return regionMap[regionId] || regionId || 'Global';
  };

  // Group listings by product + region + duration to create "virtual products"
  let virtualProducts = [];
  
  data?.forEach(product => {
    // Only count active listings that are not deleted
    const activeListings = product.listings?.filter(l => l.quantity > 0 && l.is_active && !l.deleted_at) || [];
    
    // Group by region + duration
    const groups = {};
    activeListings.forEach(listing => {
      const key = `${listing.region || 'global'}_${listing.duration || '1_month'}`;
      if (!groups[key]) {
        groups[key] = {
          listings: [],
          region: listing.region || 'global',
          duration: listing.duration || '1_month',
          duration_months: listing.duration_months
        };
      }
      groups[key].listings.push(listing);
    });
    
    // Create a virtual product for each unique combination
    Object.values(groups).forEach(group => {
      const minListingPrice = Math.min(...group.listings.map(l => l.price));
      const durationDisplay = formatDuration(group.duration);
      const regionDisplay = formatRegion(group.region);
      
      virtualProducts.push({
        ...product,
        virtualId: `${product.id}_${group.region}_${group.duration}`,
        displayName: `${product.name} + ${durationDisplay}`,
        originalName: product.name,
        minPrice: minListingPrice,
        listingCount: group.listings.length,
        region: group.region,
        regionDisplay: regionDisplay,
        duration: group.duration,
        durationDisplay: durationDisplay,
        duration_months: group.duration_months,
        listings: group.listings
      });
    });
  });

  // Sort by display name
  virtualProducts.sort((a, b) => a.displayName.localeCompare(b.displayName));

  return { data: virtualProducts, error: handleError(error) };
}

/**
 * Fetch listings by category for homepage display
 * @param {string} category - Category filter
 * @param {number} limit - Max results
 * @returns {Promise<{data: Array, error: Error}>}
 */
export async function getListingsByCategory(category, limit = 10) {
  const { data, error } = await supabase
    .from('listings')
    .select(`
      *,
      product:products!product_id (
        id,
        name,
        platform,
        category,
        image_url
      ),
      seller:profiles!seller_id (
        id,
        full_name,
        shop_name
      )
    `)
    .eq('is_active', true)
    .is('deleted_at', null)
    .gt('quantity', 0)
    .order('created_at', { ascending: false })
    .limit(limit);

  // Filter by category after join (Supabase limitation)
  const filtered = data?.filter(l => l.product?.category === category);
  
  return { data: filtered, error: handleError(error) };
}

export default {
  // Products
  getProducts,
  getProductById,
  searchProducts,
  advancedSearchProducts,
  getUniquePlatforms,
  getPlatformsByCategory,
  getProductsByCategory,
  // Listings
  getListingsForProduct,
  getListingById,
  getFeaturedListings,
  getListingsByCategory,
  getMyListings,
  createListing,
  updateListing,
  deleteListing,
  // Keys
  getSubscriptionKeys,
  addSubscriptionKey,
  addBulkSubscriptionKeys,
  getDecryptedKey,
  getKeyCount,
  // Cart
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  clearCart,
  // Wishlist
  getWishlist,
  addToWishlist,
  removeFromWishlist,
  isInWishlist,
  // Orders
  getMyOrders,
  getSellerOrders,
  getOrderById,
  reserveKey,
  releaseReservedKey,
  createOrder,
  createOrdersFromCart,
  confirmOrdersPayment,
  checkout,
  // Disputes
  createDispute,
  getMyDisputes,
  // Reviews
  createReview,
  getMyRatedOrderIds,
  getSellerReviews,
  getSellerRating,
  // Profile
  getMyProfile,
  updateMyProfile,
  uploadAvatar,
  // Seller Dashboard
  getSellerStats,
  // Withdrawals
  requestWithdrawal,
  getWithdrawals,
  // KYC
  submitSellerKYC,
  updateSellerKYC,
  getMyKYC,
  // Admin Content
  getCarouselAds,
  getDiscoverCategories,
  getSubscriptionDeals,
  getHomepageSections,
};
