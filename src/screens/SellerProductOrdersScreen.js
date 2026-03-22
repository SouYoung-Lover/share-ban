import React, { useState, useEffect, useCallback, memo, useRef } from 'react';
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

const STATUS_COLORS = {
  'pending': { bg: '#fef3c7', text: '#92400e', label: 'Pending' },
  'paid': { bg: '#d1fae5', text: '#065f46', label: 'Paid' },
  'completed': { bg: '#dbeafe', text: '#1e40af', label: 'Completed' },
  'disputed': { bg: '#fee2e2', text: '#991b1b', label: 'Disputed' },
  'refunded': { bg: '#f3f4f6', text: '#374151', label: 'Refunded' },
};

const STATUS_TABS = [
  { id: 'all', label: 'All' },
  { id: 'paid', label: 'Paid' },
  { id: 'completed', label: 'Completed' },
  { id: 'disputed', label: 'Disputed' },
  { id: 'refunded', label: 'Refunded' },
];

function useEscrowCountdown(deadline) {
  const [timeLeft, setTimeLeft] = useState('');
  const intervalRef = useRef(null);

  useEffect(() => {
    if (!deadline) return;
    const update = () => {
      const diff = deadline.getTime() - Date.now();
      if (diff <= 0) {
        setTimeLeft('Released');
        if (intervalRef.current) clearInterval(intervalRef.current);
        return;
      }
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${h}h ${m.toString().padStart(2, '0')}m ${s.toString().padStart(2, '0')}s`);
    };
    update();
    intervalRef.current = setInterval(update, 1000);
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [deadline]);

  return timeLeft;
}

const formatDuration = (duration) => {
  if (!duration) return null;
  const map = {
    '1_month': '1 Month',
    '3_months': '3 Months',
    '6_months': '6 Months',
    '12_months': '12 Months',
    'lifetime': 'Lifetime',
  };
  return map[duration] || duration.replace(/_/g, ' ');
};

const OrderCard = memo(({ order, onPress }) => {
  const listing = order.listing;
  const statusInfo = STATUS_COLORS[order.status] || STATUS_COLORS['pending'];
  const duration = formatDuration(listing?.duration);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const escrowDeadline = order.escrow_release_at
    ? new Date(order.escrow_release_at)
    : new Date(new Date(order.created_at).getTime() + 48 * 60 * 60 * 1000);
  const isWithinEscrow = new Date() < escrowDeadline;
  const countdown = useEscrowCountdown(order.status === 'paid' && isWithinEscrow ? escrowDeadline : null);

  return (
    <TouchableOpacity
      style={styles.orderCard}
      activeOpacity={0.7}
      onPress={() => onPress(order)}
    >
      <View style={styles.orderHeader}>
        <View style={styles.orderIdContainer}>
          <Text style={styles.orderIdLabel}>Order ID</Text>
          <Text style={styles.orderId}>#{order.id.slice(0, 8).toUpperCase()}</Text>
        </View>
        <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
          <Text style={[styles.statusText, { color: statusInfo.text }]}>{statusInfo.label}</Text>
        </View>
      </View>

      {/* Escrow Timer */}
      {order.status === 'paid' && isWithinEscrow && (
        <View style={styles.escrowBar}>
          <Ionicons name="shield-checkmark" size={14} color="#10b981" />
          <Text style={styles.escrowBarText}>Escrow active — funds held</Text>
          <Text style={styles.escrowTimer}>{countdown}</Text>
        </View>
      )}
      {order.status === 'paid' && !isWithinEscrow && (
        <View style={[styles.escrowBar, { backgroundColor: 'rgba(59,130,246,0.1)' }]}>
          <Ionicons name="checkmark-circle" size={14} color="#3b82f6" />
          <Text style={[styles.escrowBarText, { color: '#3b82f6' }]}>Escrow released — funds available</Text>
        </View>
      )}

      <View style={styles.orderContent}>
        <View style={styles.variantInfo}>
          <Ionicons name="time-outline" size={15} color="#06b6d4" />
          <Text style={styles.variantText}>{duration || 'Standard'}</Text>
        </View>
        <Text style={styles.priceValue}>$ {parseFloat(order.amount).toFixed(2)}</Text>
      </View>

      <View style={styles.orderFooter}>
        <Text style={styles.orderDate}>{formatDate(order.created_at)}</Text>
        {order.status === 'completed' && (
          <View style={styles.completedBadge}>
            <Ionicons name="checkmark-done" size={14} color="#3b82f6" />
            <Text style={styles.completedBadgeText}>Fulfilled</Text>
          </View>
        )}
      </View>

      {order.status === 'disputed' && (
        <View style={styles.disputedBanner}>
          <Ionicons name="alert-circle" size={16} color="#ef4444" />
          <Text style={styles.disputedBannerText}>
            Dispute {order.dispute_status === 'open' ? 'under review' :
              order.dispute_status === 'resolved_buyer' ? 'resolved — buyer refunded' :
              order.dispute_status === 'resolved_seller' ? 'resolved — funds released to you' : 'submitted'}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
});

export default function SellerProductOrdersScreen({ navigation, route }) {
  const { product } = route.params;
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState('all');
  const [allOrders, setAllOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const colors = PLATFORM_COLORS[product.platform] || ['#6b7280', '#4b5563'];
  const catIcon = CATEGORY_ICONS[product.category] || 'cube';

  const fetchOrders = useCallback(async () => {
    const { data, error } = await getSellerOrders();
    if (error) {
      Alert.alert('Error', 'Failed to load orders');
      setAllOrders([]);
    } else {
      // Filter orders to only those for this product
      const filtered = (data || []).filter(
        (o) => o.listing?.product?.id === product.id
      );
      setAllOrders(filtered);
    }
    setLoading(false);
    setRefreshing(false);
  }, [product.id]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useFocusEffect(
    useCallback(() => {
      fetchOrders();
    }, [fetchOrders])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders();
  }, [fetchOrders]);

  const handleOrderPress = useCallback((order) => {
    navigation.navigate('OrderDetail', { order });
  }, [navigation]);

  // Filter by selected status tab
  const filteredOrders = activeTab === 'all'
    ? allOrders
    : allOrders.filter((o) => o.status === activeTab);

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#06b6d4" />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      );
    }

    if (filteredOrders.length === 0) {
      return (
        <View style={styles.emptyStateContainer}>
          <View style={styles.emptyIconContainer}>
            <Ionicons name="receipt-outline" size={64} color="#6b7280" />
          </View>
          <Text style={styles.emptyTitle}>
            {activeTab === 'all' ? 'No orders yet' : `No ${activeTab} orders`}
          </Text>
          <Text style={styles.emptySubtitle}>
            Orders for this product will appear here
          </Text>
        </View>
      );
    }

    return (
      <ScrollView
        style={styles.ordersList}
        contentContainerStyle={styles.ordersListContent}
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
        {filteredOrders.map((order) => (
          <OrderCard key={order.id} order={order} onPress={handleOrderPress} />
        ))}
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
          <Text style={styles.headerTitle} numberOfLines={1}>Orders</Text>
          <View style={{ width: 40 }} />
        </View>

        {/* Product Banner */}
        <View style={styles.productBanner}>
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
            <Text style={styles.orderCountText}>{allOrders.length}</Text>
            <Text style={styles.orderCountLabel}>orders</Text>
          </View>
        </View>

        {/* Status Tabs */}
        <View style={styles.tabsContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsScrollContent}
          >
            {STATUS_TABS.map((tab) => (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tab, activeTab === tab.id && styles.tabActive]}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.7}
              >
                <Text style={[
                  styles.tabText,
                  activeTab === tab.id && styles.tabTextActive,
                ]}>
                  {tab.label}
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
  // Product Banner
  productBanner: {
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 16,
    paddingBottom: 16,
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
  orderCountBadge: {
    alignItems: 'center',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
  },
  orderCountText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#06b6d4',
  },
  orderCountLabel: {
    fontSize: 10,
    color: 'rgba(6, 182, 212, 0.7)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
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
  ordersList: {
    flex: 1,
  },
  ordersListContent: {
    padding: 16,
  },
  // Order Card
  orderCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  orderIdContainer: {},
  orderIdLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.5)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  orderId: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  orderContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  variantInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  variantText: {
    fontSize: 14,
    color: '#06b6d4',
    fontWeight: '600',
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#10b981',
  },
  orderFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  orderDate: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  completedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 4,
  },
  completedBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3b82f6',
  },
  // Escrow & Dispute
  escrowBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 12,
    gap: 6,
  },
  escrowBarText: {
    fontSize: 12,
    color: '#10b981',
    fontWeight: '500',
    flex: 1,
  },
  escrowTimer: {
    fontSize: 12,
    fontWeight: '700',
    color: '#059669',
    fontVariant: ['tabular-nums'],
  },
  disputedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginTop: 12,
    gap: 8,
  },
  disputedBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#ef4444',
    fontWeight: '500',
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
});
