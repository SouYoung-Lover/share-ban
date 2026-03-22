import React, { useState, useEffect, useCallback, memo } from 'react';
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
import { getCart, updateCartItem, removeFromCart, clearCart } from '../services/api';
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

// Cart Item Component
const CartItem = memo(({ item, onUpdateQuantity, onRemove }) => {
  const product = item.listing?.product;
  const seller = item.listing?.seller;
  const listing = item.listing;
  const colors = getColorsForProduct(product);
  const icon = CATEGORY_ICONS[product?.category] || 'cube';
  const price = item.listing?.price || 0;
  const totalPrice = price * item.quantity;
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

  const displayName = listing?.duration 
    ? `${product?.name} + ${formatDuration(listing.duration)}`
    : product?.name || 'Unknown Product';

  const regionDisplay = formatRegion(listing?.region);

  return (
    <View style={styles.cartCard}>
      <Text style={styles.sellerLabel}>SELLER: {seller?.shop_name || seller?.full_name || 'Unknown'}</Text>
      <View style={styles.productRow}>
        <View style={styles.productImage}>
          {product?.image_url ? (
            <Image source={{ uri: product.image_url }} style={styles.imagePlaceholder} contentFit="cover" cachePolicy="memory-disk" />
          ) : (
            <LinearGradient colors={colors} style={styles.imagePlaceholder}>
              <Ionicons name={icon} size={32} color="#ffffff" />
            </LinearGradient>
          )}
        </View>
        <View style={styles.productInfo}>
          <View style={styles.productHeader}>
            <Text style={styles.productName} numberOfLines={2}>{displayName}</Text>
            <TouchableOpacity style={styles.removeButton} onPress={() => onRemove(item.id)}>
              <Ionicons name="trash-outline" size={20} color="#ef4444" />
            </TouchableOpacity>
          </View>
          <Text style={styles.productDetails}>
            {product?.platform} • Key • {regionDisplay}
          </Text>
          
          {/* Quantity Controls */}
          <View style={styles.quantityContainer}>
            <TouchableOpacity 
              style={styles.quantityButton}
              onPress={() => item.quantity > 1 && onUpdateQuantity(item.id, item.quantity - 1)}
              disabled={item.quantity <= 1}
            >
              <Ionicons name="remove" size={18} color={item.quantity <= 1 ? "#4b5563" : "#999"} />
            </TouchableOpacity>
            <Text style={styles.quantityText}>{item.quantity}</Text>
            <TouchableOpacity 
              style={styles.quantityButton}
              onPress={() => {
                const maxStock = listing?.quantity || 1;
                if (item.quantity < maxStock) {
                  onUpdateQuantity(item.id, item.quantity + 1);
                }
              }}
              disabled={item.quantity >= (listing?.quantity || 1)}
            >
              <Ionicons name="add" size={18} color={item.quantity >= (listing?.quantity || 1) ? "#4b5563" : "#999"} />
            </TouchableOpacity>
          </View>
        </View>
      </View>
      <View style={styles.priceRow}>
        <Text style={styles.quantityPrice}>{item.quantity} x {formatPrice(price, currency)}</Text>
        <Text style={styles.totalItemPrice}>{formatPrice(totalPrice, currency)}</Text>
      </View>
    </View>
  );
});



