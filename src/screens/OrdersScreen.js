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
  Modal,
  RefreshControl,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import AnimatedScreen from '../components/AnimatedScreen';
import { getMyOrders, getDecryptedKey, createReview, getMyRatedOrderIds } from '../services/api';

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

// Hook for live countdown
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

const getColorsForProduct = (product) => {
  if (!product) return ['#6b7280', '#4b5563'];
  return PLATFORM_COLORS[product.platform] || ['#6b7280', '#4b5563'];
};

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

// Order Card Component
const OrderCard = memo(({ order, onViewKey, onReportIssue, onRate, onPress, isRated }) => {
  const product = order.listing?.product;
  const listing = order.listing;
  const seller = order.seller;
  const colors = getColorsForProduct(product);
  const statusInfo = STATUS_COLORS[order.status] || STATUS_COLORS['pending'];
  const duration = formatDuration(listing?.duration);
  
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const canViewKey = order.status === 'paid' || order.status === 'completed';
  const canDispute = order.status === 'paid' && !order.dispute_status;

  // Check escrow window
  const escrowDeadline = order.escrow_release_at
    ? new Date(order.escrow_release_at)
    : new Date(new Date(order.created_at).getTime() + 48 * 60 * 60 * 1000);
  const isWithinEscrow = new Date() < escrowDeadline;
  const countdown = useEscrowCountdown(order.status === 'paid' && isWithinEscrow ? escrowDeadline : null);

  return (
    <View style={styles.orderCard}>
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
          <Text style={styles.escrowBarText}>Escrow protection active</Text>
          <Text style={styles.escrowTimer}>{countdown}</Text>
        </View>
      )}
      {order.status === 'paid' && !isWithinEscrow && (
        <View style={[styles.escrowBar, { backgroundColor: 'rgba(59,130,246,0.1)' }]}>
          <Ionicons name="checkmark-circle" size={14} color="#3b82f6" />
          <Text style={[styles.escrowBarText, { color: '#3b82f6' }]}>Escrow released — funds sent to seller</Text>
        </View>
      )}

      <TouchableOpacity style={styles.orderContent} activeOpacity={0.7} onPress={() => onPress(order)}>
        <View style={styles.productImageContainer}>
          {product?.image_url ? (
            <Image source={{ uri: product.image_url }} style={styles.productImage} contentFit="cover" cachePolicy="memory-disk" />
          ) : (
            <LinearGradient colors={colors} style={styles.productImage}>
              <Ionicons name={CATEGORY_ICONS[product?.category] || 'cube'} size={28} color="#ffffff" />
            </LinearGradient>
          )}
        </View>
        <View style={styles.productDetails}>
          <Text style={styles.productName} numberOfLines={1}>
            {product?.name || 'Unknown Product'}
          </Text>
          <Text style={styles.productPlatform}>
            {product?.platform || 'Unknown'}{duration ? ` • ${duration}` : ''}
          </Text>
          <Text style={styles.sellerName}>
            Seller: {seller?.shop_name || seller?.full_name || (seller?.email ? seller.email.split('@')[0] : 'Unknown')}
          </Text>
        </View>
        <View style={styles.priceContainer}>
          <Text style={styles.priceLabel}>Total</Text>
          <Text style={styles.priceValue}>$ {parseFloat(order.amount).toFixed(2)}</Text>
        </View>
      </TouchableOpacity>

      <View style={styles.orderFooter}>
        <Text style={styles.orderDate}>{formatDate(order.created_at)}</Text>
        <View style={styles.footerActions}>
          {canDispute && isWithinEscrow && (
            <TouchableOpacity 
              style={styles.reportButton}
              onPress={() => onReportIssue(order)}
              activeOpacity={0.7}
            >
              <Ionicons name="flag" size={14} color="#ef4444" />
              <Text style={styles.reportButtonText}>Report</Text>
            </TouchableOpacity>
          )}
          {order.status === 'completed' && (
            <TouchableOpacity
              style={[styles.rateButton, isRated && styles.rateButtonRated]}
              onPress={() => !isRated && onRate(order)}
              activeOpacity={isRated ? 1 : 0.7}
              disabled={isRated}
            >
              <Ionicons name="star" size={14} color={isRated ? '#6b7280' : '#fbbf24'} />
              <Text style={[styles.rateButtonText, isRated && styles.rateButtonTextRated]}>
                {isRated ? 'Rated' : 'Rate'}
              </Text>
            </TouchableOpacity>
          )}
          {canViewKey && (
            <TouchableOpacity 
              style={styles.viewKeyButton}
              onPress={() => onViewKey(order)}
              activeOpacity={0.7}
            >
              <Ionicons name="key" size={16} color="#ffffff" />
              <Text style={styles.viewKeyText}>View Key</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Disputed banner */}
      {order.status === 'disputed' && (
        <View style={styles.disputedBanner}>
          <Ionicons name="alert-circle" size={16} color="#ef4444" />
          <Text style={styles.disputedBannerText}>
            Dispute {order.dispute_status === 'open' ? 'under review' : 
              order.dispute_status === 'resolved_buyer' ? 'resolved - refund issued' :
              order.dispute_status === 'resolved_seller' ? 'resolved - released to seller' : 'submitted'}
          </Text>
        </View>
      )}
    </View>
  );
});

