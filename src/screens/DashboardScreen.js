import React, { useState, useEffect, useRef, useCallback, useMemo, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  Dimensions,
  FlatList,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AnimatedScreen from '../components/AnimatedScreen';
import { useCurrency } from '../context/CurrencyContext';
import { formatPrice } from '../utils/currency';
import {
  getCarouselAds,
  getDiscoverCategories,
  getSubscriptionDeals,
  getProductsByCategory,
  addToCart,
} from '../services/api';

const { width: screenWidth } = Dimensions.get('window');

// Category icon mapping
const CATEGORY_ICONS = {
  gaming: 'game-controller',
  vod: 'tv',
  ai: 'sparkles',
  music: 'musical-notes',
};

// Category color mapping for product cards
const CATEGORY_COLORS = {
  gaming: ['#16a34a', '#166534'],
  vod: ['#dc2626', '#7f1d1d'],
  ai: ['#6366f1', '#4338ca'],
  music: ['#22c55e', '#15803d'],
};

// Platform-specific colors
const PLATFORM_COLORS = {
  'Netflix': ['#dc2626', '#000000'],
  'Disney+': ['#2563eb', '#9333ea'],
  'HBO': ['#9333ea', '#581c87'],
  'Amazon': ['#0891b2', '#164e63'],
  'Hulu': ['#22c55e', '#16a34a'],
  'Xbox': ['#16a34a', '#166534'],
  'PlayStation': ['#1d4ed8', '#312e81'],
  'Nintendo': ['#dc2626', '#b91c1c'],
  'EA': ['#ef4444', '#b91c1c'],
  'Ubisoft': ['#3b82f6', '#1d4ed8'],
  'OpenAI': ['#10b981', '#059669'],
  'Anthropic': ['#d97706', '#92400e'],
  'Midjourney': ['#8b5cf6', '#6d28d9'],
  'GitHub': ['#374151', '#111827'],
  'Notion': ['#000000', '#1a1a1a'],
  'Spotify': ['#22c55e', '#15803d'],
  'Apple': ['#ec4899', '#ef4444'],
  'YouTube': ['#ef4444', '#b91c1c'],
  'Tidal': ['#000000', '#1a1a1a'],
  'Deezer': ['#ff0092', '#a855f7'],
};

const getColorsForProduct = (product) => {
  if (!product) return ['#6b7280', '#4b5563'];
  return PLATFORM_COLORS[product.platform] || CATEGORY_COLORS[product.category] || ['#6b7280', '#4b5563'];
};

// Section Header Component - Moved outside to prevent re-renders
const SectionHeader = memo(({ title }) => {
  return (
    <View style={styles.sectionHeader}>
      <Text style={styles.sectionTitle}>{title}</Text>
    </View>
  );
});

// Carousel FlatList - Extracted to prevent re-renders when activeSlide changes
const CarouselList = memo(React.forwardRef(({ data, onScrollEnd, renderItem, getItemLayout }, ref) => (
  <FlatList
    ref={ref}
    data={data}
    horizontal
    pagingEnabled
    showsHorizontalScrollIndicator={false}
    nestedScrollEnabled={true}
    scrollEventThrottle={16}
    removeClippedSubviews={false}
    onMomentumScrollEnd={onScrollEnd}
    getItemLayout={getItemLayout}
    renderItem={renderItem}
    keyExtractor={(item) => item.id.toString()}
  />
)));

// Product Card Component - Moved outside and memoized
const ProductCard = memo(({ product, onPress, onCartPress }) => {
  const colors = getColorsForProduct(product);
  const icon = CATEGORY_ICONS[product.category] || 'cube';
  const { currency } = useCurrency();
  
  // Format region for display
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
  
  // Use regionDisplay from API if available, otherwise format from region
  const displayRegion = product.regionDisplay || (product.region ? formatRegion(product.region) : 'Global');
  // Use displayName from API if available (includes duration), otherwise just name
  const displayName = product.displayName || product.name;
  
  return (
    <View style={styles.productCard}>
      <TouchableOpacity 
        activeOpacity={0.8}
        onPress={() => onPress(product)}
      >
        <View style={styles.productImageContainer}>
          {product.image_url ? (
            <Image source={{ uri: product.image_url }} style={styles.productImageGradient} contentFit="cover" cachePolicy="memory-disk" transition={200} />
          ) : (
            <LinearGradient colors={colors} style={styles.productImageGradient}>
              <Ionicons name={icon} size={40} color="#ffffff" />
            </LinearGradient>
          )}
        </View>
      </TouchableOpacity>
      <TouchableOpacity 
        style={styles.cartButton}
        onPress={() => onCartPress(product)}
      >
        <Ionicons name="cart-outline" size={20} color="#ffffff" />
      </TouchableOpacity>
      <TouchableOpacity onPress={() => onPress(product)}>
        <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">
          {displayName}
        </Text>
        <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">
          {product.platform} • Key • {displayRegion}
        </Text>
        <Text style={styles.productPrice}>
          {product.minPrice ? formatPrice(product.minPrice, currency) : 'No offers'}
        </Text>
      </TouchableOpacity>
    </View>
  );
});

// Category Products Section - Moved outside and memoized
const CategoryProductsSection = memo(({ title, products, onProductPress, onCartPress }) => {
  if (!products || products.length === 0) return null;
  
  return (
    <View style={styles.section}>
      <SectionHeader title={title} />
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false} 
        bounces={false} 
        overScrollMode="never" 
        decelerationRate="fast" 
        removeClippedSubviews={false}
        style={styles.horizontalScroll} 
        contentContainerStyle={{ paddingRight: 24 }}
      >
        {products.map((product) => (
          <ProductCard key={product.virtualId || product.id} product={product} onPress={onProductPress} onCartPress={onCartPress} />
        ))}
      </ScrollView>
    </View>
  );
});

