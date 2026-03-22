import React, { useState, useCallback, memo } from 'react';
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
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import AnimatedScreen from '../components/AnimatedScreen';
import { getWishlist, removeFromWishlist } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { formatPrice } from '../utils/currency';

// Platform colors
const PLATFORM_COLORS = {
  'Netflix': ['#e50914', '#b20710'],
  'Spotify': ['#1db954', '#191414'],
  'Disney+': ['#0063e5', '#032541'],
  'Xbox': ['#107c10', '#0e6b0e'],
  'PlayStation': ['#003791', '#00246a'],
  'Steam': ['#1b2838', '#171a21'],
  'ChatGPT': ['#10a37f', '#0d8a6c'],
  'Notion': ['#000000', '#1a1a1a'],
  'Apple': ['#ec4899', '#ef4444'],
  'YouTube': ['#ff0000', '#cc0000'],
};

const CATEGORY_COLORS = {
  'gaming': ['#10b981', '#059669'],
  'vod': ['#ef4444', '#dc2626'],
  'ai': ['#8b5cf6', '#7c3aed'],
  'music': ['#ec4899', '#db2777'],
};

const CATEGORY_ICONS = {
  'gaming': 'game-controller',
  'vod': 'tv',
  'ai': 'sparkles',
  'music': 'musical-notes',
};

const getColorsForProduct = (product) => {
  if (!product) return ['#6b7280', '#4b5563'];
  return PLATFORM_COLORS[product.platform] || CATEGORY_COLORS[product.category] || ['#6b7280', '#4b5563'];
};

// Wishlist Item Card (List View)
const WishlistItemCard = memo(({ item, onRemove, onViewProduct, onAddToCart }) => {
  const product = item.product;
  const colors = getColorsForProduct(product);
  const icon = CATEGORY_ICONS[product?.category] || 'cube';
  const { currency } = useCurrency();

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

  const formatRegion = (region) => {
    const regionMap = {
      'global': 'Global',
      'cambodia': 'Cambodia',
      'us': 'US',
      'eu': 'EU',
      'uk': 'UK',
      'asia': 'Asia',
      'other': 'Other'
    };
    return regionMap[region] || region?.toUpperCase() || 'Global';
  };

  const displayName = item.duration 
    ? `${product?.name || 'Unknown Product'} + ${formatDuration(item.duration)}`
    : product?.name || 'Unknown Product';

  const displayRegion = formatRegion(item.region);

  return (
    <View style={styles.itemCard}>
      <View style={styles.itemRow}>
        <TouchableOpacity 
          style={styles.productImage}
          onPress={() => onViewProduct(item)}
        >
          {product?.image_url ? (
            <Image source={{ uri: product.image_url }} style={styles.imagePlaceholder} contentFit="cover" cachePolicy="memory-disk" />
          ) : (
            <LinearGradient colors={colors} style={styles.imagePlaceholder}>
              <Ionicons name={icon} size={36} color="#ffffff" />
            </LinearGradient>
          )}
        </TouchableOpacity>
        <View style={styles.productDetails}>
          <View style={styles.productHeader}>
            <TouchableOpacity onPress={() => onViewProduct(item)} style={{flex: 1}}>
              <Text style={styles.productName} numberOfLines={2}>
                {displayName}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.removeButton}
              onPress={() => onRemove(item)}
            >
              <Ionicons name="heart" size={22} color="#ef4444" />
            </TouchableOpacity>
          </View>
          <Text style={styles.productInfo}>
            {product?.platform} • Key • {displayRegion}
          </Text>
        </View>
      </View>
      <View style={styles.actionButtons}>
        <TouchableOpacity 
          style={styles.addToCartButton} 
          activeOpacity={0.8}
          onPress={() => onAddToCart(item)}
        >
          <Ionicons name="cart-outline" size={18} color="#ffffff" />
          <Text style={styles.addToCartText}>Add to Cart</Text>
        </TouchableOpacity>
        <View style={styles.priceContainer}>
          {item.cheapestPrice !== null ? (
            <Text style={styles.priceText}>{formatPrice(item.cheapestPrice, currency)}</Text>
          ) : (
            <Text style={styles.unavailableText}>No offers</Text>
          )}
        </View>
      </View>
    </View>
  );
});

