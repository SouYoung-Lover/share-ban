import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  StatusBar, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AnimatedScreen from '../components/AnimatedScreen';
import { getProductById, getListingsForProduct, addToWishlist, removeFromWishlist, isInWishlist, addToCart } from '../services/api';
import { supabase } from '../config/supabase';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCurrency } from '../context/CurrencyContext';
import { formatPrice } from '../utils/currency';

// Platform color mapping
const getPlatformColors = (platform, category) => {
  const colorMap = {
    'netflix': ['#E50914', '#B20710'],
    'spotify': ['#1DB954', '#169c46'],
    'chatgpt': ['#10a37f', '#0d8a6a'],
    'openai': ['#10a37f', '#0d8a6a'],
    'perplexity': ['#06b6d4', '#0891b2'],
    'xbox': ['#107C10', '#0e6b0e'],
    'playstation': ['#003791', '#00256e'],
    'nintendo': ['#E60012', '#cc0010'],
    'disney': ['#113ccf', '#0d2ea3'],
    'youtube': ['#FF0000', '#cc0000'],
    'apple': ['#fc3c44', '#d93039'],
    'amazon': ['#00A8E1', '#0089b8'],
    'hbo': ['#9b59b6', '#8e44ad'],
    'paramount': ['#0064FF', '#0052cc'],
    'adobe': ['#FF0000', '#cc0000'],
    'canva': ['#00C4CC', '#00a3a8'],
    'figma': ['#F24E1E', '#d94419'],
    'notion': ['#000000', '#1a1a1a'],
    'default': ['#06b6d4', '#0891b2']
  };

  const platformLower = (platform || '').toLowerCase();
  for (const [key, colors] of Object.entries(colorMap)) {
    if (platformLower.includes(key)) return colors;
  }

  // Fallback by category
  const categoryColors = {
    'gaming': ['#10b981', '#059669'],
    'vod': ['#ef4444', '#dc2626'],
    'ai': ['#06b6d4', '#0891b2'],
    'music': ['#ec4899', '#db2777'],
    'productivity': ['#8b5cf6', '#7c3aed'],
    'education': ['#f59e0b', '#d97706']
  };

  return categoryColors[(category || '').toLowerCase()] || colorMap.default;
};

// Get platform icon
const getPlatformIcon = (platform, category) => {
  const iconMap = {
    'netflix': 'play-circle',
    'spotify': 'musical-notes',
    'chatgpt': 'chatbubble-ellipses',
    'openai': 'chatbubble-ellipses',
    'xbox': 'game-controller',
    'playstation': 'game-controller',
    'nintendo': 'game-controller',
    'disney': 'play-circle',
    'youtube': 'logo-youtube',
    'amazon': 'play-circle',
    'hbo': 'play-circle',
    'perplexity': 'search',
    'adobe': 'color-palette',
    'canva': 'color-palette',
    'figma': 'brush'
  };

  const platformLower = (platform || '').toLowerCase();
  for (const [key, icon] of Object.entries(iconMap)) {
    if (platformLower.includes(key)) return icon;
  }

  const categoryIcons = {
    'gaming': 'game-controller',
    'vod': 'play-circle',
    'ai': 'flash',
    'music': 'musical-notes',
    'productivity': 'briefcase',
    'education': 'school'
  };

  return categoryIcons[(category || '').toLowerCase()] || 'cube';
};

