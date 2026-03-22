import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AnimatedScreen from '../components/AnimatedScreen';
import { supabase } from '../config/supabase';

// Platform color mapping
const getPlatformColors = (platform, category) => {
  const colorMap = {
    netflix: ['#E50914', '#B20710'],
    spotify: ['#1DB954', '#169c46'],
    chatgpt: ['#10a37f', '#0d8a6a'],
    openai: ['#10a37f', '#0d8a6a'],
    perplexity: ['#06b6d4', '#0891b2'],
    xbox: ['#107C10', '#0e6b0e'],
    playstation: ['#003791', '#00256e'],
    nintendo: ['#E60012', '#cc0010'],
    disney: ['#113ccf', '#0d2ea3'],
    youtube: ['#FF0000', '#cc0000'],
    apple: ['#fc3c44', '#d93039'],
    amazon: ['#00A8E1', '#0089b8'],
    hbo: ['#9b59b6', '#8e44ad'],
    paramount: ['#0064FF', '#0052cc'],
    default: ['#06b6d4', '#0891b2'],
  };
  const p = (platform || '').toLowerCase();
  for (const [key, colors] of Object.entries(colorMap)) {
    if (p.includes(key)) return colors;
  }
  const catColors = {
    gaming: ['#10b981', '#059669'],
    vod: ['#ef4444', '#dc2626'],
    ai: ['#06b6d4', '#0891b2'],
    music: ['#ec4899', '#db2777'],
  };
  return catColors[(category || '').toLowerCase()] || colorMap.default;
};

const getPlatformIcon = (platform, category) => {
  const iconMap = {
    netflix: 'play-circle',
    spotify: 'musical-notes',
    chatgpt: 'chatbubble-ellipses',
    xbox: 'game-controller',
    playstation: 'game-controller',
    disney: 'play-circle',
    youtube: 'logo-youtube',
  };
  const p = (platform || '').toLowerCase();
  for (const [key, icon] of Object.entries(iconMap)) {
    if (p.includes(key)) return icon;
  }
  const catIcons = {
    gaming: 'game-controller',
    vod: 'play-circle',
    ai: 'flash',
    music: 'musical-notes',
  };
  return catIcons[(category || '').toLowerCase()] || 'cube';
};

const STATUS_CONFIG = {
  pending: { bg: '#fef3c7', text: '#92400e', label: 'Pending', icon: 'time' },
  paid: { bg: '#d1fae5', text: '#065f46', label: 'Paid', icon: 'checkmark-circle' },
  completed: { bg: '#dbeafe', text: '#1e40af', label: 'Completed', icon: 'checkmark-done-circle' },
  disputed: { bg: '#fee2e2', text: '#991b1b', label: 'Disputed', icon: 'alert-circle' },
  refunded: { bg: '#f3f4f6', text: '#374151', label: 'Refunded', icon: 'return-down-back' },
};

const formatDuration = (d) => {
  if (!d) return '—';
  const map = {
    '1_month': '1 Month',
    '3_months': '3 Months',
    '6_months': '6 Months',
    '12_months': '12 Months',
    lifetime: 'Lifetime',
  };
  return map[d] || d.replace(/_/g, ' ');
};

const formatDate = (dateString) => {
  if (!dateString) return '—';
  return new Date(dateString).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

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
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [deadline]);

  return timeLeft;
}