// Wishlist Item Card (Grid View)
const WishlistGridCard = memo(({ item, onRemove, onViewProduct, onAddToCart }) => {
  const product = item.product;
  const colors = getColorsForProduct(product);
  const icon = CATEGORY_ICONS[product?.category] || 'cube';
  const { currency } = useCurrency();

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

  const displayName = item.duration 
    ? `${product?.name || 'Unknown Product'} + ${formatDuration(item.duration)}`
    : product?.name || 'Unknown Product';

  return (
    <View style={styles.gridCard}>
      <TouchableOpacity 
        style={styles.gridImageContainer}
        onPress={() => onViewProduct(item)}
      >
        {product?.image_url ? (
          <Image source={{ uri: product.image_url }} style={styles.gridImageGradient} contentFit="cover" cachePolicy="memory-disk" />
        ) : (
          <LinearGradient colors={colors} style={styles.gridImageGradient}>
            <Ionicons name={icon} size={36} color="#ffffff" />
          </LinearGradient>
        )}
        <TouchableOpacity 
          style={styles.gridRemoveButton}
          onPress={() => onRemove(item)}
        >
          <Ionicons name="heart" size={18} color="#ef4444" />
        </TouchableOpacity>
      </TouchableOpacity>
      <View style={styles.gridProductDetails}>
        <Text style={styles.gridProductName} numberOfLines={2}>
          {displayName}
        </Text>
        <Text style={styles.gridProductInfo} numberOfLines={1}>
          {product?.platform} • Key
        </Text>
        <View style={styles.gridActionRow}>
          <TouchableOpacity 
            style={styles.gridCartButton}
            onPress={() => onAddToCart(item)}
          >
            <Ionicons name="cart-outline" size={16} color="#ffffff" />
          </TouchableOpacity>
          {item.cheapestPrice !== null ? (
            <Text style={styles.gridPrice}>{formatPrice(item.cheapestPrice, currency)}</Text>
          ) : (
            <Text style={styles.gridUnavailable}>N/A</Text>
          )}
        </View>
      </View>
    </View>
  );
});