export default function CartScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { currency } = useCurrency();
  const [showContinue, setShowContinue] = useState(true);
  const [lastScrollY, setLastScrollY] = useState(0);
  
  // Data states
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Fetch cart data
  const fetchCart = useCallback(async () => {
    setLoading(true);
    const { data, error } = await getCart();
    if (data) {
      const seen = new Set();
      setCartItems(data.filter(item => seen.has(item.id) ? false : seen.add(item.id)));
    } else {
      setCartItems([]);
    }
    setLoading(false);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchCart();
    setRefreshing(false);
  }, [fetchCart]);

  // Refresh cart when screen is focused
  useFocusEffect(
    useCallback(() => {
      fetchCart();
    }, [fetchCart])
  );

  // Calculate total
  const totalPrice = cartItems.reduce((sum, item) => {
    const price = item.listing?.price || 0;
    return sum + (price * item.quantity);
  }, 0);

  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Handle quantity update
  const handleUpdateQuantity = useCallback(async (cartItemId, newQuantity) => {
    setUpdating(true);
    const { error } = await updateCartItem(cartItemId, newQuantity);
    if (!error) {
      setCartItems(prev => 
        prev.map(item => 
          item.id === cartItemId ? { ...item, quantity: newQuantity } : item
        )
      );
    }
    setUpdating(false);
  }, []);

  // Handle remove item
  const handleRemove = useCallback(async (cartItemId) => {
    Alert.alert(
      'Remove Item',
      'Are you sure you want to remove this item from your cart?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Remove', 
          style: 'destructive',
          onPress: async () => {
            setUpdating(true);
            const { error } = await removeFromCart(cartItemId);
            if (!error) {
              setCartItems(prev => prev.filter(item => item.id !== cartItemId));
            }
            setUpdating(false);
          }
        },
      ]
    );
  }, []);

  // Handle clear cart
  const handleClearCart = useCallback(async () => {
    Alert.alert(
      'Clear Cart',
      'Are you sure you want to remove all items from your cart?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Clear All', 
          style: 'destructive',
          onPress: async () => {
            setUpdating(true);
            const { error } = await clearCart();
            if (!error) {
              setCartItems([]);
            }
            setUpdating(false);
          }
        },
      ]
    );
  }, []);

  // Handle checkout - Navigate to CheckoutScreen
  const handleCheckout = useCallback(() => {
    if (!cartItems || cartItems.length === 0) {
      Alert.alert('Cart Empty', 'Add items to cart first');
      return;
    }
    
    // Navigate to checkout screen
    navigation.navigate('Checkout');
  }, [cartItems, navigation]);

  // Handle scroll for continue button visibility
  const handleScroll = (event) => {
    const currentScrollY = event.nativeEvent.contentOffset.y;
    if (currentScrollY > lastScrollY && currentScrollY > 50) {
      setShowContinue(false);
    } else {
      setShowContinue(true);
    }
    setLastScrollY(currentScrollY);
  };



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
            <Text style={styles.headerTitle}>Cart</Text>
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
        
        {/* Header with Progress */}
        <LinearGradient
          colors={['#06b6d4', '#141414']}
          style={[styles.header, { paddingTop: insets.top + 16 }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        >
          <View style={styles.headerRow}>
            <Text style={styles.headerTitle}>Cart</Text>
            {cartItems.length > 0 && (
              <TouchableOpacity onPress={handleClearCart} style={styles.clearButton}>
                <Text style={styles.clearButtonText}>Clear</Text>
              </TouchableOpacity>
            )}
          </View>
          <View style={styles.progressContainer}>
            <View style={styles.progressStepContent}>
              <View style={[styles.progressCircle, styles.progressCircleActive]}>
                <View style={[styles.progressDot, styles.progressDotActive]} />
              </View>
              <Text style={[styles.progressLabel, styles.progressLabelActive]}>Cart</Text>
            </View>
            <View style={styles.progressStepContent}>
              <View style={styles.progressCircle}>
                <View style={styles.progressDot} />
              </View>
              <Text style={styles.progressLabel}>Checkout</Text>
            </View>
            <View style={styles.progressStepContent}>
              <View style={styles.progressCircle}>
                <View style={styles.progressDot} />
              </View>
              <Text style={styles.progressLabel}>Payment</Text>
            </View>
          </View>
        </LinearGradient>

        {updating && (
          <View style={styles.updatingOverlay}>
            <ActivityIndicator size="small" color="#06b6d4" />
          </View>
        )}

        <ScrollView 
          style={styles.scrollView} 
          contentContainerStyle={styles.scrollContent}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#06b6d4" colors={['#06b6d4']} />}
        >
          {/* Empty Cart State */}
          {cartItems.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="cart-outline" size={80} color="#6b7280" />
              <Text style={styles.emptyTitle}>Your cart is empty</Text>
              <Text style={styles.emptySubtitle}>
                Browse our products and add items to your cart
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
              {/* Cart Summary */}
              <View style={styles.cartSummary}>
                <Text style={styles.cartSummaryText}>
                  {itemCount} item{itemCount !== 1 ? 's' : ''} in your cart
                </Text>
              </View>

              {/* Cart Items */}
              {cartItems.map((item) => (
                <CartItem 
                  key={item.id} 
                  item={item} 
                  onUpdateQuantity={handleUpdateQuantity}
                  onRemove={handleRemove}
                />
              ))}
            </>
          )}

          {/* Bottom Padding */}
          <View style={styles.bottomPadding} />
        </ScrollView>

        {/* Fixed Continue Button */}
        {showContinue && cartItems.length > 0 && (
          <View style={[styles.continueContainer, { paddingBottom: insets.bottom + 16 }]}>
            <TouchableOpacity 
              style={styles.continueButton} 
              activeOpacity={0.8}
              onPress={handleCheckout}
            >
              <Text style={styles.continueText}>Continue to Payment</Text>
              <Text style={styles.continuePrice}>{formatPrice(totalPrice, currency)}</Text>
            </TouchableOpacity>
          </View>
        )}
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
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
  },
  clearButton: {
    position: 'absolute',
    right: 0,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  clearButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
  },
  progressStepContent: {
    alignItems: 'center',
    width: 64,
  },
  progressCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressCircleActive: {
    backgroundColor: '#06b6d4',
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.5)',
  },
  progressDotActive: {
    backgroundColor: '#ffffff',
  },
  progressLabel: {
    color: 'rgba(255, 255, 255, 0.5)',
    fontSize: 11,
    marginTop: 4,
  },
  progressLabelActive: {
    color: '#ffffff',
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
  // Cart summary
  cartSummary: {
    marginBottom: 16,
  },
  cartSummaryText: {
    fontSize: 14,
    color: '#6b7280',
  },
  // Cart items
  cartCard: {
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
  },
  sellerLabel: {
    fontSize: 10,
    color: '#4b5563',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  productRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  productImage: {
    width: 80,
    height: 100,
    borderRadius: 8,
    overflow: 'hidden',
    marginRight: 12,
  },
  imagePlaceholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productInfo: {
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
  productDetails: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 4,
    marginBottom: 12,
  },
  quantityContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 8,
  },
  quantityButton: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    minWidth: 32,
    textAlign: 'center',
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  quantityPrice: {
    fontSize: 14,
    color: '#9ca3af',
  },
  totalItemPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  // Suggested products
  suggestedSection: {
    marginTop: 16,
  },
  suggestedTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 16,
  },
  suggestedGrid: {
    gap: 12,
  },
  productCard: {
    width: 140,
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    overflow: 'hidden',
  },
  productCardImage: {
    height: 100,
    backgroundColor: '#1e1e1e',
  },
  productCardGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productCardContent: {
    padding: 12,
  },
  productCardName: {
    fontSize: 12,
    color: '#d1d5db',
    minHeight: 32,
    marginBottom: 4,
  },
  productCardPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#06b6d4',
  },
  bottomPadding: {
    height: 120,
  },
  continueContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 24,
    backgroundColor: 'rgba(20, 20, 20, 0.95)',
    paddingTop: 12,
  },
  continueButton: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#06b6d4',
    height: 56,
    borderRadius: 12,
    paddingHorizontal: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  continueText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  continuePrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
});
