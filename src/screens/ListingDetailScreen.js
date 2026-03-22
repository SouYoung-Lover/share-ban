import React, { useState, useEffect, useCallback } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  StatusBar, 
  ScrollView, 
  RefreshControl,
  TouchableOpacity, 
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AnimatedScreen from '../components/AnimatedScreen';
import { getListingById, addToCart, addToWishlist, removeFromWishlist, isInWishlist } from '../services/api';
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
    'default': ['#06b6d4', '#0891b2']
  };

  const platformLower = (platform || '').toLowerCase();
  for (const [key, colors] of Object.entries(colorMap)) {
    if (platformLower.includes(key)) return colors;
  }

  const categoryColors = {
    'gaming': ['#10b981', '#059669'],
    'vod': ['#ef4444', '#dc2626'],
    'ai': ['#06b6d4', '#0891b2'],
    'music': ['#ec4899', '#db2777']
  };

  return categoryColors[(category || '').toLowerCase()] || colorMap.default;
};

const getPlatformIcon = (platform, category) => {
  const iconMap = {
    'netflix': 'play-circle',
    'spotify': 'musical-notes',
    'chatgpt': 'chatbubble-ellipses',
    'xbox': 'game-controller',
    'playstation': 'game-controller',
    'disney': 'play-circle',
    'youtube': 'logo-youtube'
  };

  const platformLower = (platform || '').toLowerCase();
  for (const [key, icon] of Object.entries(iconMap)) {
    if (platformLower.includes(key)) return icon;
  }

  const categoryIcons = {
    'gaming': 'game-controller',
    'vod': 'play-circle',
    'ai': 'flash',
    'music': 'musical-notes'
  };

  return categoryIcons[(category || '').toLowerCase()] || 'cube';
};