// Subscription Deal Banner - Moved outside and memoized
const SubscriptionDealBanner = memo(({ deal }) => {
  const colors = deal.gradient_colors || ['#06b6d4', '#2563eb'];
  
  return (
    <View style={styles.section}>
      <LinearGradient
        colors={colors}
        style={styles.promoBanner}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
      >
        <Ionicons name={deal.icon || 'sparkles'} size={48} color="#ffffff" />
        <Text style={styles.promoTitle}>{deal.title}</Text>
        <Text style={styles.promoDescription}>{deal.description}</Text>
        <TouchableOpacity style={styles.promoButton}>
          <Text style={styles.promoButtonText}>{deal.cta_text || 'Shop Now'}</Text>
        </TouchableOpacity>
      </LinearGradient>
    </View>
  );
});

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const carouselRef = useRef(null);
  const activeSlideRef = useRef(0); // Use ref to track slide without re-renders
  const mainScrollRef = useRef(null);
  const scrollPositionRef = useRef(0); // Track scroll position
  const lastFetchTime = useRef(0); // Track last fetch time to avoid over-refetching

  // Data states
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [carouselAds, setCarouselAds] = useState([]);
  const [discoverCategories, setDiscoverCategories] = useState([]);
  const [subscriptionDeals, setSubscriptionDeals] = useState([]);
  const [productsByCategory, setProductsByCategory] = useState({
    gaming: [],
    vod: [],
    ai: [],
    music: [],
  });

  // Fetch all data
  // isBackground=true means don't show loading spinner (used on focus refresh)
  const fetchData = useCallback(async (isBackground = false) => {
    try {
      if (!isBackground) setLoading(true);
      // Fetch all data in parallel
      const [carouselRes, categoriesRes, dealsRes, gamingRes, vodRes, aiRes, musicRes] = await Promise.all([
        getCarouselAds(),
        getDiscoverCategories(),
        getSubscriptionDeals(),
        getProductsByCategory('gaming', 10),
        getProductsByCategory('vod', 10),
        getProductsByCategory('ai', 10),
        getProductsByCategory('music', 10),
      ]);

      // Set carousel ads (fallback to default if empty)
      if (carouselRes.data?.length > 0) {
        setCarouselAds(carouselRes.data);
      } else {
        setCarouselAds([
          { id: 1, title: 'CHEAP AS DUCK', subtitle: 'UP TO EVEN', tagline: 'Up to even 98% off!', gradient_colors: ['#06b6d4', '#8b5cf6', '#1e1b4b'] },
          { id: 2, title: 'Ultimate Gaming Access', subtitle: 'GAMING SUBSCRIPTIONS', tagline: 'All Major Platforms', gradient_colors: ['#16a34a', '#166534', '#0f172a'] },
          { id: 3, title: 'Get More Pay Less', subtitle: 'SUBSCRIPTION BUNDLES', tagline: 'Limited Time Offers', gradient_colors: ['#dc2626', '#7f1d1d', '#0f172a'] },
        ]);
      }

      // Set discover categories (fallback to default if empty)
      if (categoriesRes.data?.length > 0) {
        setDiscoverCategories(categoriesRes.data);
      } else {
        setDiscoverCategories([
          { id: 1, category: 'gaming', display_name: 'Games', icon: 'game-controller' },
          { id: 2, category: 'vod', display_name: 'VOD', icon: 'tv' },
          { id: 3, category: 'ai', display_name: 'AI Services', icon: 'sparkles' },
          { id: 4, category: 'music', display_name: 'Music', icon: 'musical-notes' },
        ]);
      }

      // Set subscription deals
      if (dealsRes.data?.length > 0) {
        setSubscriptionDeals(dealsRes.data);
      } else {
        setSubscriptionDeals([{
          id: 1,
          title: 'Subscription Deals!',
          description: 'Save big on your favorite streaming services',
          icon: 'sparkles',
          cta_text: 'Shop Now',
          gradient_colors: ['#06b6d4', '#2563eb'],
        }]);
      }

      // Set products by category
      setProductsByCategory({
        gaming: gamingRes.data || [],
        vod: vodRes.data || [],
        ai: aiRes.data || [],
        music: musicRes.data || [],
      });

      lastFetchTime.current = Date.now();
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      if (!isBackground) setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useFocusEffect(
    useCallback(() => {
      // Silently refresh in background if data is older than 30 seconds
      // (no loading spinner — images stay visible, new data slots in)
      if (Date.now() - lastFetchTime.current > 30 * 1000) {
        fetchData(true);
      }
    }, [fetchData])
  );

  // Pull-to-refresh handler
  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  }, [fetchData]);

  // Auto-scroll carousel - use refs to avoid re-renders
  useEffect(() => {
    if (isPaused || carouselAds.length === 0) return;
    
    const interval = setInterval(() => {
      const nextIndex = (activeSlideRef.current + 1) % carouselAds.length;
      activeSlideRef.current = nextIndex;
      
      // Scroll carousel without triggering state update
      carouselRef.current?.scrollToOffset({ 
        offset: nextIndex * (screenWidth - 48), 
        animated: true 
      });
      
      // Update indicator dots (this won't affect scroll position)
      setActiveSlide(nextIndex);
    }, 5000);
    return () => clearInterval(interval);
  }, [isPaused, carouselAds.length]);

  // Carousel navigation
  const goToPrevSlide = () => {
    const prevIndex = activeSlideRef.current === 0 ? carouselAds.length - 1 : activeSlideRef.current - 1;
    activeSlideRef.current = prevIndex;
    setActiveSlide(prevIndex);
    carouselRef.current?.scrollToOffset({ 
      offset: prevIndex * (screenWidth - 48), 
      animated: true 
    });
  };

  const goToNextSlide = () => {
    const nextIndex = (activeSlideRef.current + 1) % carouselAds.length;
    activeSlideRef.current = nextIndex;
    setActiveSlide(nextIndex);
    carouselRef.current?.scrollToOffset({ 
      offset: nextIndex * (screenWidth - 48), 
      animated: true 
    });
  };
  
  // Handle carousel manual scroll
  const onCarouselScrollEnd = useCallback((e) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / (screenWidth - 48));
    activeSlideRef.current = index;
    setActiveSlide(index);
  }, []);

  // Stable carousel helpers to prevent FlatList remounts
  const renderCarouselItem = useCallback(({ item }) => (
    item.image_url ? (
      <Image
        source={{ uri: item.image_url }}
        style={styles.carouselSlide}
        contentFit="cover"
        cachePolicy="memory-disk"
        transition={200}
      />
    ) : (
      <LinearGradient
        colors={item.gradient_colors || ['#06b6d4', '#8b5cf6', '#1e1b4b']}
        style={styles.carouselSlide}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
      >
        <View style={styles.carouselOverlay}>
          <Text style={styles.carouselTitle}>{item.title}</Text>
          <Text style={styles.carouselTagline}>{item.tagline}</Text>
        </View>
      </LinearGradient>
    )
  ), []);

  const getCarouselItemLayout = useCallback((data, index) => ({
    length: screenWidth - 48,
    offset: (screenWidth - 48) * index,
    index,
  }), []);

  // Memoized product press handler - now receives full product object
  const handleProductPress = useCallback((product) => {
    navigation.navigate('ProductDetail', { 
      productId: product.id,
      region: product.region,
      duration: product.duration,
      displayName: product.displayName
    });
  }, [navigation]);

  // Add cheapest listing to cart when cart icon is pressed on a product card
  const handleCartPress = useCallback(async (product) => {
    const cheapest = product.listings
      ?.filter(l => l.quantity > 0 && l.is_active && !l.deleted_at)
      .sort((a, b) => a.price - b.price)[0];

    if (!cheapest) {
      Alert.alert('No Offers', 'There are no available offers for this product right now.');
      return;
    }

    try {
      const { error } = await addToCart(cheapest.id);
      if (error) {
        Alert.alert('Error', error.message || 'Failed to add to cart');
      } else {
        Alert.alert(
          'Added to Cart! \uD83D\uDED2',
          `${product.displayName || product.name} has been added to your cart.`,
          [
            { text: 'Continue Shopping', style: 'cancel' },
            { text: 'View Cart', onPress: () => navigation.navigate('Main', { screen: 'Cart' }) }
          ]
        );
      }
    } catch (err) {
      Alert.alert('Error', 'Something went wrong');
    }
  }, [navigation]);

  if (loading) {
    return (
      <AnimatedScreen>
        <View style={[styles.container, styles.loadingContainer]}>
          <ActivityIndicator size="large" color="#06b6d4" />
          <Text style={styles.loadingText}>Loading...</Text>
        </View>
      </AnimatedScreen>
    );
  }

  return (
    <AnimatedScreen>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

        <ScrollView 
          ref={mainScrollRef}
          style={styles.scrollView} 
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={false}
          contentContainerStyle={{ paddingTop: insets.top }}
          onScroll={(e) => {
            scrollPositionRef.current = e.nativeEvent.contentOffset.y;
          }}
          scrollEventThrottle={16}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="#06b6d4"
              colors={['#06b6d4']}
              progressViewOffset={insets.top}
            />
          }
        >
          {/* Dark Header Area with Carousel */}
          <LinearGradient
            colors={['#1a1a2e', '#16213e', '#0f0f23']}
            style={styles.headerArea}
          >
            {/* Carousel */}
            <View style={styles.carouselContainer}>
              <CarouselList
                ref={carouselRef}
                data={carouselAds}
                onScrollEnd={onCarouselScrollEnd}
                getItemLayout={getCarouselItemLayout}
                renderItem={renderCarouselItem}
              />
              
              {/* Carousel Controls */}
              <View style={styles.carouselControls}>
                <View style={styles.carouselIndicators}>
                  <TouchableOpacity style={styles.pauseButton} onPress={() => setIsPaused(!isPaused)}>
                    <Ionicons name={isPaused ? "play" : "pause"} size={14} color="#ffffff" />
                  </TouchableOpacity>
                  {carouselAds.map((_, index) => (
                    <View
                      key={index}
                      style={[
                        styles.carouselDot,
                        index === activeSlide ? styles.carouselDotActive : styles.carouselDotInactive
                      ]}
                    />
                  ))}
                </View>
                
                <View style={styles.carouselArrows}>
                  <TouchableOpacity style={styles.arrowButton} onPress={goToPrevSlide}>
                    <Ionicons name="chevron-back" size={20} color="#ffffff" />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.arrowButton} onPress={goToNextSlide}>
                    <Ionicons name="chevron-forward" size={20} color="#ffffff" />
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </LinearGradient>

          {/* White Background Content Area */}
          <View style={styles.whiteContentArea}>
            {/* Search Bar */}
            <View style={styles.searchContainer}>
              <TouchableOpacity
                style={styles.searchBar}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('Search', { autoFocus: true })}
              >
                <Ionicons name="search" size={24} color="#999" style={styles.searchIcon} />
                <Text style={styles.searchPlaceholder}>What are you looking for?</Text>
              </TouchableOpacity>
            </View>

            {/* Discover Categories */}
            <View style={styles.section}>
              <TouchableOpacity style={styles.discoverHeader} onPress={() => navigation.navigate('Search')}>
                <Text style={styles.discoverTitle}>Discover categories</Text>
                <Ionicons name="chevron-forward" size={24} color="#999" />
              </TouchableOpacity>
              <ScrollView 
                horizontal 
                showsHorizontalScrollIndicator={false} 
                bounces={false} 
                overScrollMode="never" 
                decelerationRate="fast" 
                style={styles.categoryScroll} 
                contentContainerStyle={{ paddingRight: 24 }}
              >
                {discoverCategories.map((cat) => (
                  <TouchableOpacity
                    key={cat.id}
                    style={styles.categoryChip}
                    onPress={() => navigation.navigate('Search', { category: cat.category })}
                  >
                    <Ionicons 
                      name={cat.icon || CATEGORY_ICONS[cat.category] || 'apps'} 
                      size={16} 
                      color="#999" 
                      style={{ marginRight: 6 }}
                    />
                    <Text style={styles.categoryChipText}>{cat.display_name}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Gaming Products */}
            <CategoryProductsSection 
              title="Gaming Subscriptions"
              products={productsByCategory.gaming}
              onProductPress={handleProductPress}
              onCartPress={handleCartPress}
            />

            {/* VOD Products */}
            <CategoryProductsSection 
              title="VOD Subscriptions"
              products={productsByCategory.vod}
              onProductPress={handleProductPress}
              onCartPress={handleCartPress}
            />

            {/* AI Products */}
            <CategoryProductsSection 
              title="AI Subscriptions"
              products={productsByCategory.ai}
              onProductPress={handleProductPress}
              onCartPress={handleCartPress}
            />

            {/* Music Products */}
            <CategoryProductsSection 
              title="Music Subscriptions"
              products={productsByCategory.music}
              onProductPress={handleProductPress}
              onCartPress={handleCartPress}
            />

            {/* Subscription Deal Banners */}
            {subscriptionDeals.map((deal) => (
              <SubscriptionDealBanner key={deal.id} deal={deal} />
            ))}

            {/* Bottom Padding */}
            <View style={styles.bottomPadding} />
          </View>
        </ScrollView>
      </View>
    </AnimatedScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f23',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0f0f23',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#ffffff',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#0f0f23',
  },
  headerArea: {
    paddingBottom: 24,
  },
  carouselContainer: {
    paddingHorizontal: 24,
    paddingTop: 16,
  },
  carouselSlide: {
    width: screenWidth - 48,
    height: 300,
    borderRadius: 16,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    backgroundColor: '#1a1a2e',
  },
  carouselOverlay: {
    padding: 24,
  },
  carouselTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#FFD700',
    marginBottom: 4,
    textTransform: 'uppercase',
  },
  carouselTagline: {
    fontSize: 18,
    color: '#ffffff',
  },
  carouselControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
  },
  carouselIndicators: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pauseButton: {
    width: 28,
    height: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 4,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 8,
  },
  carouselDot: {
    height: 3,
    borderRadius: 2,
  },
  carouselDotActive: {
    width: 24,
    backgroundColor: '#06b6d4',
  },
  carouselDotInactive: {
    width: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  carouselArrows: {
    flexDirection: 'row',
    gap: 8,
  },
  arrowButton: {
    width: 40,
    height: 40,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  whiteContentArea: {
    backgroundColor: '#141414',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -16,
    paddingTop: 24,
  },
  searchContainer: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 16,
    height: 56,
    paddingHorizontal: 16,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 16,
    color: '#ffffff',
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 16,
    color: '#666666',
  },
  section: {
    paddingHorizontal: 24,
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  seeAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  seeAllText: {
    fontSize: 14,
    color: '#06b6d4',
  },
  discoverHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  discoverTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  categoryScroll: {
    marginHorizontal: -24,
    paddingHorizontal: 24,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginRight: 12,
  },
  categoryChipText: {
    fontSize: 14,
    color: '#d1d5db',
  },
  horizontalScroll: {
    marginHorizontal: -24,
    paddingHorizontal: 24,
  },
  productCard: {
    width: 137,
    marginRight: 12,
  },
  productImageContainer: {
    width: 137,
    height: 180,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: '#1e1e1e',
  },
  productImageGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartButton: {
    backgroundColor: '#06b6d4',
    width: '100%',
    height: 40,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
    marginBottom: 8,
  },
  productName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
    lineHeight: 18,
  },
  productDetails: {
    fontSize: 11,
    color: '#9ca3af',
    marginBottom: 6,
    lineHeight: 14,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#06b6d4',
  },
  listingCount: {
    fontSize: 11,
    color: '#9ca3af',
    marginTop: 2,
  },
  promoBanner: {
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  promoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 12,
  },
  promoDescription: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 4,
    textAlign: 'center',
  },
  promoButton: {
    backgroundColor: '#ffffff',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    marginTop: 16,
  },
  promoButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#06b6d4',
  },
  bottomPadding: {
    height: 100,
  },
});