export default function OrderDetailScreen({ navigation, route }) {
  const { order: passedOrder } = route.params;
  const insets = useSafeAreaInsets();
  const [order, setOrder] = useState(passedOrder);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchOrder = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('orders')
        .select(`
            *,
            listing:listings!listing_id (
              id, price, currency, region, delivery_type, duration,
              product:products!product_id (
                id, name, platform, category, image_url, description
              )
            ),
            seller:profiles!seller_id ( id, full_name, shop_name, avatar_url, shop_avatar_url ),
            buyer:profiles!buyer_id ( id, full_name, email, avatar_url )
          `)
        .eq('id', passedOrder.id)
        .single();

      if (!error && data) setOrder(data);
    } catch (_) {}
    setLoading(false);
  }, [passedOrder.id]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchOrder();
    setRefreshing(false);
  }, [fetchOrder]);

  // Fetch full order with product details
  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const product = order.listing?.product;
  const listing = order.listing;
  const seller = order.seller;
  const buyer = order.buyer;
  const statusInfo = STATUS_CONFIG[order.status] || STATUS_CONFIG.pending;
  const platformColors = getPlatformColors(product?.platform, product?.category);
  const platformIcon = getPlatformIcon(product?.platform, product?.category);

  const escrowDeadline = order.escrow_release_at
    ? new Date(order.escrow_release_at)
    : order.created_at
      ? new Date(new Date(order.created_at).getTime() + 48 * 60 * 60 * 1000)
      : null;
  const isWithinEscrow = escrowDeadline ? new Date() < escrowDeadline : false;
  const countdown = useEscrowCountdown(
    order.status === 'paid' && isWithinEscrow ? escrowDeadline : null,
  );

  if (loading) {
    return (
      <AnimatedScreen>
        <View style={[styles.container, { paddingTop: insets.top }]}>
          <StatusBar barStyle="light-content" />
          <ActivityIndicator size="large" color="#06b6d4" style={{ marginTop: 80 }} />
        </View>
      </AnimatedScreen>
    );
  }

  return (
    <AnimatedScreen>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />

        {/* Gradient Header */}
        <LinearGradient colors={platformColors} style={[styles.headerGradient, { paddingTop: insets.top + 12 }]}>
          <View style={styles.headerRow}>
            <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Order Details</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Product hero */}
          <View style={styles.heroSection}>
            {product?.image_url ? (
              <Image source={{ uri: product.image_url }} style={styles.heroImage} contentFit="cover" cachePolicy="memory-disk" />
            ) : (
              <View style={styles.heroIconBox}>
                <Ionicons name={platformIcon} size={40} color="#ffffff" />
              </View>
            )}
            <Text style={styles.heroName} numberOfLines={2}>
              {product?.name || 'Unknown Product'}
            </Text>
            <Text style={styles.heroPlatform}>{product?.platform || 'Unknown'}</Text>
          </View>
        </LinearGradient>

        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
          showsVerticalScrollIndicator={false}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#06b6d4" colors={['#06b6d4']} />}
        >
          {/* Status Card */}
          <View style={styles.card}>
            <View style={styles.statusRow}>
              <View style={[styles.statusBadge, { backgroundColor: statusInfo.bg }]}>
                <Ionicons name={statusInfo.icon} size={16} color={statusInfo.text} />
                <Text style={[styles.statusBadgeText, { color: statusInfo.text }]}>
                  {statusInfo.label}
                </Text>
              </View>
              <Text style={styles.orderId}>#{order.id.slice(0, 8).toUpperCase()}</Text>
            </View>

            {/* Escrow */}
            {order.status === 'paid' && isWithinEscrow && (
              <View style={styles.escrowBar}>
                <Ionicons name="shield-checkmark" size={16} color="#10b981" />
                <Text style={styles.escrowText}>Escrow protection active</Text>
                <Text style={styles.escrowTimer}>{countdown}</Text>
              </View>
            )}
            {order.status === 'paid' && !isWithinEscrow && (
              <View style={[styles.escrowBar, { backgroundColor: 'rgba(59,130,246,0.1)' }]}>
                <Ionicons name="checkmark-circle" size={16} color="#3b82f6" />
                <Text style={[styles.escrowText, { color: '#3b82f6' }]}>Escrow released</Text>
              </View>
            )}

            {/* Disputed banner */}
            {order.status === 'disputed' && (
              <View style={styles.disputeBanner}>
                <Ionicons name="alert-circle" size={16} color="#ef4444" />
                <Text style={styles.disputeBannerText}>
                  {order.dispute_status === 'open'
                    ? 'Dispute under review'
                    : order.dispute_status === 'resolved_buyer'
                      ? 'Resolved — refund issued'
                      : order.dispute_status === 'resolved_seller'
                        ? 'Resolved — released to seller'
                        : 'Dispute submitted'}
                </Text>
              </View>
            )}
          </View>

          {/* Order Info */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Order Information</Text>
            <DetailRow label="Order ID" value={order.id.slice(0, 8).toUpperCase()} icon="receipt" />
            <DetailRow label="Date" value={formatDate(order.created_at)} icon="calendar" />
            <DetailRow label="Amount" value={`$${parseFloat(order.amount).toFixed(2)} ${order.currency || 'USD'}`} icon="cash" highlight />
            {/* Payment row with logo */}
            <View style={styles.detailRow}>
              <View style={styles.detailLeft}>
                <Image
                  source={order.payment_method === 'aba_pay'
                    ? require('../../assets/images/aba.png')
                    : require('../../assets/images/stripe.png')}
                  style={{ width: 18, height: 18, borderRadius: 9 }}
                  contentFit="cover"
                />
                <Text style={styles.detailLabel}>Payment</Text>
              </View>
              <Text style={styles.detailValue}>
                {order.payment_method === 'aba_pay' ? 'ABA Pay' : 'Stripe'}
              </Text>
            </View>
            {order.completed_at && (
              <DetailRow label="Completed" value={formatDate(order.completed_at)} icon="checkmark-done" />
            )}
          </View>

          {/* Product Details */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Product Details</Text>
            <DetailRow label="Platform" value={product?.platform || '—'} icon="logo-apple-appstore" />
            <DetailRow label="Category" value={(product?.category || '—').toUpperCase()} icon="grid" />
            <DetailRow label="Region" value={(listing?.region || 'Global').replace(/^./, c => c.toUpperCase())} icon="globe" />
            <DetailRow label="Duration" value={formatDuration(listing?.duration)} icon="time" />
            <DetailRow
              label="Delivery"
              value={(listing?.delivery_type || 'instant').replace(/^./, c => c.toUpperCase())}
              icon={listing?.delivery_type === 'manual' ? 'person' : 'flash'}
            />
          </View>

          {/* Seller Info */}
          {seller && (
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Seller</Text>
              <View style={styles.personRow}>
                {seller.shop_avatar_url ? (
                  <Image source={{ uri: seller.shop_avatar_url }} style={styles.avatar} cachePolicy="memory-disk" />
                ) : (
                  <View style={[styles.avatar, styles.avatarPlaceholder]}>
                    <Ionicons name="storefront" size={18} color="#06b6d4" />
                  </View>
                )}
                <View style={styles.personInfo}>
                  <Text style={styles.personName}>
                    {seller.shop_name || 'Unknown Shop'}
                  </Text>
                </View>
              </View>
            </View>
          )}

          {/* Timeline */}
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Timeline</Text>
            <TimelineItem
              icon="cart"
              label="Order Placed"
              date={formatDate(order.created_at)}
              active
            />
            {(order.status === 'paid' || order.status === 'completed' || order.status === 'disputed') && (
              <TimelineItem
                icon="checkmark-circle"
                label="Payment Confirmed"
                date={formatDate(order.created_at)}
                active
              />
            )}
            {order.status === 'disputed' && (
              <TimelineItem icon="alert-circle" label="Dispute Filed" date="" active color="#ef4444" />
            )}
            {order.status === 'completed' && (
              <TimelineItem
                icon="checkmark-done-circle"
                label="Completed"
                date={formatDate(order.completed_at)}
                active
                color="#3b82f6"
              />
            )}
            {order.status === 'refunded' && (
              <TimelineItem icon="return-down-back" label="Refunded" date="" active color="#6b7280" />
            )}
          </View>
        </ScrollView>
      </View>
    </AnimatedScreen>
  );
}