// Key Reveal Modal Component
const KeyRevealModal = ({ visible, order, onClose }) => {
  const [loading, setLoading] = useState(false);
  const [keyData, setKeyData] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const insets = useSafeAreaInsets();

  const product = order?.listing?.product;

  useEffect(() => {
    if (visible && order) {
      fetchKey();
    } else {
      setKeyData(null);
      setError(null);
      setCopied(false);
    }
  }, [visible, order]);

  const fetchKey = async () => {
    setLoading(true);
    setError(null);
    
    try {
      console.log('🔑 Fetching key for order:', order.id);
      const result = await getDecryptedKey(order.id);
      
      if (result.error) {
        console.error('🔑 API returned error:', result.error.message);
        // Fallback for testing - show a mock key
        console.log('Key decryption not available, showing placeholder');
        setKeyData({
          key: `TEST-KEY-${order.id.slice(0, 8).toUpperCase()}`,
          isMock: true
        });
      } else {
        console.log('🔑 Key decrypted successfully');
        setKeyData(result.data);
      }
    } catch (err) {
      console.error('🔑 Caught exception:', err);
      // Show mock key for testing
      setKeyData({
        key: `TEST-KEY-${order.id.slice(0, 8).toUpperCase()}`,
        isMock: true
      });
    }
    
    setLoading(false);
  };

  const handleCopyKey = async () => {
    if (keyData?.key) {
      await Clipboard.setStringAsync(keyData.key);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContainer, { paddingBottom: insets.bottom + 24 }]}>
          {/* Modal Header */}
          <View style={styles.modalHeader}>
            <View style={styles.modalHandle} />
            <TouchableOpacity style={styles.modalCloseButton} onPress={onClose}>
              <Ionicons name="close" size={24} color="#6b7280" />
            </TouchableOpacity>
          </View>

          {/* Product Info */}
          <View style={styles.modalProductInfo}>
            {product?.image_url ? (
              <Image source={{ uri: product.image_url }} style={styles.modalProductImage} contentFit="cover" cachePolicy="memory-disk" />
            ) : (
              <LinearGradient 
                colors={getColorsForProduct(product)} 
                style={styles.modalProductImage}
              >
                <Ionicons name={CATEGORY_ICONS[product?.category] || 'cube'} size={32} color="#ffffff" />
              </LinearGradient>
            )}
            <Text style={styles.modalProductName}>{product?.name || 'Unknown Product'}</Text>
            <Text style={styles.modalProductPlatform}>{product?.platform}</Text>
          </View>

          {/* Key Display */}
          <View style={styles.keyContainer}>
            <Text style={styles.keyLabel}>Your Subscription Key</Text>
            
            {loading ? (
              <ActivityIndicator size="large" color="#06b6d4" style={{ marginVertical: 24 }} />
            ) : error ? (
              <View style={styles.errorContainer}>
                <Ionicons name="alert-circle" size={48} color="#ef4444" />
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity style={styles.retryButton} onPress={fetchKey}>
                  <Text style={styles.retryButtonText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : keyData ? (
              <>
                <View style={styles.keyDisplay}>
                  <Text style={styles.keyText} selectable>{keyData.key}</Text>
                </View>
                
                {keyData.isMock && (
                  <View style={styles.mockNotice}>
                    <Ionicons name="information-circle" size={16} color="#f59e0b" />
                    <Text style={styles.mockNoticeText}>
                      Demo key shown. Real key decryption requires Edge Function setup.
                    </Text>
                  </View>
                )}
                
                <TouchableOpacity 
                  style={[styles.copyButton, copied && styles.copyButtonSuccess]}
                  onPress={handleCopyKey}
                  activeOpacity={0.7}
                >
                  <Ionicons 
                    name={copied ? "checkmark-circle" : "copy"} 
                    size={20} 
                    color="#ffffff" 
                  />
                  <Text style={styles.copyButtonText}>
                    {copied ? 'Copied!' : 'Copy to Clipboard'}
                  </Text>
                </TouchableOpacity>
              </>
            ) : null}
          </View>

          {/* Security Note */}
          <View style={styles.securityNote}>
            <Ionicons name="shield-checkmark" size={20} color="#06b6d4" />
            <Text style={styles.securityNoteText}>
              Keep your key safe. This key is for your personal use only.
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default function OrdersScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState('all');
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [keyModalVisible, setKeyModalVisible] = useState(false);
  const [rateModalVisible, setRateModalVisible] = useState(false);
  const [rateTargetOrder, setRateTargetOrder] = useState(null);
  const [ratedOrderIds, setRatedOrderIds] = useState(new Set());
  const [pendingRating, setPendingRating] = useState(0);
  const [isSubmittingRating, setIsSubmittingRating] = useState(false);

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'paid', label: 'Paid' },
    { id: 'completed', label: 'Completed' },
    { id: 'disputed', label: 'Disputed' },
    { id: 'refunded', label: 'Refunded' },
  ];

  const fetchOrders = useCallback(async () => {
    console.log('🔄 Fetching orders... (activeTab:', activeTab, ')');
    const statusFilter = activeTab === 'all' ? null : activeTab;
    const [ordersResult, ratedResult] = await Promise.all([
      getMyOrders(statusFilter),
      getMyRatedOrderIds(),
    ]);

    if (ordersResult.error) {
      console.error('❌ Failed to fetch orders:', ordersResult.error);
      Alert.alert('Error', 'Failed to load orders');
    } else {
      console.log('✅ Orders fetched:', ordersResult.data?.length, 'orders');
      setOrders(ordersResult.data || []);
    }
    if (ratedResult.data) {
      setRatedOrderIds(ratedResult.data);
    }
    setLoading(false);
    setRefreshing(false);
  }, [activeTab]);

  // Fetch orders on mount and when tab changes
  useEffect(() => {
    setLoading(true);
    fetchOrders();
  }, [fetchOrders]);

  // Refresh orders when screen is focused
  useFocusEffect(
    useCallback(() => {
      console.log('👁️ OrdersScreen focused - refreshing orders');
      fetchOrders();
    }, [fetchOrders])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchOrders();
  }, [fetchOrders]);

  const handleViewKey = useCallback((order) => {
    setSelectedOrder(order);
    setKeyModalVisible(true);
  }, []);

  const handleReportIssue = useCallback((order) => {
    navigation.navigate('Dispute', { order });
  }, [navigation]);

  const handleOrderPress = useCallback((order) => {
    navigation.navigate('OrderDetail', { order });
  }, [navigation]);

  const handleRate = useCallback((order) => {
    setPendingRating(0);
    setRateTargetOrder(order);
    setRateModalVisible(true);
  }, []);

  const handleSubmitRating = useCallback(async () => {
    if (!rateTargetOrder || pendingRating === 0) {
      Alert.alert('Rating Required', 'Please tap a star to rate.');
      return;
    }
    setIsSubmittingRating(true);
    try {
      const seller = rateTargetOrder.seller;
      const { error } = await createReview({
        order_id: rateTargetOrder.id,
        seller_id: seller?.id,
        rating: pendingRating,
        comment: null,
      });
      if (error) {
        Alert.alert('Error', error.message || 'Failed to submit rating.');
      } else {
        setRatedOrderIds(prev => new Set([...prev, rateTargetOrder.id]));
        setRateModalVisible(false);
      }
    } catch {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setIsSubmittingRating(false);
    }
  }, [rateTargetOrder, pendingRating]);

  const handleCloseKeyModal = useCallback(() => {
    setKeyModalVisible(false);
    setSelectedOrder(null);
  }, []);

  const EmptyState = ({ icon, title, subtitle, showButton }) => (
    <View style={styles.emptyStateContainer}>
      <View style={styles.emptyIconContainer}>
        <Ionicons name={icon} size={64} color="#9ca3af" />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle && <Text style={styles.emptySubtitle}>{subtitle}</Text>}
      {showButton && (
        <TouchableOpacity 
          style={styles.exploreButton} 
          activeOpacity={0.8}
          onPress={() => navigation.navigate('Main')}
        >
          <Text style={styles.exploreButtonText}>Explore Marketplace</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#06b6d4" />
          <Text style={styles.loadingText}>Loading orders...</Text>
        </View>
      );
    }

    if (orders.length === 0) {
      const emptyMessages = {
        all: { title: "You haven't made any purchases yet", subtitle: "Browse our marketplace to find subscription deals", showButton: true },
        paid: { title: "No paid orders", subtitle: "Orders awaiting delivery will appear here", showButton: false },
        completed: { title: "No completed orders", subtitle: "Your completed purchases will appear here", showButton: false },
        disputed: { title: "No disputed orders", subtitle: "Any disputes you open will appear here", showButton: false },
        refunded: { title: "No refunded orders", subtitle: "Refunded orders will appear here", showButton: false },
      };
      const msg = emptyMessages[activeTab] || emptyMessages.all;
      return <EmptyState icon="cube-outline" title={msg.title} subtitle={msg.subtitle} showButton={msg.showButton} />;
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
        {orders.map((order) => (
          <OrderCard 
            key={order.id} 
            order={order} 
            onViewKey={handleViewKey}
            onReportIssue={handleReportIssue}
            onRate={handleRate}
            onPress={handleOrderPress}
            isRated={ratedOrderIds.has(order.id)}
          />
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
          <Text style={styles.headerTitle}>My Orders</Text>
          <TouchableOpacity 
            style={styles.refreshButton}
            onPress={handleRefresh}
          >
            <Ionicons name="refresh" size={22} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View style={styles.tabsContainer}>
          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.tabsScrollContent}
          >
            {tabs.map((tab) => (
              <TouchableOpacity
                key={tab.id}
                style={[styles.tab, activeTab === tab.id && styles.tabActive]}
                onPress={() => setActiveTab(tab.id)}
                activeOpacity={0.7}
              >
                <Text style={[
                  styles.tabText,
                  activeTab === tab.id && styles.tabTextActive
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

        {/* Key Reveal Modal */}
        <KeyRevealModal 
          visible={keyModalVisible}
          order={selectedOrder}
          onClose={handleCloseKeyModal}
        />

        {/* Inline Rating Modal */}
        <Modal
          visible={rateModalVisible}
          animationType="slide"
          transparent
          onRequestClose={() => setRateModalVisible(false)}
        >
          <TouchableOpacity
            style={rateModalStyles.overlay}
            activeOpacity={1}
            onPress={() => setRateModalVisible(false)}
          >
            <TouchableOpacity
              activeOpacity={1}
              onPress={(e) => e.stopPropagation()}
              style={rateModalStyles.sheet}
            >
              <View style={rateModalStyles.handle} />
              <Text style={rateModalStyles.title}>Rate Seller</Text>
              {rateTargetOrder && (
                <Text style={rateModalStyles.subtitle} numberOfLines={2}>
                  {rateTargetOrder.listing?.product?.name || 'Unknown Product'}{' • '}
                  {rateTargetOrder.seller?.shop_name || rateTargetOrder.seller?.full_name || 'Unknown Seller'}
                </Text>
              )}
              <View style={rateModalStyles.starsRow}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity key={star} onPress={() => setPendingRating(star)} activeOpacity={0.7}>
                    <Ionicons
                      name={star <= pendingRating ? 'star' : 'star-outline'}
                      size={40}
                      color={star <= pendingRating ? '#fbbf24' : '#4b5563'}
                    />
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                style={[rateModalStyles.submitBtn, (pendingRating === 0 || isSubmittingRating) && rateModalStyles.submitBtnDisabled]}
                onPress={handleSubmitRating}
                disabled={pendingRating === 0 || isSubmittingRating}
                activeOpacity={0.8}
              >
                {isSubmittingRating
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={rateModalStyles.submitBtnText}>Submit Rating</Text>
                }
              </TouchableOpacity>
            </TouchableOpacity>
          </TouchableOpacity>
        </Modal>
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
  orderCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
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
    marginBottom: 16,
  },
  productImageContainer: {
    marginRight: 12,
  },
  productImage: {
    width: 56,
    height: 56,
    borderRadius: 12,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  productDetails: {
    flex: 1,
  },
  productName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  productPlatform: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    marginBottom: 4,
  },
  sellerName: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.4)',
  },
  priceContainer: {
    alignItems: 'flex-end',
  },
  priceLabel: {
    fontSize: 11,
    color: 'rgba(255, 255, 255, 0.5)',
    marginBottom: 2,
  },
  priceValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#06b6d4',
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
  viewKeyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#06b6d4',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 6,
  },
  viewKeyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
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
    marginBottom: 32,
  },
  exploreButton: {
    backgroundColor: '#06b6d4',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 8,
    marginTop: 16,
  },
  exploreButtonText: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '600',
  },
  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingTop: 12,
    paddingHorizontal: 24,
  },
  modalHeader: {
    alignItems: 'center',
    marginBottom: 16,
  },
  modalHandle: {
    width: 40,
    height: 4,
    backgroundColor: '#d1d5db',
    borderRadius: 2,
    marginBottom: 8,
  },
  modalCloseButton: {
    position: 'absolute',
    right: -8,
    top: 0,
    padding: 8,
  },
  modalProductInfo: {
    alignItems: 'center',
    marginBottom: 24,
  },
  modalProductImage: {
    width: 72,
    height: 72,
    borderRadius: 18,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  modalProductName: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    marginBottom: 4,
  },
  modalProductPlatform: {
    fontSize: 14,
    color: '#6b7280',
  },
  keyContainer: {
    marginBottom: 24,
  },
  keyLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 12,
  },
  keyDisplay: {
    backgroundColor: '#f3f4f6',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  keyText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1f2937',
    letterSpacing: 1,
    fontFamily: 'monospace',
  },
  mockNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef3c7',
    borderRadius: 8,
    padding: 12,
    marginTop: 12,
    gap: 8,
  },
  mockNoticeText: {
    flex: 1,
    fontSize: 12,
    color: '#92400e',
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#06b6d4',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 16,
    gap: 8,
  },
  copyButtonSuccess: {
    backgroundColor: '#10b981',
  },
  copyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  errorText: {
    fontSize: 14,
    color: '#ef4444',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 16,
  },
  retryButton: {
    backgroundColor: '#ef4444',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfeff',
    borderRadius: 12,
    padding: 16,
    gap: 12,
  },
  securityNoteText: {
    flex: 1,
    fontSize: 12,
    color: '#0e7490',
    lineHeight: 18,
  },
  // Escrow & Dispute styles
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
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  reportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  reportButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ef4444',
  },
  rateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(251, 191, 36, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 4,
    borderWidth: 1,
    borderColor: 'rgba(251, 191, 36, 0.3)',
  },
  rateButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fbbf24',
  },
  rateButtonRated: {
    backgroundColor: 'rgba(107, 114, 128, 0.1)',
    borderColor: 'rgba(107, 114, 128, 0.2)',
  },
  rateButtonTextRated: {
    color: '#6b7280',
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
});

const rateModalStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: '#1a1a2e',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 36,
    alignItems: 'center',
  },
  handle: {
    width: 40,
    height: 4,
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderRadius: 2,
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 24,
    textAlign: 'center',
  },
  starsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 28,
  },
  submitBtn: {
    backgroundColor: '#06b6d4',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 48,
    alignSelf: 'stretch',
    alignItems: 'center',
  },
  submitBtnDisabled: {
    backgroundColor: 'rgba(6,182,212,0.3)',
  },
  submitBtnText: {
    color: '#ffffff',
    fontWeight: '700',
    fontSize: 16,
  },
});