export default function ListingDetailScreen({ route, navigation }) {
  const insets = useSafeAreaInsets();
  const { currency } = useCurrency();
  const { listingId } = route?.params || {};
  
  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [addingToCart, setAddingToCart] = useState(false);
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [refreshing, setRefreshing] = useState(false);

  const fetchData = useCallback(async () => {
    if (!listingId) return;
    setLoading(true);
    try {
      const listingData = await getListingById(listingId);
      setListing(listingData);
      
      // Check wishlist status using product_id, not listing_id
      if (listingData?.product_id) {
        const { isInWishlist: inWishlist } = await isInWishlist(listingData.product_id);
        setIsWishlisted(inWishlist);
      }
    } catch (error) {
      console.error('Error fetching listing:', error);
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleAddToCart = async () => {
    setAddingToCart(true);
    try {
      const { error } = await addToCart(listingId, quantity);
      if (error) {
        Alert.alert('Error', error.message || 'Failed to add to cart');
      } else {
        Alert.alert(
          'Added to Cart! 🛒',
          `${listing.product?.name} has been added to your cart.`,
          [
            { text: 'Continue Shopping', style: 'cancel' },
            { text: 'View Cart', onPress: () => navigation.navigate('Main', { screen: 'Cart' }) }
          ]
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong');
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    setAddingToCart(true);
    try {
      const { error } = await addToCart(listingId, quantity);
      if (error) {
        Alert.alert('Error', error.message || 'Failed to add to cart');
      } else {
        navigation.navigate('Main', { screen: 'Cart' });
      }
    } catch (error) {
      Alert.alert('Error', 'Something went wrong');
    } finally {
      setAddingToCart(false);
    }
  };

  const toggleWishlist = async () => {
    if (!listing?.product_id) return;
    
    try {
      if (isWishlisted) {
        await removeFromWishlist(listing.product_id);
        setIsWishlisted(false);
      } else {
        await addToWishlist(listing.product_id);
        setIsWishlisted(true);
      }
    } catch (error) {
      console.error('Wishlist error:', error);
    }
  };

  const platformColors = getPlatformColors(listing?.product?.platform, listing?.product?.category);
  const platformIcon = getPlatformIcon(listing?.product?.platform, listing?.product?.category);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#06b6d4" />
        <Text style={styles.loadingText}>Loading listing...</Text>
      </View>
    );
  }

  if (!listing) {
    return (
      <View style={styles.errorContainer}>
        <Ionicons name="alert-circle-outline" size={64} color="#9ca3af" />
        <Text style={styles.errorText}>Listing not found</Text>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.backButtonText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const product = listing.product || {};
  const seller = listing.seller || {};
  const discount = listing.original_price && listing.original_price > listing.price
    ? Math.round((1 - listing.price / listing.original_price) * 100)
    : 0;

  // Format duration for display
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
            <View style={styles.navRight}>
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
                <Ionicons name={platformIcon} size={56} color="#fff" />
              )}
            </View>
            <View style={styles.productInfo}>
              <Text style={styles.productPlatform}>{product.platform}</Text>
              <Text style={styles.productName} numberOfLines={2}>{product.name}</Text>
              <View style={styles.productMeta}>
                <View style={styles.metaBadge}>
                  <Ionicons name="key-outline" size={12} color="#fff" />
                  <Text style={styles.metaText}>Digital Key</Text>
                </View>
                {product.region && (
                  <View style={styles.metaBadge}>
                    <Ionicons name="globe-outline" size={12} color="#fff" />
                    <Text style={styles.metaText}>{product.region}</Text>
                  </View>
                )}
              </View>
            </View>
          </View>
        </LinearGradient>

        <ScrollView 
          style={styles.content}
          contentContainerStyle={styles.contentContainer}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#06b6d4" colors={['#06b6d4']} />}
        >
          {/* Seller Card */}
          <View style={styles.sellerCard}>
            <View style={styles.sellerHeader}>
              {(seller.shop_avatar_url || seller.avatar_url) ? (
                <Image source={{ uri: seller.shop_avatar_url || seller.avatar_url }} style={styles.sellerAvatarImage} cachePolicy="memory-disk" />
              ) : (
                <View style={styles.sellerAvatar}>
                  <Text style={styles.sellerInitial}>
                    {(seller.shop_name || seller.full_name || 'S')[0].toUpperCase()}
                  </Text>
                </View>
              )}
              <View style={styles.sellerInfo}>
                <Text style={styles.sellerName}>{seller.shop_name || seller.full_name || 'Anonymous Seller'}</Text>
                <View style={styles.sellerStats}>
                  <View style={styles.statBadge}>
                    <Ionicons name="star" size={14} color="#fbbf24" />
                    <Text style={styles.statText}>
                      {(listing.seller_rating || 0).toFixed(1)}
                    </Text>
                  </View>
                  <View style={styles.statBadge}>
                    <Ionicons name="bag-check-outline" size={14} color="#10b981" />
                    <Text style={styles.statText}>
                      {listing.seller_sales || 0} sales
                    </Text>
                  </View>
                </View>
              </View>

            </View>

            <View style={styles.sellerDivider} />

            {/* Seller Trust Indicators */}
            <View style={styles.trustIndicators}>
              <View style={styles.trustItem}>
                <Ionicons name="shield-checkmark" size={18} color="#10b981" />
                <Text style={styles.trustText}>Verified Seller</Text>
              </View>
              <View style={styles.trustItem}>
                <Ionicons name="flash" size={18} color="#fbbf24" />
                <Text style={styles.trustText}>Fast Delivery</Text>
              </View>
              <View style={styles.trustItem}>
                <Ionicons name="refresh-circle" size={18} color="#06b6d4" />
                <Text style={styles.trustText}>Money-back</Text>
              </View>
            </View>
          </View>

          {/* Price Card */}
          <View style={styles.priceCard}>
            <View style={styles.priceRow}>
              <View>
                <Text style={styles.priceLabel}>Price per key</Text>
                <View style={styles.priceContainer}>
                  <Text style={styles.price}>{formatPrice(listing.price, currency)}</Text>
                  {discount > 0 && (
                    <>
                      <Text style={styles.originalPrice}>
                        {formatPrice(listing.original_price, currency)}
                      </Text>
                      <View style={styles.discountBadge}>
                        <Text style={styles.discountText}>-{discount}%</Text>
                      </View>
                    </>
                  )}
                </View>
              </View>
              
              {/* Quantity Selector */}
              <View style={styles.quantityContainer}>
                <Text style={styles.quantityLabel}>Qty</Text>
                <View style={styles.quantitySelector}>
                  <TouchableOpacity 
                    style={styles.quantityButton}
                    onPress={() => setQuantity(q => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                  >
                    <Ionicons name="remove" size={20} color={quantity <= 1 ? '#6b7280' : '#fff'} />
                  </TouchableOpacity>
                  <Text style={styles.quantityValue}>{quantity}</Text>
                  <TouchableOpacity 
                    style={styles.quantityButton}
                    onPress={() => setQuantity(q => Math.min(listing.quantity, q + 1))}
                    disabled={quantity >= listing.quantity}
                  >
                    <Ionicons name="add" size={20} color={quantity >= listing.quantity ? '#6b7280' : '#fff'} />
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Total */}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total</Text>
              <Text style={styles.totalPrice}>{formatPrice(listing.price * quantity, currency)}</Text>
            </View>

            {/* Stock Info */}
            <View style={styles.stockInfo}>
              <Ionicons name="cube-outline" size={16} color="#10b981" />
              <Text style={styles.stockText}>
                {listing.quantity} keys available
              </Text>
            </View>
          </View>

          {/* Description */}
          {listing.description && (
            <View style={styles.descriptionCard}>
              <Text style={styles.sectionTitle}>Description</Text>
              <Text style={styles.descriptionText}>{listing.description}</Text>
            </View>
          )}

          {/* Product Details */}
          <View style={styles.detailsCard}>
            <Text style={styles.sectionTitle}>Product Details</Text>
            
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Platform</Text>
              <Text style={styles.detailValue}>{product.platform}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Category</Text>
              <Text style={styles.detailValue}>{product.category}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Region</Text>
              <Text style={styles.detailValue}>{listing.region || 'Global'}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Duration</Text>
              <Text style={styles.detailValue}>{formatDuration(listing.duration)}</Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Delivery</Text>
              <Text style={styles.detailValue}>Instant (Digital Key)</Text>
            </View>
          </View>

          {/* How It Works */}
          <View style={styles.howItWorksCard}>
            <Text style={styles.sectionTitle}>How It Works</Text>
            
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>1</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Complete Purchase</Text>
                <Text style={styles.stepDescription}>Pay securely via Stripe or ABA Pay</Text>
              </View>
            </View>
            
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>2</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Receive Key</Text>
                <Text style={styles.stepDescription}>Get your subscription key instantly</Text>
              </View>
            </View>
            
            <View style={styles.stepRow}>
              <View style={styles.stepNumber}>
                <Text style={styles.stepNumberText}>3</Text>
              </View>
              <View style={styles.stepContent}>
                <Text style={styles.stepTitle}>Redeem & Enjoy</Text>
                <Text style={styles.stepDescription}>Activate on {product.platform} and start using</Text>
              </View>
            </View>
          </View>

          {/* Buyer Protection */}
          <View style={styles.protectionCard}>
            <View style={styles.protectionHeader}>
              <Ionicons name="shield-checkmark" size={24} color="#10b981" />
              <Text style={styles.protectionTitle}>Buyer Protection</Text>
            </View>
            <Text style={styles.protectionText}>
              Your purchase is protected. If the key doesn't work, you'll get a full refund within 72 hours.
            </Text>
          </View>

          <View style={{ height: 120 }} />
        </ScrollView>

        {/* Bottom Action Bar */}
        <View style={[styles.actionBar, { paddingBottom: insets.bottom + 16 }]}>
          <TouchableOpacity 
            style={styles.addToCartButton}
            onPress={handleAddToCart}
            disabled={addingToCart}
          >
            {addingToCart ? (
              <ActivityIndicator size="small" color="#06b6d4" />
            ) : (
              <Ionicons name="cart-outline" size={24} color="#06b6d4" />
            )}
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.buyNowButton}
            onPress={handleBuyNow}
            disabled={addingToCart}
          >
            <Text style={styles.buyNowText}>Buy Now</Text>
            <Text style={styles.buyNowPrice}>{formatPrice(listing.price * quantity, currency)}</Text>
          </TouchableOpacity>
        </View>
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
    paddingBottom: 24,
    paddingHorizontal: 16,
  },
  navRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
  },
  navRight: {
    flexDirection: 'row',
    gap: 8,
  },
  navButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  productHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  productIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 24,
    backgroundColor: 'rgba(255,255,255,0.2)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
    overflow: 'hidden',
  },
  productLogoImage: {
    width: 100,
    height: 100,
    borderRadius: 24,
  },
  productInfo: {
    flex: 1,
  },
  productPlatform: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  productName: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
    marginTop: 4,
    lineHeight: 26,
  },
  productMeta: {
    flexDirection: 'row',
    marginTop: 10,
    gap: 8,
  },
  metaBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    gap: 4,
  },
  metaText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '500',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  sellerCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  sellerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sellerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  sellerAvatarImage: {
    width: 48,
    height: 48,
    borderRadius: 24,
    marginRight: 12,
  },
  sellerInitial: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  sellerInfo: {
    flex: 1,
  },
  sellerName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  sellerStats: {
    flexDirection: 'row',
    marginTop: 4,
    gap: 12,
  },
  statBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    color: '#9ca3af',
    fontSize: 12,
  },
  viewSellerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  viewSellerText: {
    color: '#06b6d4',
    fontSize: 14,
    fontWeight: '600',
  },
  sellerDivider: {
    height: 1,
    backgroundColor: '#2a2a2a',
    marginVertical: 12,
  },
  trustIndicators: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  trustText: {
    color: '#9ca3af',
    fontSize: 12,
  },
  priceCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  priceLabel: {
    color: '#6b7280',
    fontSize: 12,
    marginBottom: 4,
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  price: {
    color: '#10b981',
    fontSize: 18,
    fontWeight: '700',
  },
  originalPrice: {
    color: '#6b7280',
    fontSize: 16,
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: 'rgba(239, 68, 68, 0.2)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  discountText: {
    color: '#ef4444',
    fontSize: 12,
    fontWeight: '700',
  },
  quantityContainer: {
    alignItems: 'flex-end',
  },
  quantityLabel: {
    color: '#6b7280',
    fontSize: 12,
    marginBottom: 4,
  },
  quantitySelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 4,
  },
  quantityButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#374151',
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityValue: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    paddingHorizontal: 16,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#2a2a2a',
  },
  totalLabel: {
    color: '#9ca3af',
    fontSize: 16,
  },
  totalPrice: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },
  stockInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
  },
  stockText: {
    color: '#10b981',
    fontSize: 12,
  },
  descriptionCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  sectionTitle: {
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
  detailsCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
  },
  detailLabel: {
    color: '#6b7280',
    fontSize: 14,
  },
  detailValue: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  howItWorksCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  stepNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#06b6d4',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  stepNumberText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  stepDescription: {
    color: '#6b7280',
    fontSize: 12,
    marginTop: 2,
  },
  protectionCard: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
  },
  protectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  protectionTitle: {
    color: '#10b981',
    fontSize: 16,
    fontWeight: '600',
  },
  protectionText: {
    color: '#9ca3af',
    fontSize: 12,
    lineHeight: 20,
  },
  actionBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: '#111',
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    paddingHorizontal: 16,
    paddingTop: 16,
    gap: 12,
  },
  addToCartButton: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
    borderWidth: 2,
    borderColor: '#06b6d4',
    borderRadius: 12,
  },
  addToCartText: {
    color: '#06b6d4',
    fontSize: 14,
    fontWeight: '700',
  },
  buyNowButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10b981',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  buyNowText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
  },
  buyNowPrice: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    fontWeight: '600',
  },
});
