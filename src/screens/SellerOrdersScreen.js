import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Alert,
  RefreshControl,
  Modal,
  Pressable,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AnimatedScreen from '../components/AnimatedScreen';
import { getSellerOrders } from '../services/api';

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
  'Amazon': ['#ff9900', '#cc7a00'],
};

const CATEGORY_ICONS = {
  'gaming': 'game-controller',
  'vod': 'tv',
  'ai': 'sparkles',
  'music': 'musical-notes',
};

const CATEGORY_LABELS = {
  'all': 'All',
  'gaming': 'Gaming',
  'vod': 'VOD',
  'ai': 'AI',
  'music': 'Music',
};

const CATEGORIES = ['all', 'gaming', 'vod', 'ai', 'music'];

const SORT_OPTIONS = [
  { key: 'recent', label: 'Most Recent', icon: 'time-outline' },
  { key: 'orders', label: 'Most Orders', icon: 'layers-outline' },
  { key: 'name', label: 'Name A → Z', icon: 'text-outline' },
];

export default function SellerOrdersScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [activeCategory, setActiveCategory] = useState('all');
  const [activeSort, setActiveSort] = useState('recent');
  const [showSortModal, setShowSortModal] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrders = useCallback(async () => {
    const { data, error } = await getSellerOrders();
    if (error) {
      Alert.alert('Error', 'Failed to load orders');
    } else {
      setOrders(data || []);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [fetchOrders])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders();
  }, [fetchOrders]);

  // Derive unique products and their order counts
  const { products, orderCounts } = useMemo(() => {
    const seen = new Map();
    const counts = {};
    for (const order of orders) {
      const product = order.listing?.product;
      if (product) {
        if (!seen.has(product.id)) {
          seen.set(product.id, product);
          counts[product.id] = 0;
        }
        counts[product.id]++;
      }
    }
    return { products: Array.from(seen.values()), orderCounts: counts };
  }, [orders]);

  // Filter by category then sort
  const filteredProducts = useMemo(() => {
    let list = activeCategory === 'all'
      ? products
      : products.filter((p) => p.category === activeCategory);

    if (activeSort === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else if (activeSort === 'orders') {
      list = [...list].sort((a, b) => (orderCounts[b.id] || 0) - (orderCounts[a.id] || 0));
    }
    // 'recent': already ordered by latest order from the query
    return list;
  }, [products, orderCounts, activeCategory, activeSort]);

  const handleProductPress = useCallback((product) => {
    navigation.navigate('SellerProductOrders', { product });
  }, [navigation]);

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#06b6d4" />
          <Text style={styles.loadingText}>Loading products...</Text>
        </View>
      );
    }

    if (filteredProducts.length === 0) {
      return (
        <View style={styles.emptyStateContainer}>
          <View style={styles.emptyIconContainer}>
            <Ionicons name="cube-outline" size={64} color="#6b7280" />
          </View>
          <Text style={styles.emptyTitle}>
            {activeCategory === 'all' ? 'No orders yet' : `No ${CATEGORY_LABELS[activeCategory]} orders`}
          </Text>
          <Text style={styles.emptySubtitle}>
            Products with orders will appear here
          </Text>
        </View>
      );
    }

    return (
      <ScrollView
        style={styles.productsList}
        contentContainerStyle={styles.productsListContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor="#06b6d4"
            colors={['#06b6d4']}
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {filteredProducts.map((product) => {
          const colors = PLATFORM_COLORS[product.platform] || ['#6b7280', '#4b5563'];
          const catIcon = CATEGORY_ICONS[product.category] || 'cube';

          return (
            <TouchableOpacity
              key={product.id}
              style={styles.productCard}
              activeOpacity={0.7}
              onPress={() => handleProductPress(product)}
            >
              <View style={styles.productImageContainer}>
                {product.image_url ? (
                  <Image source={{ uri: product.image_url }} style={styles.productImage} contentFit="cover" cachePolicy="memory-disk" />
                ) : (
                  <LinearGradient colors={colors} style={styles.productImage}>
                    <Ionicons name={catIcon} size={24} color="#ffffff" />
                  </LinearGradient>
                )}
              </View>
              <View style={styles.productInfo}>
                <Text style={styles.productName} numberOfLines={1}>{product.name}</Text>
                <Text style={styles.productPlatform}>{product.platform}</Text>
              </View>
              <View style={styles.orderCountBadge}>
                <Text style={styles.orderCountText}>{orderCounts[product.id] || 0}</Text>
                <Text style={styles.orderCountLabel}>orders</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#666" style={{ marginLeft: 8 }} />
            </TouchableOpacity>
          );
        })}
        <View style={{ height: 32 }} />
      </ScrollView>
    );
  };

  return (
    <AnimatedScreen>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />

        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Sales Orders</Text>
          <View style={styles.headerActions}>
            <TouchableOpacity
              style={styles.headerBtn}
              onPress={() => setShowSortModal(true)}
            >
              <Ionicons
                name="funnel"
                size={20}
                color={activeSort !== 'recent' ? '#06b6d4' : '#fff'}
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.headerBtn}
              onPress={handleRefresh}
            >
              <Ionicons name="refresh" size={22} color="#fff" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Sort Modal */}
        <Modal
          visible={showSortModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowSortModal(false)}
        >
          <Pressable style={styles.modalOverlay} onPress={() => setShowSortModal(false)}>
            <Pressable style={styles.sortSheet} onPress={(e) => e.stopPropagation()}>
              <View style={styles.sortHandle} />
              <Text style={styles.sortTitle}>Sort By</Text>
              {SORT_OPTIONS.map((opt) => (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.sortOption, activeSort === opt.key && styles.sortOptionActive]}
                  onPress={() => { setActiveSort(opt.key); setShowSortModal(false); }}
                  activeOpacity={0.7}
                >
                  <Ionicons
                    name={opt.icon}
                    size={20}
                    color={activeSort === opt.key ? '#06b6d4' : '#9ca3af'}
                    style={{ marginRight: 12 }}
                  />
                  <Text style={[styles.sortOptionText, activeSort === opt.key && styles.sortOptionTextActive]}>
                    {opt.label}
                  </Text>
                  {activeSort === opt.key && (
                    <Ionicons name="checkmark" size={18} color="#06b6d4" style={{ marginLeft: 'auto' }} />
                  )}
                </TouchableOpacity>
              ))}
            </Pressable>
          </Pressable>
        </Modal>

        {/* Category Tabs */}
        <View style={styles.tabsContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsScrollContent}
          >
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat}
                style={[styles.tab, activeCategory === cat && styles.tabActive]}
                onPress={() => setActiveCategory(cat)}
                activeOpacity={0.7}
              >
                {cat !== 'all' && (
                  <Ionicons
                    name={CATEGORY_ICONS[cat]}
                    size={14}
                    color={activeCategory === cat ? '#ffffff' : '#999'}
                    style={{ marginRight: 6 }}
                  />
                )}
                <Text style={[
                  styles.tabText,
                  activeCategory === cat && styles.tabTextActive,
                ]}>
                  {CATEGORY_LABELS[cat]}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Content */}
        <View style={styles.content}>
          {renderContent()}
        </View>
      </View>
    </AnimatedScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 16,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 4,
    width: 40,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    flex: 1,
    textAlign: 'center',
  },
  refreshButton: {
    padding: 4,
    width: 40,
    alignItems: 'flex-end',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerBtn: {
    padding: 6,
  },
  // Tabs
  tabsContainer: {
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  tabsScrollContent: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  tab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginRight: 8,
  },
  tabActive: {
    backgroundColor: '#06b6d4',
  },
  tabText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#ffffff',
  },
  content: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.6)',
  },
  productsList: {
    flex: 1,
  },
  productsListContent: {
    padding: 16,
  },
  // Product Card
  productCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    flexDirection: 'row',
    alignItems: 'center',
  },
  productImageContainer: {
    marginRight: 14,
  },
  productImage: {
    width: 48,
    height: 48,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productInfo: {
    flex: 1,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  productPlatform: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  // Empty
  emptyStateContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 80,
  },
  emptyIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
  },
  // Order count badge
  orderCountBadge: {
    alignItems: 'center',
    marginRight: 4,
  },
  orderCountText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#06b6d4',
  },
  orderCountLabel: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.4)',
  },
  // Sort modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  sortSheet: {
    backgroundColor: '#1a1a2e',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 36,
  },
  sortHandle: {
    width: 40,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 20,
  },
  sortTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 16,
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginBottom: 8,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  sortOptionActive: {
    backgroundColor: 'rgba(6,182,212,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(6,182,212,0.3)',
  },
  sortOptionText: {
    fontSize: 15,
    color: '#9ca3af',
    fontWeight: '500',
  },
  sortOptionTextActive: {
    color: '#06b6d4',
    fontWeight: '600',
  },
});
