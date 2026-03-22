import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  FlatList,
  StatusBar,
  RefreshControl,
  ActivityIndicator,
  Alert,
  TextInput,
  Modal,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  ScrollView,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AnimatedScreen from '../components/AnimatedScreen';
import {
  getMyListings,
  updateListing,
  deleteListing,
  getSubscriptionKeys,
} from '../services/api';

export default function SellerInventoryScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [listings, setListings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all'); // 'all', 'active', 'inactive'
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showSortModal, setShowSortModal] = useState(false);

  // Edit modal state
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingListing, setEditingListing] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Keys modal state
  const [showKeysModal, setShowKeysModal] = useState(false);
  const [viewingListing, setViewingListing] = useState(null);
  const [listingKeys, setListingKeys] = useState([]);
  const [loadingKeys, setLoadingKeys] = useState(false);

  const loadListings = async () => {
    const { data, error } = await getMyListings();
    if (data) {
      setListings(data);
    }
    setIsLoading(false);
    setRefreshing(false);
  };

  useFocusEffect(
    useCallback(() => {
      loadListings();
    }, [])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadListings();
  };

  const CATEGORY_LABELS = {
    vod:    { label: 'Streaming', icon: 'tv' },
    gaming: { label: 'Gaming',    icon: 'game-controller' },
    ai:     { label: 'AI Tools',  icon: 'flash' },
    music:  { label: 'Music',     icon: 'musical-notes' },
  };

  const availableCategories = useMemo(() => {
    const cats = new Set();
    listings.forEach((l) => { if (l.product?.category) cats.add(l.product.category); });
    return Array.from(cats).sort();
  }, [listings]);

  const filteredListings = useMemo(() => {
    let result = listings.filter((listing) => {
      if (filter === 'active' && !listing.is_active) return false;
      if (filter === 'inactive' && listing.is_active) return false;
      if (categoryFilter !== 'all' && listing.product?.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const productName = listing.product?.name?.toLowerCase() || '';
        if (!productName.includes(query)) return false;
      }
      return true;
    });
    return [...result].sort((a, b) => {
      switch (sortBy) {
        case 'newest':    return new Date(b.created_at) - new Date(a.created_at);
        case 'oldest':    return new Date(a.created_at) - new Date(b.created_at);
        case 'price_asc': return (a.price || 0) - (b.price || 0);
        case 'price_desc':return (b.price || 0) - (a.price || 0);
        case 'keys_desc': return (b.available_keys || 0) - (a.available_keys || 0);
        case 'sold_desc': return (b.total_sold || 0) - (a.total_sold || 0);
        case 'name_asc':  return (a.product?.name || '').localeCompare(b.product?.name || '');
        case 'name_desc': return (b.product?.name || '').localeCompare(a.product?.name || '');
        default:          return 0;
      }
    });
  }, [listings, filter, categoryFilter, searchQuery, sortBy]);

  // Format duration for display - defined early so it can be used in handlers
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

  const handleToggleActive = async (listing) => {
    const newStatus = !listing.is_active;
    const { error } = await updateListing(listing.id, { is_active: newStatus });

    if (error) {
      Alert.alert('Error', error.message || 'Failed to update listing');
      return;
    }

    // Update local state
    setListings(
      listings.map((l) =>
        l.id === listing.id ? { ...l, is_active: newStatus } : l
      )
    );
  };

  const handleDelete = (listing) => {
    const productName = listing.product?.name || listing.products?.name || 'this listing';
    const durationDisplay = formatDuration(listing.duration);
    Alert.alert(
      'Delete Listing',
      `Are you sure you want to delete "${productName} + ${durationDisplay}"? This action cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const { error } = await deleteListing(listing.id);
            if (error) {
              Alert.alert('Error', error.message || 'Failed to delete listing');
              return;
            }
            setListings(listings.filter((l) => l.id !== listing.id));
          },
        },
      ]
    );
  };

  const handleEdit = (listing) => {
    setEditingListing(listing);
    setEditPrice(listing.price.toString());
    setShowEditModal(true);
  };

  const handleSaveEdit = async () => {
    if (!editPrice || parseFloat(editPrice) <= 0) {
      Alert.alert('Error', 'Please enter a valid price');
      return;
    }

    setIsSaving(true);
    const { error } = await updateListing(editingListing.id, {
      price: parseFloat(editPrice),
    });

    setIsSaving(false);

    if (error) {
      Alert.alert('Error', error.message || 'Failed to update price');
      return;
    }

    // Update local state
    setListings(
      listings.map((l) =>
        l.id === editingListing.id ? { ...l, price: parseFloat(editPrice) } : l
      )
    );
    setShowEditModal(false);
  };

  const handleViewKeys = async (listing) => {
    setViewingListing(listing);
    setShowKeysModal(true);
    setLoadingKeys(true);

    const { data, error } = await getSubscriptionKeys(listing.id);
    if (data) {
      setListingKeys(data);
    } else {
      setListingKeys([]);
    }
    setLoadingKeys(false);
  };

  const formatCurrency = (amount) => {
    return `$${(amount || 0).toFixed(2)}`;
  };

  const renderListingCard = ({ item }) => (
    <View style={styles.listingCard}>
      <View style={styles.listingHeader}>
        <Image
          source={{
            uri: item.product?.image_url || 'https://via.placeholder.com/60x60/06b6d4/ffffff?text=No+Image',
          }}
          style={styles.listingImage}
          contentFit="cover"
          cachePolicy="memory-disk"
        />
        <View style={styles.listingInfo}>
          <Text style={styles.listingName} numberOfLines={1}>
            {item.product?.name || 'Product'} + {formatDuration(item.duration)}
          </Text>
          <Text style={styles.listingRegion}>
            {item.region?.toUpperCase() || 'GLOBAL'} • {item.product?.platform || 'Digital Key'}
          </Text>
          <View style={styles.priceRow}>
            <Text style={styles.listingPrice}>{formatCurrency(item.price)}</Text>
            <View
              style={[
                styles.statusBadge,
                { backgroundColor: item.is_active ? 'rgba(16, 185, 129, 0.15)' : 'rgba(239, 68, 68, 0.15)' },
              ]}
            >
              <Text
                style={[
                  styles.statusText,
                  { color: item.is_active ? '#10b981' : '#ef4444' },
                ]}
              >
                {item.is_active ? 'Active' : 'Inactive'}
              </Text>
            </View>
          </View>
        </View>
      </View>

      <View style={styles.listingStats}>
        <View style={styles.statItem}>
          <Ionicons name="key-outline" size={16} color="#9ca3af" />
          <Text style={styles.statText}>
            {item.available_keys || 0} keys available
          </Text>
        </View>
        <View style={styles.statItem}>
          <Ionicons name="cart-outline" size={16} color="#9ca3af" />
          <Text style={styles.statText}>{item.total_sold || 0} sold</Text>
        </View>
      </View>

      <View style={styles.listingActions}>
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleEdit(item)}
        >
          <Ionicons name="pencil" size={18} color="#06b6d4" />
          <Text style={styles.actionButtonText}>Edit</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleViewKeys(item)}
        >
          <Ionicons name="key" size={18} color="#7c3aed" />
          <Text style={[styles.actionButtonText, { color: '#7c3aed' }]}>
            Keys
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleToggleActive(item)}
        >
          <Ionicons
            name={item.is_active ? 'pause-circle' : 'play-circle'}
            size={18}
            color={item.is_active ? '#f59e0b' : '#10b981'}
          />
          <Text
            style={[
              styles.actionButtonText,
              { color: item.is_active ? '#f59e0b' : '#10b981' },
            ]}
          >
            {item.is_active ? 'Pause' : 'Activate'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => handleDelete(item)}
        >
          <Ionicons name="trash" size={18} color="#ef4444" />
          <Text style={[styles.actionButtonText, { color: '#ef4444' }]}>
            Delete
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const SORT_OPTIONS = [
    { id: 'newest',     label: 'Newest First',      icon: 'time' },
    { id: 'oldest',     label: 'Oldest First',       icon: 'time-outline' },
    { id: 'price_asc',  label: 'Price: Low to High', icon: 'trending-up' },
    { id: 'price_desc', label: 'Price: High to Low', icon: 'trending-down' },
    { id: 'keys_desc',  label: 'Most Keys Available',icon: 'key' },
    { id: 'sold_desc',  label: 'Most Sold',          icon: 'cart' },
    { id: 'name_asc',   label: 'Name: A – Z',        icon: 'text' },
    { id: 'name_desc',  label: 'Name: Z – A',        icon: 'text-outline' },
  ];

  const renderSortModal = () => (
    <Modal
      visible={showSortModal}
      animationType="slide"
      transparent
      onRequestClose={() => setShowSortModal(false)}
    >
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setShowSortModal(false)}>
        <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()}
          style={[styles.modalContent, { paddingBottom: insets.bottom + 16, paddingTop: 4 }]}
        >
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Sort By</Text>
            <TouchableOpacity onPress={() => setShowSortModal(false)}>
              <Ionicons name="close" size={24} color="#9ca3af" />
            </TouchableOpacity>
          </View>
          {SORT_OPTIONS.map((opt) => (
            <TouchableOpacity
              key={opt.id}
              style={styles.sortOption}
              onPress={() => { setSortBy(opt.id); setShowSortModal(false); }}
            >
              <View style={styles.sortOptionLeft}>
                <Ionicons name={opt.icon} size={20} color={sortBy === opt.id ? '#06b6d4' : '#9ca3af'} />
                <Text style={[styles.sortOptionText, sortBy === opt.id && { color: '#06b6d4', fontWeight: '700' }]}>
                  {opt.label}
                </Text>
              </View>
              {sortBy === opt.id && <Ionicons name="checkmark-circle" size={20} color="#06b6d4" />}
            </TouchableOpacity>
          ))}
        </TouchableOpacity>
      </TouchableOpacity>
    </Modal>
  );

  const renderEditModal = () => (
    <Modal
      visible={showEditModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowEditModal(false)}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <TouchableWithoutFeedback onPress={() => setShowEditModal(false)}>
          <View style={styles.modalOverlay}>
            <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
              <View style={[styles.modalContent, { paddingBottom: insets.bottom + 16 }]}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>Edit Listing</Text>
                  <TouchableOpacity onPress={() => setShowEditModal(false)}>
                    <Ionicons name="close" size={24} color="#9ca3af" />
                  </TouchableOpacity>
                </View>

                {editingListing && (
                  <View style={styles.modalBody}>
                    <Text style={styles.editProductName}>
                      {editingListing.product?.name || editingListing.products?.name} + {formatDuration(editingListing.duration)}
                    </Text>

                    <View style={styles.editField}>
                      <Text style={styles.editLabel}>Price (USD)</Text>
                      <View style={styles.priceInput}>
                        <Text style={styles.currencySymbol}>$</Text>
                        <TextInput
                          style={styles.priceTextInput}
                          value={editPrice}
                          onChangeText={setEditPrice}
                          keyboardType="decimal-pad"
                          autoFocus
                        />
                      </View>
                    </View>

                    <TouchableOpacity
                      style={[styles.saveButton, isSaving && styles.saveButtonDisabled]}
                      onPress={handleSaveEdit}
                      disabled={isSaving}
                    >
                      {isSaving ? (
                        <ActivityIndicator color="#fff" />
                      ) : (
                        <Text style={styles.saveButtonText}>Save Changes</Text>
                      )}
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </Modal>
  );

  const renderKeysModal = () => (
    <Modal
      visible={showKeysModal}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowKeysModal(false)}
    >
      <View style={styles.modalOverlay}>
          <View style={[styles.keysModalContent, { paddingBottom: insets.bottom }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>
              Keys - {viewingListing?.products?.name}
            </Text>
            <TouchableOpacity onPress={() => setShowKeysModal(false)}>
              <Ionicons name="close" size={24} color="#9ca3af" />
            </TouchableOpacity>
          </View>

          {loadingKeys ? (
            <ActivityIndicator
              size="large"
              color="#06b6d4"
              style={{ marginTop: 40 }}
            />
          ) : listingKeys.length > 0 ? (
            <FlatList
              data={listingKeys}
              keyExtractor={(item) => item.id}
              renderItem={({ item }) => (
                <View style={styles.keyItem}>
                  <View style={styles.keyInfo}>
                    <Text style={styles.keyStatus}>
                      {item.status === 'available' ? '🟢 Available' : '🔴 Sold'}
                    </Text>
                    <Text style={styles.keyDate}>
                      Added: {new Date(item.created_at).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text style={styles.keyText}>
                    {item.status === 'sold'
                      ? '••••-••••-••••'
                      : item.encrypted_key?.substring(0, 20) + '...'}
                  </Text>
                </View>
              )}
              ListHeaderComponent={
                <View style={styles.keysHeader}>
                  <Text style={styles.keysCount}>
                    {listingKeys.filter((k) => k.status === 'available').length}{' '}
                    available / {listingKeys.length} total
                  </Text>
                </View>
              }
            />
          ) : (
            <View style={styles.emptyKeys}>
              <Ionicons name="key-outline" size={48} color="#6b7280" />
              <Text style={styles.emptyKeysText}>No keys found</Text>
              <TouchableOpacity
                style={styles.addKeysButton}
                onPress={() => {
                  setShowKeysModal(false);
                  navigation.navigate('AddKeys', { listingId: viewingListing?.id });
                }}
              >
                <Text style={styles.addKeysButtonText}>Add Keys</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );

  return (
    <AnimatedScreen>
    <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Header */}
      <LinearGradient
        colors={['#1a1a2e', '#16213e']}
        style={[styles.header, { paddingTop: insets.top + 16 }]}
      >
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>My Inventory</Text>
        <TouchableOpacity onPress={() => navigation.navigate('AddListing')}>
          <Ionicons name="add-circle" size={28} color="#06b6d4" />
        </TouchableOpacity>
      </LinearGradient>

      {/* Search and Filter */}
      <View style={styles.searchSection}>
        {/* Search bar + Sort button */}
        <View style={styles.searchRow}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#9ca3af" />
            <TextInput
              style={styles.searchInput}
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search listings..."
              placeholderTextColor="#999"
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={18} color="#9ca3af" />
              </TouchableOpacity>
            )}
          </View>
          <TouchableOpacity
            style={[styles.sortButton, sortBy !== 'newest' && styles.sortButtonActive]}
            onPress={() => setShowSortModal(true)}
          >
            <Ionicons name="funnel" size={18} color={sortBy !== 'newest' ? '#06b6d4' : '#9ca3af'} />
          </TouchableOpacity>
        </View>

        {/* Status filter pills */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pillsRow}>
          {[{ id: 'all', label: 'All' }, { id: 'active', label: 'Active' }, { id: 'inactive', label: 'Inactive' }].map((f) => (
            <TouchableOpacity
              key={f.id}
              style={[styles.filterTab, filter === f.id && styles.filterTabActive]}
              onPress={() => setFilter(f.id)}
            >
              <Text style={[styles.filterTabText, filter === f.id && styles.filterTabTextActive]}>{f.label}</Text>
            </TouchableOpacity>
          ))}

          {/* Category pills (from catalog) */}
          {availableCategories.length > 0 && (
            <View style={styles.pillDivider} />
          )}
          {availableCategories.length > 0 && (
            <TouchableOpacity
              key="cat-all"
              style={[styles.filterTab, categoryFilter === 'all' && styles.filterTabPlatformActive]}
              onPress={() => setCategoryFilter('all')}
            >
              <Text style={[styles.filterTabText, categoryFilter === 'all' && styles.filterTabTextActive]}>All Categories</Text>
            </TouchableOpacity>
          )}
          {availableCategories.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.filterTab, categoryFilter === cat && styles.filterTabPlatformActive]}
              onPress={() => setCategoryFilter(cat)}
            >
              <Ionicons
                name={CATEGORY_LABELS[cat]?.icon || 'cube-outline'}
                size={12}
                color={categoryFilter === cat ? '#fff' : '#9ca3af'}
                style={{ marginRight: 4 }}
              />
              <Text style={[styles.filterTabText, categoryFilter === cat && styles.filterTabTextActive]}>
                {CATEGORY_LABELS[cat]?.label || cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Listings */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#06b6d4" />
        </View>
      ) : (
        <FlatList
          data={filteredListings}
          keyExtractor={(item) => item.id}
          renderItem={renderListingCard}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#06b6d4" colors={['#06b6d4']} />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Ionicons name="layers-outline" size={64} color="#6b7280" />
              <Text style={styles.emptyTitle}>No listings found</Text>
              <Text style={styles.emptySubtitle}>
                {searchQuery
                  ? 'Try a different search term'
                  : 'Create your first listing to start selling'}
              </Text>
              {!searchQuery && (
                <TouchableOpacity
                  style={styles.createButton}
                  onPress={() => navigation.navigate('AddListing')}
                >
                  <Ionicons name="add" size={20} color="#fff" />
                  <Text style={styles.createButtonText}>Create Listing</Text>
                </TouchableOpacity>
              )}
            </View>
          }
        />
      )}

      {/* Modals */}
      {renderEditModal()}
      {renderKeysModal()}
      {renderSortModal()}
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  searchSection: {
    padding: 16,
    paddingBottom: 8,
    backgroundColor: '#141414',
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 10,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    paddingHorizontal: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#ffffff',
    paddingVertical: 10,
    marginLeft: 8,
  },
  sortButton: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sortButtonActive: {
    borderColor: '#06b6d4',
    backgroundColor: 'rgba(6,182,212,0.1)',
  },
  pillsRow: {
    flexDirection: 'row',
    paddingBottom: 8,
    gap: 8,
    alignItems: 'center',
  },
  pillDivider: {
    width: 1,
    height: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    marginHorizontal: 4,
  },
  filterTabs: {
    flexDirection: 'row',
    gap: 8,
  },
  filterTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  filterTabActive: {
    backgroundColor: '#06b6d4',
    borderColor: '#06b6d4',
  },
  filterTabPlatformActive: {
    backgroundColor: '#7c3aed',
    borderColor: '#7c3aed',
  },
  filterTabText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#9ca3af',
  },
  filterTabTextActive: {
    color: '#fff',
  },
  sortOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  sortOptionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sortOptionText: {
    fontSize: 15,
    color: '#d1d5db',
    fontWeight: '500',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    padding: 16,
  },
  listingCard: {
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    marginBottom: 12,
    overflow: 'hidden',
  },
  listingHeader: {
    flexDirection: 'row',
    padding: 12,
  },
  listingImage: {
    width: 60,
    height: 60,
    borderRadius: 8,
    backgroundColor: '#2a2a2a',
  },
  listingInfo: {
    flex: 1,
    marginLeft: 12,
  },
  listingName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  listingRegion: {
    fontSize: 12,
    color: '#9ca3af',
    marginBottom: 6,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  listingPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#06b6d4',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
  listingStats: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingBottom: 12,
    gap: 16,
  },
  statItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statText: {
    fontSize: 12,
    color: '#9ca3af',
  },
  listingActions: {
    flexDirection: 'row',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 4,
    borderRightWidth: 1,
    borderRightColor: 'rgba(255, 255, 255, 0.1)',
  },
  actionButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#06b6d4',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginBottom: 20,
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#06b6d4',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 6,
  },
  createButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
    // KeyboardAvoidingView handles pushing the sheet up on iOS
  },
  modalContent: {
    backgroundColor: '#1e1e1e',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  keysModalContent: {
    backgroundColor: '#1e1e1e',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '70%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    flex: 1,
  },
  modalBody: {
    padding: 16,
  },
  editProductName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#ffffff',
    marginBottom: 16,
  },
  editField: {
    marginBottom: 20,
  },
  editLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#d1d5db',
    marginBottom: 8,
  },
  priceInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 10,
    paddingHorizontal: 16,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: '600',
    color: '#9ca3af',
  },
  priceTextInput: {
    flex: 1,
    fontSize: 18,
    color: '#ffffff',
    paddingVertical: 14,
    marginLeft: 4,
  },
  saveButton: {
    backgroundColor: '#06b6d4',
    paddingVertical: 14,
    borderRadius: 10,
    alignItems: 'center',
  },
  saveButtonDisabled: {
    backgroundColor: '#374151',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  keysHeader: {
    padding: 12,
    backgroundColor: '#141414',
  },
  keysCount: {
    fontSize: 12,
    color: '#9ca3af',
    fontWeight: '500',
  },
  keyItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  keyInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  keyStatus: {
    fontSize: 12,
    fontWeight: '500',
  },
  keyDate: {
    fontSize: 11,
    color: '#6b7280',
  },
  keyText: {
    fontSize: 12,
    color: '#9ca3af',
    fontFamily: 'monospace',
  },
  emptyKeys: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyKeysText: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 12,
    marginBottom: 16,
  },
  addKeysButton: {
    backgroundColor: '#06b6d4',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  addKeysButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});
