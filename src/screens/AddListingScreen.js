import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
  TextInput,
  StatusBar,
  Alert,
  ActivityIndicator,
  Modal,
  FlatList,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import AnimatedScreen from '../components/AnimatedScreen';
import { getProducts, createListing, addBulkSubscriptionKeys } from '../services/api';

const REGIONS = [
  { id: 'cambodia', name: 'Cambodia', icon: '🇰🇭' },
  { id: 'global', name: 'Global', icon: '🌍' },
  { id: 'us', name: 'United States', icon: '🇺🇸' },
  { id: 'eu', name: 'Europe', icon: '🇪🇺' },
  { id: 'uk', name: 'United Kingdom', icon: '🇬🇧' },
  { id: 'asia', name: 'Asia', icon: '🌏' },
  { id: 'other', name: 'Other', icon: '🌐' },
];

const DURATION_OPTIONS = [
  { id: '1_month', name: '1 Month', months: 1 },
  { id: '3_months', name: '3 Months', months: 3 },
  { id: '6_months', name: '6 Months', months: 6 },
  { id: '12_months', name: '12 Months', months: 12 },
  { id: 'lifetime', name: 'Lifetime', months: null },
];

export default function AddListingScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [isLoading, setIsLoading] = useState(false);
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const [showRegionPicker, setShowRegionPicker] = useState(false);
  const [showDurationPicker, setShowDurationPicker] = useState(false);

  // Form state
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [price, setPrice] = useState('');
  const [region, setRegion] = useState(REGIONS[0]);
  const [duration, setDuration] = useState(DURATION_OPTIONS[0]);
  const [keys, setKeys] = useState('');
  const [description, setDescription] = useState(''); // kept for API compat, not shown
  const [expandedCategories, setExpandedCategories] = useState({});

  const loadProducts = useCallback(async () => {
    setLoadingProducts(true);
    const { data, error } = await getProducts();
    if (data) {
      setProducts(data);
    }
    setLoadingProducts(false);
  }, []);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadProducts();
    setRefreshing(false);
  }, [loadProducts]);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const parseKeys = () => {
    // Split keys by newline, comma, or semicolon
    return keys
      .split(/[\n,;]+/)
      .map((key) => key.trim())
      .filter((key) => key.length > 0);
  };

  const validateForm = () => {
    if (!selectedProduct) {
      Alert.alert('Error', 'Please select a product');
      return false;
    }
    if (!price || parseFloat(price) <= 0) {
      Alert.alert('Error', 'Please enter a valid price');
      return false;
    }
    const keyList = parseKeys();
    if (keyList.length === 0) {
      Alert.alert('Error', 'Please add at least one subscription key');
      return false;
    }
    return true;
  };

  const handleSubmit = async () => {
    if (!validateForm()) return;

    setIsLoading(true);

    try {
      // Parse keys once at the beginning
      const keyList = parseKeys();
      
      // Create the listing first
      const listingData = {
        product_id: selectedProduct.id,
        price: parseFloat(price),
        region: region.id,
        duration: duration.id,
        duration_months: duration.months,
        is_active: true,
        quantity: keyList.length, // Total number of keys
      };

      const { data: listing, error: listingError } = await createListing(listingData);

      if (listingError) {
        Alert.alert('Error', listingError.message || 'Failed to create listing');
        setIsLoading(false);
        return;
      }

      // Add all keys at once using bulk insert
      const { data: keysData, error: keysError } = await addBulkSubscriptionKeys(listing.id, keyList);

      setIsLoading(false);

      if (keysError) {
        Alert.alert(
          'Partially Created',
          `Listing created but failed to add keys: ${keysError.message}`,
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      } else {
        Alert.alert(
          'Success!',
          `Listing created with ${keyList.length} subscription keys.`,
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (error) {
      setIsLoading(false);
      console.error('Error creating listing:', error);
      Alert.alert('Error', error.message || 'An unexpected error occurred');
    }
  };

  const CATEGORY_META = {
    gaming: { label: 'Gaming', icon: 'game-controller', color: '#8b5cf6' },
    vod: { label: 'VOD & Streaming', icon: 'tv', color: '#ef4444' },
    music: { label: 'Music', icon: 'musical-notes', color: '#ec4899' },
    ai: { label: 'AI Services', icon: 'sparkles', color: '#f59e0b' },
    vpn: { label: 'VPN', icon: 'shield-checkmark', color: '#10b981' },
    productivity: { label: 'Productivity', icon: 'briefcase', color: '#3b82f6' },
    other: { label: 'Other', icon: 'grid', color: '#6b7280' },
  };

  const groupedProducts = products.reduce((acc, product) => {
    const cat = (product.category || 'other').toLowerCase();
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(product);
    return acc;
  }, {});

  const sortedCategories = Object.keys(groupedProducts).sort((a, b) => {
    const order = Object.keys(CATEGORY_META);
    return (order.indexOf(a) === -1 ? 999 : order.indexOf(a)) - (order.indexOf(b) === -1 ? 999 : order.indexOf(b));
  });

  const toggleCategory = (cat) => {
    setExpandedCategories((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const renderProductPicker = () => (
    <Modal
      visible={showProductPicker}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowProductPicker(false)}
    >
      <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { paddingBottom: insets.bottom }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Product</Text>
            <TouchableOpacity onPress={() => setShowProductPicker(false)}>
              <Ionicons name="close" size={24} color="#9ca3af" />
            </TouchableOpacity>
          </View>

          {loadingProducts ? (
            <ActivityIndicator size="large" color="#06b6d4" style={{ marginTop: 40 }} />
          ) : sortedCategories.length === 0 ? (
            <View style={styles.emptyList}>
              <Text style={styles.emptyText}>No products available</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false}>
              {sortedCategories.map((cat) => {
                const meta = CATEGORY_META[cat] || CATEGORY_META.other;
                const isExpanded = !!expandedCategories[cat];
                const catProducts = groupedProducts[cat];

                return (
                  <View key={cat}>
                    {/* Category Header */}
                    <TouchableOpacity
                      style={styles.categoryHeader}
                      onPress={() => toggleCategory(cat)}
                      activeOpacity={0.7}
                    >
                      <View style={styles.categoryHeaderLeft}>
                        <View style={[styles.categoryIconBg, { backgroundColor: meta.color + '18' }]}>
                          <Ionicons name={meta.icon} size={18} color={meta.color} />
                        </View>
                        <Text style={styles.categoryHeaderText}>{meta.label}</Text>
                        <View style={styles.categoryCount}>
                          <Text style={styles.categoryCountText}>{catProducts.length}</Text>
                        </View>
                      </View>
                      <Ionicons
                        name={isExpanded ? 'chevron-up' : 'chevron-down'}
                        size={20}
                        color="#6b7280"
                      />
                    </TouchableOpacity>

                    {/* Expanded Products */}
                    {isExpanded && catProducts.map((item) => (
                      <TouchableOpacity
                        key={item.id}
                        style={[
                          styles.pickerItem,
                          styles.pickerItemIndented,
                          selectedProduct?.id === item.id && styles.pickerItemActive,
                        ]}
                        onPress={() => {
                          setSelectedProduct(item);
                          setShowProductPicker(false);
                        }}
                      >
                        <Image
                          source={{
                            uri: item.image_url || 'https://via.placeholder.com/50',
                          }}
                          style={styles.productImage}
                          cachePolicy="memory-disk"
                        />
                        <View style={styles.productInfo}>
                          <Text style={styles.productName}>{item.name}</Text>
                          <Text style={styles.productCategory}>{item.platform || item.category}</Text>
                        </View>
                        {selectedProduct?.id === item.id && (
                          <Ionicons name="checkmark-circle" size={24} color="#06b6d4" />
                        )}
                      </TouchableOpacity>
                    ))}
                  </View>
                );
              })}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );

  const renderRegionPicker = () => (
    <Modal
      visible={showRegionPicker}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowRegionPicker(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { paddingBottom: insets.bottom }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Select Region</Text>
            <TouchableOpacity onPress={() => setShowRegionPicker(false)}>
              <Ionicons name="close" size={24} color="#9ca3af" />
            </TouchableOpacity>
          </View>

          <FlatList
            data={REGIONS}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.pickerItem,
                  region.id === item.id && styles.pickerItemActive,
                ]}
                onPress={() => {
                  setRegion(item);
                  setShowRegionPicker(false);
                }}
              >
                <Text style={styles.regionIcon}>{item.icon}</Text>
                <Text style={styles.regionName}>{item.name}</Text>
                {region.id === item.id && (
                  <Ionicons name="checkmark-circle" size={24} color="#06b6d4" />
                )}
              </TouchableOpacity>
            )}
          />
        </View>
      </View>
    </Modal>
  );

  const renderDurationPicker = () => (
    <Modal
      visible={showDurationPicker}
      animationType="slide"
      transparent={true}
      onRequestClose={() => setShowDurationPicker(false)}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { paddingBottom: insets.bottom }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Subscription Duration</Text>
            <TouchableOpacity onPress={() => setShowDurationPicker(false)}>
              <Ionicons name="close" size={24} color="#9ca3af" />
            </TouchableOpacity>
          </View>

          <FlatList
            data={DURATION_OPTIONS}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={[
                  styles.pickerItem,
                  duration.id === item.id && styles.pickerItemActive,
                ]}
                onPress={() => {
                  setDuration(item);
                  setShowDurationPicker(false);
                }}
              >
                <Ionicons
                  name="calendar-outline"
                  size={24}
                  color={duration.id === item.id ? '#06b6d4' : '#9ca3af'}
                />
                <Text
                  style={[
                    styles.durationName,
                    duration.id === item.id && styles.durationNameActive,
                  ]}
                >
                  {item.name}
                </Text>
                {duration.id === item.id && (
                  <Ionicons name="checkmark-circle" size={24} color="#06b6d4" />
                )}
              </TouchableOpacity>
            )}
          />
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
          <Ionicons name="close" size={24} color="#ffffff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Listing</Text>
        <View style={{ width: 24 }} />
      </LinearGradient>

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#06b6d4" colors={['#06b6d4']} />}
      >
        {/* Product Selection */}
        <View style={styles.section}>
          <Text style={styles.label}>Product *</Text>
          <TouchableOpacity
            style={styles.selector}
            onPress={() => setShowProductPicker(true)}
          >
            {selectedProduct ? (
              <View style={styles.selectedProduct}>
                <Image
                  source={{
                    uri: selectedProduct.image_url || 'https://via.placeholder.com/40',
                  }}
                  style={styles.selectedProductImage}
                  cachePolicy="memory-disk"
                />
                <View style={styles.selectedProductInfo}>
                  <Text style={styles.selectedProductName}>
                    {selectedProduct.name}
                  </Text>
                  <Text style={styles.selectedProductCategory}>
                    {selectedProduct.category}
                  </Text>
                </View>
              </View>
            ) : (
              <Text style={styles.selectorPlaceholder}>Select a product</Text>
            )}
            <Ionicons name="chevron-down" size={20} color="#6b7280" />
          </TouchableOpacity>
        </View>

        {/* Price */}
        <View style={styles.section}>
          <Text style={styles.label}>Price (USD) *</Text>
          <View style={styles.priceInput}>
            <Text style={styles.currencySymbol}>$</Text>
            <TextInput
              style={styles.priceTextInput}
              value={price}
              onChangeText={setPrice}
              placeholder="0.00"
              placeholderTextColor="#6b7280"
              keyboardType="decimal-pad"
            />
          </View>
          {selectedProduct?.retail_price && (
            <Text style={styles.priceHint}>
              Retail price: ${selectedProduct.retail_price.toFixed(2)}
            </Text>
          )}
        </View>

        {/* Region */}
        <View style={styles.section}>
          <Text style={styles.label}>Region *</Text>
          <TouchableOpacity
            style={styles.selector}
            onPress={() => setShowRegionPicker(true)}
          >
            <View style={styles.selectorContent}>
              <Text style={styles.regionIcon}>{region.icon}</Text>
              <Text style={styles.selectorText}>{region.name}</Text>
            </View>
            <Ionicons name="chevron-down" size={20} color="#6b7280" />
          </TouchableOpacity>
        </View>

        {/* Duration */}
        <View style={styles.section}>
          <Text style={styles.label}>Subscription Duration *</Text>
          <TouchableOpacity
            style={styles.selector}
            onPress={() => setShowDurationPicker(true)}
          >
            <View style={styles.selectorContent}>
              <Ionicons name="calendar-outline" size={20} color="#6b7280" />
              <Text style={styles.selectorText}>{duration.name}</Text>
            </View>
            <Ionicons name="chevron-down" size={20} color="#6b7280" />
          </TouchableOpacity>
        </View>

        {/* Subscription Keys */}
        <View style={styles.section}>
          <View style={styles.labelRow}>
            <Text style={styles.label}>Subscription Keys *</Text>
            <Text style={styles.keyCount}>{parseKeys().length} keys</Text>
          </View>
          <TextInput
            style={styles.keysInput}
            value={keys}
            onChangeText={setKeys}
            placeholder="Enter one key per line, or separate with commas"
            placeholderTextColor="#6b7280"
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />
          <Text style={styles.keysHint}>
            Enter your subscription keys. Each key should be on a new line or
            separated by commas.
          </Text>
        </View>

        {/* Pricing Summary */}
        {price && parseFloat(price) > 0 && (
          <View style={styles.summaryCard}>
            <Text style={styles.summaryTitle}>Pricing Summary</Text>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Your Price</Text>
              <Text style={styles.summaryValue}>${parseFloat(price).toFixed(2)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Platform Fee (10%)</Text>
              <Text style={styles.summaryValueNegative}>
                -${(parseFloat(price) * 0.1).toFixed(2)}
              </Text>
            </View>
            <View style={[styles.summaryRow, styles.summaryTotal]}>
              <Text style={styles.summaryTotalLabel}>You Earn</Text>
              <Text style={styles.summaryTotalValue}>
                ${(parseFloat(price) * 0.9).toFixed(2)}
              </Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Bottom Actions */}
      <View style={[styles.bottomActions, { paddingBottom: insets.bottom + 16 }]}>
        <TouchableOpacity
          style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
          onPress={handleSubmit}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Ionicons name="add-circle" size={20} color="#fff" />
              <Text style={styles.submitButtonText}>Create Listing</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Modals */}
      {renderProductPicker()}
      {renderRegionPicker()}
      {renderDurationPicker()}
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
  content: {
    flex: 1,
  },
  contentContainer: {
    padding: 16,
  },
  section: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#d1d5db',
    marginBottom: 8,
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  keyCount: {
    fontSize: 12,
    color: '#06b6d4',
    fontWeight: '500',
  },
  selector: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  selectorContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  selectorPlaceholder: {
    fontSize: 16,
    color: '#6b7280',
  },
  selectorText: {
    fontSize: 16,
    color: '#ffffff',
  },
  selectedProduct: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  selectedProductImage: {
    width: 40,
    height: 40,
    borderRadius: 8,
    backgroundColor: '#2a2a2a',
  },
  selectedProductInfo: {
    marginLeft: 12,
    flex: 1,
  },
  selectedProductName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#ffffff',
  },
  selectedProductCategory: {
    fontSize: 12,
    color: '#9ca3af',
  },
  priceInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 16,
  },
  currencySymbol: {
    fontSize: 18,
    fontWeight: '600',
    color: '#9ca3af',
    marginRight: 4,
  },
  priceTextInput: {
    flex: 1,
    fontSize: 18,
    color: '#ffffff',
    paddingVertical: 14,
  },
  priceHint: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 8,
    marginLeft: 4,
  },
  keysInput: {
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    color: '#ffffff',
    minHeight: 150,
    fontFamily: 'monospace',
  },
  keysHint: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 8,
    marginLeft: 4,
  },
  summaryCard: {
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginTop: 8,
    marginBottom: 16,
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#9ca3af',
  },
  summaryValue: {
    fontSize: 14,
    color: '#ffffff',
  },
  summaryValueNegative: {
    fontSize: 14,
    color: '#ef4444',
  },
  summaryTotal: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
    marginTop: 8,
    paddingTop: 12,
  },
  summaryTotalLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  summaryTotalValue: {
    fontSize: 18,
    fontWeight: '700',
    color: '#10b981',
  },
  bottomActions: {
    padding: 16,
    backgroundColor: '#141414',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#06b6d4',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  submitButtonDisabled: {
    backgroundColor: '#374151',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  modalContent: {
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
  },
  pickerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  pickerItemActive: {
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
  },
  pickerItemIndented: {
    paddingLeft: 28,
  },
  categoryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: '#141414',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  categoryHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  categoryIconBg: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryHeaderText: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
  },
  categoryCount: {
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  categoryCountText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#9ca3af',
  },
  productImage: {
    width: 50,
    height: 50,
    borderRadius: 8,
    backgroundColor: '#2a2a2a',
  },
  productInfo: {
    flex: 1,
    marginLeft: 12,
  },
  productName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#ffffff',
    marginBottom: 2,
  },
  productCategory: {
    fontSize: 12,
    color: '#9ca3af',
  },
  regionIcon: {
    fontSize: 18,
    marginRight: 12,
  },
  regionName: {
    flex: 1,
    fontSize: 16,
    color: '#ffffff',
  },
  durationName: {
    flex: 1,
    fontSize: 16,
    color: '#ffffff',
    marginLeft: 12,
  },
  durationNameActive: {
    color: '#06b6d4',
    fontWeight: '500',
  },
  emptyList: {
    alignItems: 'center',
    padding: 40,
  },
  emptyText: {
    fontSize: 14,
    color: '#6b7280',
  },
});
