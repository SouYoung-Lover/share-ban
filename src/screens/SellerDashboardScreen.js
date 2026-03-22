import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  Linking,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { getSellerStats, getMyListings, getSellerOrders, getMyKYC, updateMyProfile, uploadAvatar } from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function SellerDashboardScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, profile, refreshProfile } = useAuth();
  const [stats, setStats] = useState(null);
  const [listings, setListings] = useState([]);
  const [recentOrders, setRecentOrders] = useState([]);
  const [kycData, setKycData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // Shop profile modal state
  const [shopModalVisible, setShopModalVisible] = useState(false);
  const [editShopName, setEditShopName] = useState('');
  const [savingShop, setSavingShop] = useState(false);
  const [uploadingShopAvatar, setUploadingShopAvatar] = useState(false);

  const loadData = async () => {
    const [statsResult, listingsResult, ordersResult, kycResult] = await Promise.all([
      getSellerStats(),
      getMyListings(),
      getSellerOrders(),
      getMyKYC(),
    ]);

    if (statsResult.data) setStats(statsResult.data);
    if (listingsResult.data) setListings(listingsResult.data.slice(0, 2));
    if (ordersResult.data) setRecentOrders(ordersResult.data.slice(0, 2));
    if (kycResult.data) setKycData(kycResult.data);
    
    setIsLoading(false);
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const formatCurrency = (amount) => {
    return `$${(amount || 0).toFixed(2)}`;
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'completed':
        return '#10b981';
      case 'pending':
        return '#f59e0b';
      case 'in_escrow':
        return '#3b82f6';
      case 'refunded':
      case 'disputed':
        return '#ef4444';
      default:
        return '#6b7280';
    }
  };

  // Shop avatar: use shop_avatar_url, fallback to user avatar
  const shopAvatarUrl = profile?.shop_avatar_url || profile?.avatar_url || user?.user_metadata?.avatar_url || user?.user_metadata?.picture;
  const shopName = profile?.shop_name || kycData?.business_name || profile?.full_name || 'Your Store';

  const openShopModal = () => {
    setEditShopName(profile?.shop_name || '');
    setShopModalVisible(true);
  };

  const handleSaveShopName = async () => {
    if (!editShopName.trim()) {
      Alert.alert('Error', 'Shop name cannot be empty.');
      return;
    }
    setSavingShop(true);
    try {
      const { error } = await updateMyProfile({ shop_name: editShopName.trim() });
      if (error) throw error;
      refreshProfile();
      Alert.alert('Success', 'Shop name updated!');
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to update shop name.');
    } finally {
      setSavingShop(false);
    }
  };

  const handleChangeShopAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please allow access to your photo library.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.6,
    });
    if (result.canceled) return;

    setUploadingShopAvatar(true);
    try {
      const { error } = await uploadAvatar(result.assets[0].uri, 'shop_avatar_url');
      if (error) throw error;
      refreshProfile();
    } catch (err) {
      Alert.alert('Upload Failed', err.message || 'Could not update shop logo.');
    } finally {
      setUploadingShopAvatar(false);
    }
  };

  if (isLoading) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <ActivityIndicator size="large" color="#06b6d4" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation.goBack()}
          >
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>Seller Dashboard</Text>
            <Text style={styles.businessName}>
              {shopName}
            </Text>
          </View>
          <TouchableOpacity
            style={styles.shopAvatarButton}
            onPress={openShopModal}
          >
            {shopAvatarUrl ? (
              <Image source={{ uri: shopAvatarUrl }} style={styles.shopAvatarImage} cachePolicy="memory-disk" />
            ) : (
              <Ionicons name="storefront" size={20} color="#06b6d4" />
            )}
          </TouchableOpacity>
        </View>

        {/* Revenue Card - Full Width */}
        <LinearGradient
          colors={['#0891b2', '#06b6d4']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.revenueCard}
        >
          <Text style={styles.revenueLabel}>Total Revenue</Text>
          <Text style={styles.revenueValue}>{formatCurrency(stats?.totalRevenue)}</Text>
        </LinearGradient>

        {/* Secondary Stats Row */}
        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats?.totalOrders || 0}</Text>
            <Text style={styles.statLabel}>Orders</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {((stats?.totalKeys || 0) - (stats?.availableKeys || 0))}
            </Text>
            <Text style={styles.statLabel}>Keys Sold</Text>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#06b6d4" colors={['#06b6d4']} />
        }
      >
        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.navigate('AddListing')}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#ecfeff' }]}>
                <Ionicons name="add-circle" size={28} color="#06b6d4" />
              </View>
              <Text style={styles.actionText}>Add Listing</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.navigate('SellerInventory')}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#f0fdf4' }]}>
                <Ionicons name="layers" size={28} color="#10b981" />
              </View>
              <Text style={styles.actionText}>Inventory</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.navigate('SellerOrders')}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#fef3c7' }]}>
                <Ionicons name="receipt" size={28} color="#f59e0b" />
              </View>
              <Text style={styles.actionText}>Orders</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionCard}
              onPress={() => navigation.navigate('SellerEarnings')}
            >
              <View style={[styles.actionIcon, { backgroundColor: '#ede9fe' }]}>
                <Ionicons name="wallet" size={28} color="#7c3aed" />
              </View>
              <Text style={styles.actionText}>Earnings</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Performance Summary */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Performance</Text>
          <View style={styles.performanceCard}>
            <View style={styles.performanceRow}>
              <View style={styles.performanceItem}>
                <Ionicons name="star" size={20} color="#f59e0b" />
                <Text style={styles.performanceValue}>
                  {stats?.averageRating?.toFixed(1) || 'N/A'}
                </Text>
                <Text style={styles.performanceLabel}>Rating</Text>
              </View>
              <View style={styles.performanceDivider} />
              <View style={styles.performanceItem}>
                <Ionicons name="checkmark-circle" size={20} color="#10b981" />
                <Text style={styles.performanceValue}>
                  {stats?.completionRate || 0}%
                </Text>
                <Text style={styles.performanceLabel}>Completion</Text>
              </View>
              <View style={styles.performanceDivider} />
              <View style={styles.performanceItem}>
                <Ionicons name="time" size={20} color="#3b82f6" />
                <Text style={styles.performanceValue}>
                  {stats?.avgDeliveryTime || '< 1h'}
                </Text>
                <Text style={styles.performanceLabel}>Avg. Delivery</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Recent Orders */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Recent Orders</Text>
            <TouchableOpacity onPress={() => navigation.navigate('SellerOrders')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>

          {recentOrders.length > 0 ? (
            recentOrders.slice(0, 2).map((order) => (
              <TouchableOpacity
                key={order.id}
                style={styles.orderCard}
                onPress={() => navigation.navigate('OrderDetail', { order })}
              >
                <View style={styles.orderInfo}>
                  <Text style={styles.orderProduct} numberOfLines={1}>
                    {order.listing?.product?.name || 'Product'}
                  </Text>
                  <Text style={styles.orderDate}>
                    {new Date(order.created_at).toLocaleDateString()}
                  </Text>
                </View>
                <View style={styles.orderRight}>
                  <Text style={styles.orderAmount}>
                    {formatCurrency(parseFloat(order.amount))}
                  </Text>
                  <View
                    style={[
                      styles.orderStatus,
                      { backgroundColor: getStatusColor(order.status) + '20' },
                    ]}
                  >
                    <Text
                      style={[
                        styles.orderStatusText,
                        { color: getStatusColor(order.status) },
                      ]}
                    >
                      {order.status?.replace('_', ' ')}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="receipt-outline" size={40} color="#6b7280" />
              <Text style={styles.emptyText}>No orders yet</Text>
            </View>
          )}
        </View>

        {/* Active Listings */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Your Listings</Text>
            <TouchableOpacity onPress={() => navigation.navigate('SellerInventory')}>
              <Text style={styles.seeAllText}>See All</Text>
            </TouchableOpacity>
          </View>

          {listings.length > 0 ? (
            listings.slice(0, 2).map((listing) => (
              <TouchableOpacity
                key={listing.id}
                style={styles.listingCard}
                onPress={() =>
                  navigation.navigate('ListingDetail', { listingId: listing.id })
                }
              >
                <Image
                  source={{
                    uri:
                      listing.product?.image_url ||
                      'https://via.placeholder.com/60x60/06b6d4/ffffff?text=No+Image',
                  }}
                  style={styles.listingImage}
                  contentFit="cover"
                  cachePolicy="memory-disk"
                />
                <View style={styles.listingInfo}>
                  <Text style={styles.listingName} numberOfLines={1}>
                    {listing.product?.name || 'Product'}
                  </Text>
                  <Text style={styles.listingPrice}>
                    {formatCurrency(listing.price)}
                  </Text>
                  <Text style={styles.listingStock}>
                    {listing.available_keys || 0} keys available
                  </Text>
                </View>
                <View
                  style={[
                    styles.listingStatus,
                    {
                      backgroundColor:
                        listing.is_active ? '#d1fae5' : '#fee2e2',
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.listingStatusText,
                      { color: listing.is_active ? '#10b981' : '#ef4444' },
                    ]}
                  >
                    {listing.is_active ? 'Active' : 'Inactive'}
                  </Text>
                </View>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Ionicons name="pricetag-outline" size={40} color="#6b7280" />
              <Text style={styles.emptyText}>No listings yet</Text>
              <TouchableOpacity
                style={styles.emptyButton}
                onPress={() => navigation.navigate('AddListing')}
              >
                <Text style={styles.emptyButtonText}>Create Your First Listing</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Pending Payouts Notice */}
        {stats?.pendingRevenue > 0 && (
          <View style={styles.payoutNotice}>
            <Ionicons name="time-outline" size={24} color="#f59e0b" />
            <View style={styles.payoutContent}>
              <Text style={styles.payoutTitle}>Pending Payout</Text>
              <Text style={styles.payoutAmount}>
                {formatCurrency(stats.pendingRevenue)} will be available after escrow
              </Text>
            </View>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Shop Profile Modal */}
      <Modal
        visible={shopModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShopModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Shop Profile</Text>
              <TouchableOpacity onPress={() => setShopModalVisible(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              {/* Shop Avatar */}
              <View style={styles.shopAvatarSection}>
                <TouchableOpacity onPress={handleChangeShopAvatar} activeOpacity={0.7} disabled={uploadingShopAvatar}>
                  <View style={styles.shopAvatarLarge}>
                    {uploadingShopAvatar ? (
                      <ActivityIndicator size="small" color="#06b6d4" />
                    ) : shopAvatarUrl ? (
                      <Image source={{ uri: shopAvatarUrl }} style={styles.shopAvatarLargeImage} cachePolicy="memory-disk" />
                    ) : (
                      <Ionicons name="storefront" size={40} color="#06b6d4" />
                    )}
                    <View style={styles.shopAvatarBadge}>
                      <Ionicons name="camera" size={14} color="#fff" />
                    </View>
                  </View>
                </TouchableOpacity>
                <Text style={styles.shopAvatarHint}>Tap to change shop logo</Text>
              </View>

              {/* Shop Name (read-only) */}
              <Text style={styles.fieldLabel}>Shop Name</Text>
              <View style={styles.fieldRow}>
                <Text style={[styles.fieldInput, { color: '#ffffff' }]}>{profile?.shop_name || '—'}</Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6, marginBottom: 8 }}>
                <Ionicons name="information-circle-outline" size={14} color="#9ca3af" />
                <Text style={{ fontSize: 12, color: '#9ca3af' }}>To change your shop name, please contact admin through the Help Center.</Text>
              </View>

              {/* KYC Registered Info (read-only) */}
              {kycData && (
                <View style={styles.kycSection}>
                  <Text style={styles.kycSectionTitle}>Registered Info</Text>

                  <View style={styles.kycRow}>
                    <Ionicons name="business-outline" size={18} color="#9ca3af" />
                    <View style={styles.kycRowText}>
                      <Text style={styles.kycLabel}>Business Name</Text>
                      <Text style={styles.kycValue}>{kycData.business_name || '—'}</Text>
                    </View>
                  </View>

                  <View style={styles.kycRow}>
                    <Ionicons name="briefcase-outline" size={18} color="#9ca3af" />
                    <View style={styles.kycRowText}>
                      <Text style={styles.kycLabel}>Business Type</Text>
                      <Text style={styles.kycValue}>{kycData.business_type?.replace('_', ' ') || '—'}</Text>
                    </View>
                  </View>

                  <View style={styles.kycRow}>
                    <Ionicons name="globe-outline" size={18} color="#9ca3af" />
                    <View style={styles.kycRowText}>
                      <Text style={styles.kycLabel}>Country</Text>
                      <Text style={styles.kycValue}>{kycData.country || '—'}</Text>
                    </View>
                  </View>

                  <View style={styles.kycRow}>
                    <Ionicons name="call-outline" size={18} color="#9ca3af" />
                    <View style={styles.kycRowText}>
                      <Text style={styles.kycLabel}>Phone</Text>
                      <Text style={styles.kycValue}>{kycData.phone || '—'}</Text>
                    </View>
                  </View>

                  <View style={styles.kycRow}>
                    <Ionicons name="checkmark-circle-outline" size={18} color={kycData.status === 'approved' ? '#10b981' : '#f59e0b'} />
                    <View style={styles.kycRowText}>
                      <Text style={styles.kycLabel}>KYC Status</Text>
                      <Text style={[styles.kycValue, { color: kycData.status === 'approved' ? '#10b981' : '#f59e0b' }]}>
                        {kycData.status?.charAt(0).toUpperCase() + kycData.status?.slice(1) || '—'}
                      </Text>
                    </View>
                  </View>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 24,
    backgroundColor: '#000000',
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 4,
  },
  businessName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  shopAvatarButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  shopAvatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  revenueCard: {
    borderRadius: 16,
    padding: 24,
    marginBottom: 12,
    alignItems: 'center',
  },
  revenueLabel: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginBottom: 8,
  },
  revenueValue: {
    fontSize: 24,
    fontWeight: '800',
    color: '#ffffff',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#9ca3af',
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
  },
  seeAllText: {
    fontSize: 14,
    color: '#06b6d4',
    fontWeight: '500',
    marginBottom: 12,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  actionCard: {
    width: '47%',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#e5e7eb',
  },
  performanceCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  performanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  performanceItem: {
    alignItems: 'center',
    flex: 1,
  },
  performanceValue: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginTop: 8,
    marginBottom: 4,
  },
  performanceLabel: {
    fontSize: 12,
    color: '#9ca3af',
  },
  performanceDivider: {
    width: 1,
    height: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  orderCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  orderInfo: {
    flex: 1,
  },
  orderProduct: {
    fontSize: 14,
    fontWeight: '500',
    color: '#e5e7eb',
    marginBottom: 4,
  },
  orderDate: {
    fontSize: 12,
    color: '#6b7280',
  },
  orderRight: {
    alignItems: 'flex-end',
  },
  orderAmount: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  orderStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  orderStatusText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  listingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  listingImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#f3f4f6',
  },
  listingInfo: {
    flex: 1,
    marginLeft: 12,
  },
  listingName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#e5e7eb',
    marginBottom: 2,
  },
  listingPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#06b6d4',
    marginBottom: 2,
  },
  listingStock: {
    fontSize: 12,
    color: '#6b7280',
  },
  listingStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  listingStatusText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 8,
    marginBottom: 16,
  },
  emptyButton: {
    backgroundColor: '#06b6d4',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  emptyButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  payoutNotice: {
    flexDirection: 'row',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.3)',
  },
  payoutContent: {
    flex: 1,
    marginLeft: 12,
  },
  payoutTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fbbf24',
    marginBottom: 4,
  },
  payoutAmount: {
    fontSize: 12,
    color: '#f59e0b',
  },
  // Shop Profile Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#141414',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
  },
  shopAvatarSection: {
    alignItems: 'center',
    marginBottom: 24,
  },
  shopAvatarLarge: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: '#1a1a1a',
    borderWidth: 2,
    borderColor: '#06b6d4',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  shopAvatarLargeImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  shopAvatarBadge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#06b6d4',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#141414',
  },
  shopAvatarHint: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 8,
  },
  fieldLabel: {
    fontSize: 13,
    color: '#9ca3af',
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  fieldRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  fieldInput: {
    flex: 1,
    backgroundColor: '#1a1a1a',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#ffffff',
  },
  saveButton: {
    backgroundColor: '#06b6d4',
    borderRadius: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
  kycSection: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
    paddingTop: 20,
    marginBottom: 24,
  },
  kycSectionTitle: {
    fontSize: 13,
    color: '#9ca3af',
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 16,
  },
  kycRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 16,
  },
  kycRowText: {
    flex: 1,
  },
  kycLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 2,
  },
  kycValue: {
    fontSize: 15,
    color: '#e5e7eb',
    fontWeight: '500',
  },
});