function DetailRow({ label, value, icon, highlight }) {
  return (
    <View style={styles.detailRow}>
      <View style={styles.detailLeft}>
        <Ionicons name={icon} size={16} color="#9ca3af" />
        <Text style={styles.detailLabel}>{label}</Text>
      </View>
      <Text style={[styles.detailValue, highlight && { color: '#06b6d4', fontWeight: '700' }]}>
        {value}
      </Text>
    </View>
  );
}

function TimelineItem({ icon, label, date, active, color = '#10b981' }) {
  return (
    <View style={styles.timelineItem}>
      <View style={styles.timelineIconCol}>
        <View style={[styles.timelineDot, active && { backgroundColor: color }]}>
          <Ionicons name={icon} size={14} color={active ? '#fff' : '#9ca3af'} />
        </View>
        <View style={styles.timelineLine} />
      </View>
      <View style={styles.timelineContent}>
        <Text style={[styles.timelineLabel, active && { color: '#ffffff' }]}>{label}</Text>
        {date ? <Text style={styles.timelineDate}>{date}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  // Header
  headerGradient: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    zIndex: 10,
    elevation: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backButton: {
    padding: 4,
    width: 40,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  heroSection: {
    alignItems: 'center',
  },
  heroImage: {
    width: 72,
    height: 72,
    borderRadius: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.3)',
  },
  heroIconBox: {
    width: 72,
    height: 72,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 4,
  },
  heroPlatform: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.7)',
  },
  // Scroll
  scrollView: {
    flex: 1,
    marginTop: -16,
  },
  scrollContent: {
    paddingTop: 28,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  // Card
  card: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: 'rgba(255,255,255,0.5)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 14,
  },
  // Status
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
  },
  statusBadgeText: {
    fontSize: 13,
    fontWeight: '700',
  },
  orderId: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.4)',
    fontWeight: '600',
  },
  // Escrow
  escrowBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(16,185,129,0.1)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
    gap: 8,
  },
  escrowText: {
    flex: 1,
    fontSize: 12,
    color: '#10b981',
    fontWeight: '500',
  },
  escrowTimer: {
    fontSize: 13,
    color: '#10b981',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  disputeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(239,68,68,0.1)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 12,
    gap: 8,
  },
  disputeBannerText: {
    flex: 1,
    fontSize: 12,
    color: '#ef4444',
    fontWeight: '500',
  },
  // Detail rows
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  detailLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  detailLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
  },
  detailValue: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '600',
  },
  // Person
  personRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
  },
  avatarPlaceholder: {
    backgroundColor: 'rgba(6,182,212,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  personInfo: {
    flex: 1,
  },
  personName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
  },
  personSub: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 2,
  },
  // Timeline
  timelineItem: {
    flexDirection: 'row',
    minHeight: 48,
  },
  timelineIconCol: {
    alignItems: 'center',
    marginRight: 12,
    width: 28,
  },
  timelineDot: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: 4,
  },
  timelineContent: {
    flex: 1,
    paddingBottom: 16,
  },
  timelineLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    fontWeight: '500',
  },
  timelineDate: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.3)',
    marginTop: 2,
  },
});