export default function ProductDetailScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { productId, region, duration, displayName } = route?.params || {};
  
  const [product, setProduct] = useState(null);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [isProductWishlisted, setIsProductWishlisted] = useState(false);
  const [sortBy, setSortBy] = useState('price_asc'); // price_asc, price_desc, rating
  const [addingToCartId, setAddingToCartId] = useState(null);
  const { currency } = useCurrency();

  const fetchData = async () => {
    if (!productId) return;
    
    try {
      const [productRes, listingsRes, wishlistRes] = await Promise.all([
        getProductById(productId),
        getListingsForProduct(productId, region, duration),
        isInWishlist(productId, region, duration)
      ]);
      
      // API returns { data, error } format
      const productData = productRes.data;
      setProduct(productData);
      setIsProductWishlisted(wishlistRes.isInWishlist || false);

      // Save to recently visited (works regardless of navigation source)
      if (productData) {
        try {
          const stored = await AsyncStorage.getItem('recentlyVisitedProducts');
          const existing = stored ? JSON.parse(stored) : [];
          const filtered = existing.filter(p => {
            const sameId = p.id === productData.id;
            const sameRegion = (p.region || null) === (region || null);
            const sameDuration = (p.duration || null) === (duration || null);
            return !(sameId && sameRegion && sameDuration);
          });
          const durationLabel = duration ? duration.replace('_', ' ').replace(/\b\w/g, c => c.toUpperCase()) : null;
          const updated = [{
            id: productData.id,
            name: productData.name,
            image_url: productData.image_url,
            platform: productData.platform,
            category: productData.category,
            region: region || null,
            duration: duration || null,
            displayName: displayName || productData.name,
            durationLabel,
          }, ...filtered].slice(0, 10);
          await AsyncStorage.setItem('recentlyVisitedProducts', JSON.stringify(updated));
        } catch (e) {
          console.error('Error saving recently visited:', e);
        }
      }
      
      // Process listings with seller info
      const processedListings = await Promise.all((listingsRes.data || []).map(async (listing) => {
        // Fetch real seller stats using SECURITY DEFINER functions (bypasses buyer's RLS)
        let sellerRating = 0;
        let sellerSales = 0;
        try {
          const { data: salesCount } = await supabase
            .rpc('get_seller_completed_sales_count', { p_seller_id: listing.seller?.id });
          sellerSales = salesCount || 0;

          const { data: reviews } = await supabase
            .from('reviews')
            .select('rating')
            .eq('seller_id', listing.seller?.id);
          if (reviews && reviews.length > 0) {
            sellerRating = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
          }
        } catch (e) {
          console.error('Error fetching seller stats:', e);
        }

        return {
          ...listing,
          seller_id: listing.seller?.id,
          seller_name: listing.seller?.shop_name || listing.seller?.full_name || 'Anonymous Seller',
          seller_avatar_url: listing.seller?.shop_avatar_url || listing.seller?.avatar_url,
          seller_rating: sellerRating,
          seller_sales: sellerSales,
          stock_count: listing.quantity,
        };
      }));
      
      setListings(processedListings);
    } catch (error) {
      console.error('Error fetching product details:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [productId, region, duration]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [productId, region, duration]);

  const toggleWishlist = async () => {
    if (!productId) return;
    
    try {
      if (isProductWishlisted) {
        await removeFromWishlist(productId, region, duration);
        setIsProductWishlisted(false);
      } else {
        await addToWishlist(productId, region, duration);
        setIsProductWishlisted(true);
      }
    } catch (error) {
      console.error('Wishlist error:', error);
    }
  };

  // Sort listings
  const sortedListings = [...listings].sort((a, b) => {
    switch (sortBy) {
      case 'price_asc':
        return a.price - b.price;
      case 'price_desc':
        return b.price - a.price;
      case 'rating':
        return (b.seller_rating || 0) - (a.seller_rating || 0);
      default:
        return 0;
    }
  });

  const platformColors = getPlatformColors(product?.platform, product?.category);
  const platformIcon = getPlatformIcon(product?.platform, product?.category);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#06b6d4" />
        <Text style={styles.loadingText}>Loading product...</Text>
      </View>
    );
  }

  if (!product) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#9ca3af" />
        <Text style={styles.errorText}>Product not found</Text>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <AnimatedScreen>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        
        {/* Header */}
        <LinearGradient
          colors={platformColors}
          style={[styles.header, { paddingTop: insets.top }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          {/* Navigation */}
          <View style={styles.navRow}>
            <TouchableOpacity 
              style={styles.navButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <View style={styles.headerActions}>
              <TouchableOpacity 
                style={styles.navButton}
                onPress={toggleWishlist}
              >
                <Ionicons 
                  name={isProductWishlisted ? "heart" : "heart-outline"} 
                  size={24} 
                  color={isProductWishlisted ? "#ef4444" : "#fff"} 
                />
              </TouchableOpacity>
              <TouchableOpacity style={styles.navButton}>
                <Ionicons name="share-outline" size={24} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Product Info */}
          <View style={styles.productHeader}>
            <View style={styles.productIconContainer}>
              {product.image_url ? (
                <Image source={{ uri: product.image_url }} style={styles.productLogoImage} contentFit="cover" cachePolicy="memory-disk" />
              ) : (
                <Ionicons name={platformIcon} size={48} color="#fff" />
              )}
            </View>
            <View style={styles.productInfo}>
              <Text style={styles.productPlatform}>{product.platform}</Text>
              <Text style={styles.productName}>{displayName || product.name}</Text>
              <View style={styles.productMeta}>
                <View style={styles.metaBadge}>
                  <Text style={styles.metaText}>{product.category}</Text>
                </View>
                {region && (
                  <View style={styles.metaBadge}>
                    <Ionicons name="globe-outline" size={12} color="#fff" />
                    <Text style={styles.metaText}>{region}</Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* Stats Row */}
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{listings.length}</Text>
              <Text style={styles.statLabel}>Offers</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {listings.length > 0 ? formatPrice(Math.min(...listings.map(l => l.price)), currency) : formatPrice(0, currency)}
              </Text>
              <Text style={styles.statLabel}>Lowest Price</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {listings.length > 0 
                  ? (listings.reduce((sum, l) => sum + (l.seller_rating || 0), 0) / listings.length).toFixed(1)
                  : '0.0'}
              </Text>
              <Text style={styles.statLabel}>Avg Rating</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Sort Bar */}
        <View style={styles.sortBar}>
          <Text style={styles.sortLabel}>Sort by:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {[
              { key: 'price_asc', label: 'Price: Low to High', icon: 'arrow-up' },
              { key: 'price_desc', label: 'Price: High to Low', icon: 'arrow-down' },
              { key: 'rating', label: 'Seller Rating', icon: 'star' }
            ].map(option => (
              <TouchableOpacity
                key={option.key}
                style={[styles.sortOption, sortBy === option.key && styles.sortOptionActive]}
                onPress={() => setSortBy(option.key)}
              >
                <Ionicons 
                  name={option.icon} 
                  size={14} 
                  color={sortBy === option.key ? '#06b6d4' : '#9ca3af'} 
                />
                <Text style={[
                  styles.sortOptionText,
                  sortBy === option.key && { color: '#06b6d4' }
                ]}>
                  {option.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Listings */}
        <ScrollView 
          style={styles.listingsContainer}
          contentContainerStyle={styles.listingsContent}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#06b6d4"
              colors={['#06b6d4']}
            />
          }
        >
          {sortedListings.length === 0 ? (
            <View style={styles.emptyState}>
              <Ionicons name="storefront-outline" size={64} color="#9ca3af" />
              <Text style={styles.emptyTitle}>No listings available</Text>
              <Text style={styles.emptySubtitle}>
                Be the first seller to list this product!
              </Text>
            </View>
          ) : (
            sortedListings.map((listing, index) => (
              <TouchableOpacity
                key={listing.id}
                style={styles.listingCard}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('ListingDetail', { listingId: listing.id })}
              >

                <View style={styles.listingHeader}>
                  {/* Seller Info */}
                  <View style={styles.sellerInfo}>
                    {listing.seller_avatar_url ? (
                      <Image source={{ uri: listing.seller_avatar_url }} style={styles.sellerAvatarImage} cachePolicy="memory-disk" />
                    ) : (
                      <View style={styles.sellerAvatar}>
                        <Text style={styles.sellerInitial}>
                          {(listing.seller_name || 'S')[0].toUpperCase()}
                        </Text>
                      </View>
                    )}
                    <View>
                      <Text style={styles.sellerName}>{listing.seller_name || 'Anonymous Seller'}</Text>
                      <View style={styles.sellerRating}>
                        <Ionicons name="star" size={12} color="#fbbf24" />
                        <Text style={styles.ratingText}>
                          {(listing.seller_rating || 0).toFixed(1)} ({listing.seller_sales || 0} sales)
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Listing Details */}
                <View style={styles.listingDetails}>
                  <View style={styles.detailRow}>
                    <View style={styles.detailItem}>
                      <Ionicons name="cube-outline" size={16} color="#9ca3af" />
                      <Text style={styles.detailText}>{listing.stock_count || 0} in stock</Text>
                    </View>
                    <View style={styles.detailItem}>
                      <Ionicons name="time-outline" size={16} color="#9ca3af" />
                      <Text style={styles.detailText}>Instant delivery</Text>
                    </View>
                  </View>
                  
                  {listing.description && (
                    <Text style={styles.listingDescription} numberOfLines={2}>
                      {listing.description}
                    </Text>
                  )}
                </View>

                {/* Price & Buy */}
                <View style={styles.listingFooter}>
                  <View style={styles.priceContainer}>
                    <Text style={styles.price}>{formatPrice(listing.price, currency)}</Text>
                  </View>
                  
                  <TouchableOpacity 
                    style={styles.buyButton}
                    disabled={addingToCartId === listing.id}
                    onPress={async () => {
                      setAddingToCartId(listing.id);
                      try {
                        const { error } = await addToCart(listing.id);
                        if (error) {
                          Alert.alert('Error', error.message || 'Failed to add to cart');
                        } else {
                          Alert.alert(
                            'Added to Cart! \uD83D\uDED2',
                            `${product?.name} has been added to your cart.`,
                            [
                              { text: 'Continue Shopping', style: 'cancel' },
                              { text: 'View Cart', onPress: () => navigation.navigate('Main', { screen: 'Cart' }) }
                            ]
                          );
                        }
                      } catch (err) {
                        Alert.alert('Error', 'Something went wrong');
                      } finally {
                        setAddingToCartId(null);
                      }
                    }}
                  >
                    {addingToCartId === listing.id ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <>
                        <Text style={styles.buyButtonText}>Add to Cart</Text>
                        <Ionicons name="cart-outline" size={18} color="#fff" />
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </TouchableOpacity>
            ))
          )}

          {/* Product Description */}
          {product.description && (
            <View style={styles.descriptionSection}>
              <Text style={styles.descriptionTitle}>About this product</Text>
              <Text style={styles.descriptionText}>{product.description}</Text>
            </View>
          )}

          <View style={{ height: 100 }} />
        </ScrollView>
      </View>
    </AnimatedScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000',
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#9ca3af',
    marginTop: 16,
    fontSize: 16,
  },
  errorContainer: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  errorText: {
    color: '#9ca3af',
    fontSize: 18,
    marginTop: 16,
    marginBottom: 24,
  },
  backButton: {
    backgroundColor: '#1f2937',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  backButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  header: {
    paddingBottom: 20,
    paddingHorizontal: 16,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerActions: {
    flexDirection: 'row',
    gap: 8,
  },
  productHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  productIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    overflow: 'hidden',
  },
  productLogoImage: {
    width: 80,
    height: 80,
    borderRadius: 20,
  },
  productInfo: {
    flex: 1,
  },
  productPlatform: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  productName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
  },
  productMeta: {
    flexDirection: 'row',
    marginTop: 8,
    gap: 8,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  metaText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  statsRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(0,0,0,0.2)',
    borderRadius: 16,
    marginTop: 20,
    padding: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  statValue: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 4,
  },
  sortBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#111',
    borderBottomWidth: 1,
    borderBottomColor: '#1f2937',
  },
  sortLabel: {
    color: '#9ca3af',
    fontSize: 14,
    marginRight: 12,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1f2937',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    gap: 4,
  },
  sortOptionActive: {
    backgroundColor: 'rgba(6, 182, 212, 0.2)',
    borderWidth: 1,
    borderColor: '#06b6d4',
  },
  sortOptionText: {
    color: '#9ca3af',
    fontSize: 12,
  },
  sortOptionTextActive: {
    color: '#06b6d4',
  },
  listingsContainer: {
    flex: 1,
  },
  listingsContent: {
    padding: 16,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubtitle: {
    color: '#6b7280',
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  listingCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
  },
  bestDealCard: {
    borderColor: '#10b981',
    borderWidth: 2,
  },
  bestDealBadge: {
    position: 'absolute',
    top: -10,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10b981',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  bestDealText: {
    color: '#000',
    fontSize: 11,
    fontWeight: '700',
  },
  listingHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  sellerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sellerAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sellerAvatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 12,
  },

  sellerInitial: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  sellerName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  sellerRating: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 4,
  },
  ratingText: {
    color: '#9ca3af',
    fontSize: 12,
  },
  listingDetails: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#2a2a2a',
  },
  detailRow: {
    flexDirection: 'row',
    gap: 20,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  detailText: {
    color: '#9ca3af',
    fontSize: 12,
  },
  listingDescription: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 12,
    lineHeight: 18,
  },
  listingFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#2a2a2a',
  },
  priceContainer: {
    flex: 1,
  },
  price: {
    color: '#10b981',
    fontSize: 18,
    fontWeight: '700',
  },
  discountInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
    gap: 8,
  },
  originalPrice: {
    color: '#6b7280',
    fontSize: 14,
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  discountText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '600',
  },
  buyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#06b6d4',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    gap: 8,
  },
  buyButtonBest: {
    backgroundColor: '#10b981',
  },
  buyButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  descriptionSection: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginTop: 24,
  },
  descriptionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  descriptionText: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 22,
  },
});