export default function WishlistScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [viewMode, setViewMode] = useState('list');
  
  // Data states
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch wishlist data
  const fetchWishlist = useCallback(async () => {
    setLoading(true);
    const { data, error } = await getWishlist();
    if (data) {
      setWishlistItems(data);
    } else {
      setWishlistItems([]);
    }
    setLoading(false);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchWishlist();
    setRefreshing(false);
  }, [fetchWishlist]);

  // Refresh wishlist when screen is focused
  useFocusEffect(
    useCallback(() => {
      fetchWishlist();
    }, [fetchWishlist])
  );

  // Handle remove from wishlist
  const handleRemove = useCallback(async (item) => {
    // Format display name for alert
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

    const displayName = item.duration 
      ? `${item.product?.name} + ${formatDuration(item.duration)}`
      : item.product?.name;

    Alert.alert(
      'Remove from Wishlist',
      `Are you sure you want to remove "${displayName}" from your wishlist?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            setRemoving(true);
            const { error } = await removeFromWishlist(
              item.product.id,
              item.region,
              item.duration
            );
            if (!error) {
              // Remove only the exact variant match
              setWishlistItems(prev => 
                prev.filter(w => !(
                  w.product?.id === item.product.id &&
                  w.region === item.region &&
                  w.duration === item.duration
                ))
              );
            }
            setRemoving(false);
          }
        },
      ]
    );
  }, []);

  // Navigate to product detail
  const handleViewProduct = useCallback((item) => {
    // Format display name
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

    const displayName = item.duration 
      ? `${item.product?.name} + ${formatDuration(item.duration)}`
      : item.product?.name;

    navigation.navigate('ProductDetail', { 
      productId: item.product.id,
      region: item.region,
      duration: item.duration,
      displayName
    });
  }, [navigation]);

  // Add to cart (quick add for first available offer)
  const handleAddToCart = useCallback(async (item) => {
    // TODO: Implement cart functionality
    // For now, show alert and navigate to product detail
    Alert.alert(
      'Add to Cart',
      'Please select an offer from the product detail page',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'View Offers', onPress: () => handleViewProduct(item) }
      ]
    );
  }, [handleViewProduct]);

  if (loading) {
    return (
      <AnimatedScreen>
        <View style={styles.container}>
          <StatusBar barStyle="light-content" />
          <LinearGradient
            colors={['#06b6d4', '#141414']}
            style={[styles.header, { paddingTop: insets.top + 16 }]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
          >
            <Text style={styles.headerTitle}>Wishlist</Text>
          </LinearGradient>
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#06b6d4" />
          </View>
        </View>
      </AnimatedScreen>
    );
  }

  return (
    <AnimatedScreen>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        
        {/* Header */}
        <LinearGradient
          colors={['#06b6d4', '#141414']}
          style={[styles.header, { paddingTop: insets.top + 16 }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        >
          <Text style={styles.headerTitle}>Wishlist</Text>
        </LinearGradient>

        {removing && (
          <View style={styles.updatingOverlay}>
            <ActivityIndicator size="small" color="#06b6d4" />
          </View>
        )}

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#06b6d4" colors={['#06b6d4']} />}
        >
          {/* Empty State */}
          {wishlistItems.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="heart-outline" size={80} color="#6b7280" />
              <Text style={styles.emptyTitle}>Your wishlist is empty</Text>
              <Text style={styles.emptySubtitle}>
                Save products you like by tapping the heart icon
              </Text>
              <TouchableOpacity 
                style={styles.browseButton}
                onPress={() => navigation.navigate('Main', { screen: 'Search' })}
              >
                <Text style={styles.browseButtonText}>Browse Products</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <>
              {/* Items Count & View Toggle */}
              <View style={styles.countRow}>
                <Text style={styles.itemsCount}>{wishlistItems.length} ITEMS</Text>
                <TouchableOpacity 
                  style={styles.gridToggle}
                  onPress={() => setViewMode(viewMode === 'list' ? 'grid' : 'list')}
                >
                  <Ionicons 
                    name={viewMode === 'list' ? "grid" : "list"} 
                    size={20} 
                    color="#999" 
                  />
                </TouchableOpacity>
              </View>

              {/* Wishlist Items */}
              {viewMode === 'list' ? (
                wishlistItems.map((item) => (
                  <WishlistItemCard
                    key={item.id}
                    item={item}
                    onRemove={handleRemove}
                    onViewProduct={handleViewProduct}
                    onAddToCart={handleAddToCart}
                  />
                ))
              ) : (
                <View style={styles.gridContainer}>
                  {wishlistItems.map((item) => (
                    <WishlistGridCard
                      key={item.id}
                      item={item}
                      onRemove={handleRemove}
                      onViewProduct={handleViewProduct}
                      onAddToCart={handleAddToCart}
                    />
                  ))}
                </View>
              )}
            </>
          )}

          {/* Bottom Padding */}
          <View style={styles.bottomPadding} />
        </ScrollView>
      </View>
    </AnimatedScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#141414',
  },
  header: {
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  updatingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 100,
    backgroundColor: 'rgba(20, 20, 20, 0.9)',
    paddingVertical: 8,
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
  },
  // Empty state
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#d1d5db',
    marginTop: 16,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
    paddingHorizontal: 32,
  },
  browseButton: {
    marginTop: 24,
    paddingHorizontal: 32,
    paddingVertical: 14,
    backgroundColor: '#06b6d4',
    borderRadius: 12,
  },
  browseButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  // Count row
  countRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  itemsCount: {
    fontSize: 14,
    color: '#9ca3af',
    fontWeight: '500',
    letterSpacing: 0.5,
  },
  gridToggle: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: '#1e1e1e',
  },
  // List View
  itemCard: {
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  itemRow: {
    flexDirection: 'row',
  },
  productImage: {
    width: 96,
    height: 120,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 16,
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productDetails: {
    flex: 1,
  },
  productHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    flex: 1,
    marginRight: 8,
  },
  removeButton: {
    padding: 4,
  },
  productInfo: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
  },
  actionButtons: {
    marginTop: 16,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  addToCartButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#06b6d4',
    borderRadius: 12,
    height: 48,
    gap: 6,
  },
  addToCartText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  priceContainer: {
    minWidth: 80,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  priceText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  unavailableText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9ca3af',
  },
  // Grid View
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  gridCard: {
    width: '47%',
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  gridImageContainer: {
    width: '100%',
    height: 140,
    position: 'relative',
  },
  gridImageGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridRemoveButton: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#ffffff',
    borderRadius: 16,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  gridProductDetails: {
    padding: 12,
  },
  gridProductName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  gridProductInfo: {
    fontSize: 11,
    color: '#6b7280',
    marginBottom: 12,
  },
  gridActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  gridCartButton: {
    backgroundColor: '#06b6d4',
    borderRadius: 8,
    width: 32,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  gridPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  gridUnavailable: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9ca3af',
  },
  bottomPadding: {
    height: 80,
  },
});
