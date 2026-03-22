import React, { useState, useEffect, useCallback, memo, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  StatusBar, 
  ScrollView, 
  TouchableOpacity, 
  TextInput,
  FlatList,
  ActivityIndicator,
  Modal,
  Keyboard,
  InteractionManager,
  Image as RNImage,
} from 'react-native';
import { Image as ExpoImage } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useCurrency } from '../context/CurrencyContext';
import { formatPrice } from '../utils/currency';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AnimatedScreen from '../components/AnimatedScreen';
import { advancedSearchProducts, getDiscoverCategories, getPlatformsByCategory } from '../services/api';

// Platform colors for gradient backgrounds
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
  'Tidal': ['#000000', '#1a1a1a'],
  'Deezer': ['#ff0092', '#a855f7'],
};

const CATEGORY_COLORS = {
  'gaming': ['#10b981', '#059669'],
  'vod': ['#ef4444', '#dc2626'],
  'ai': ['#8b5cf6', '#7c3aed'],
  'music': ['#ec4899', '#db2777'],
};

const CATEGORY_IMAGES = {
  'gaming': require('../../assets/categories/game.png'),
  'vod': require('../../assets/categories/cod.png'),
  'ai': require('../../assets/categories/ai.png'),
  'music': require('../../assets/categories/music.png'),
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

// Region display helper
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

// Search Result Item - Memoized
const SearchResultItem = memo(({ product, onPress }) => {
  const colors = getColorsForProduct(product);
  const icon = CATEGORY_ICONS[product.category] || 'cube';
  const { currency } = useCurrency();
  // Use regionDisplay from API if available, otherwise format from region
  const displayRegion = product.regionDisplay || (product.region ? formatRegion(product.region) : 'Global');
  // Use displayName from API if available (includes duration), otherwise just name
  const displayName = product.displayName || product.name;
  
  return (
    <TouchableOpacity 
      style={styles.productItem} 
      activeOpacity={0.7}
      onPress={() => onPress(product)}
    >
      <View style={styles.productImageContainer}>
        {product.image_url ? (
          <ExpoImage source={{ uri: product.image_url }} style={styles.productImageFull} contentFit="cover" cachePolicy="memory-disk" transition={200} />
        ) : (
          <LinearGradient colors={colors} style={styles.productImageGradient}>
            <Ionicons name={icon} size={32} color="#ffffff" />
          </LinearGradient>
        )}
      </View>
      <View style={styles.productDetailsColumn}>
        <Text style={styles.productItemName} numberOfLines={2}>{displayName}</Text>
        <Text style={styles.productSeller}>
          {product.platform} • Key • {displayRegion}
        </Text>
        <View style={styles.pricingRow}>
          {product.minPrice ? (
            <Text style={styles.currentPrice}>{formatPrice(product.minPrice, currency)}</Text>
          ) : (
            <Text style={styles.noOffersText}>No offers</Text>
          )}
          {product.listingCount > 0 && (
            <Text style={styles.listingCount}>{product.listingCount} seller{product.listingCount > 1 ? 's' : ''}</Text>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
});

// Regions for filter
const REGIONS = [
  { id: 'cambodia', name: 'Cambodia', icon: '🇰🇭' },
  { id: 'global', name: 'Global', icon: '🌍' },
  { id: 'us', name: 'US', icon: '🇺🇸' },
  { id: 'eu', name: 'EU', icon: '🇪🇺' },
  { id: 'uk', name: 'UK', icon: '🇬🇧' },
  { id: 'asia', name: 'Asia', icon: '🌏' },
  { id: 'other', name: 'Other', icon: '🌐' },
];

// Filter Modal Component
const FilterModal = memo(({ 
  visible, 
  onClose, 
  selectedCategory,
  selectedPlatform,
  selectedRegion,
  minPrice,
  maxPrice,
  onApply,
  onClear
}) => {
  const [tempCategory, setTempCategory] = useState(selectedCategory);
  const [tempPlatform, setTempPlatform] = useState(selectedPlatform);
  const [tempRegion, setTempRegion] = useState(selectedRegion);
  const [tempMinPrice, setTempMinPrice] = useState(minPrice);
  const [tempMaxPrice, setTempMaxPrice] = useState(maxPrice);
  const [categories, setCategories] = useState([]);
  const [categoryPlatforms, setCategoryPlatforms] = useState([]);
  const [loadingPlatforms, setLoadingPlatforms] = useState(false);
  const insets = useSafeAreaInsets();

  // Fetch categories from DB
  useEffect(() => {
    const load = async () => {
      const { data } = await getDiscoverCategories();
      if (data && data.length > 0) {
        setCategories(data.map(c => ({ id: c.category, name: c.display_name, icon: c.icon })));
      } else {
        setCategories([
          { id: 'gaming', name: 'Gaming', icon: 'game-controller' },
          { id: 'vod', name: 'VOD', icon: 'tv' },
          { id: 'ai', name: 'AI', icon: 'sparkles' },
          { id: 'music', name: 'Music', icon: 'musical-notes' },
        ]);
      }
    };
    load();
  }, []);

  // Fetch platforms when category changes
  useEffect(() => {
    if (!tempCategory) {
      setCategoryPlatforms([]);
      setTempPlatform(null);
      return;
    }
    const load = async () => {
      setLoadingPlatforms(true);
      const { data } = await getPlatformsByCategory(tempCategory);
      setCategoryPlatforms(data || []);
      setLoadingPlatforms(false);
    };
    load();
  }, [tempCategory]);

  useEffect(() => {
    setTempCategory(selectedCategory);
    setTempPlatform(selectedPlatform);
    setTempRegion(selectedRegion);
    setTempMinPrice(minPrice);
    setTempMaxPrice(maxPrice);
  }, [visible, selectedCategory, selectedPlatform, selectedRegion, minPrice, maxPrice]);

  const handleApply = () => {
    onApply({
      category: tempCategory,
      platform: tempPlatform,
      region: tempRegion,
      minPrice: tempMinPrice ? parseFloat(tempMinPrice) : null,
      maxPrice: tempMaxPrice ? parseFloat(tempMaxPrice) : null,
    });
    onClose();
  };

  const handleClear = () => {
    setTempCategory(null);
    setTempPlatform(null);
    setCategoryPlatforms([]);
    setTempRegion(null);
    setTempMinPrice('');
    setTempMaxPrice('');
    onClear();
    onClose();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContainer, { paddingBottom: insets.bottom + 16 }]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Filters</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#999" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent} showsVerticalScrollIndicator={false}>
            {/* Categories */}
            <Text style={styles.filterSectionTitle}>Category</Text>
            <View style={styles.filterChipsGrid}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[
                    styles.filterChip,
                    tempCategory === cat.id && styles.filterChipActive
                  ]}
                  onPress={() => setTempCategory(tempCategory === cat.id ? null : cat.id)}
                >
                  <Ionicons 
                    name={cat.icon} 
                    size={16} 
                    color={tempCategory === cat.id ? '#ffffff' : '#d1d5db'} 
                  />
                  <Text style={[
                    styles.filterChipText,
                    tempCategory === cat.id && styles.filterChipTextActive
                  ]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Platforms — only visible when a category is selected */}
            {tempCategory && (
              <>
                <Text style={styles.filterSectionTitle}>Platform</Text>
                {loadingPlatforms ? (
                  <ActivityIndicator size="small" color="#06b6d4" style={{ marginVertical: 12 }} />
                ) : categoryPlatforms.length > 0 ? (
                  <ScrollView 
                    horizontal 
                    showsHorizontalScrollIndicator={false}
                    style={styles.platformScroll}
                  >
                    {categoryPlatforms.map((platform) => (
                      <TouchableOpacity
                        key={platform}
                        style={[
                          styles.filterChip,
                          tempPlatform === platform && styles.filterChipActive
                        ]}
                        onPress={() => setTempPlatform(tempPlatform === platform ? null : platform)}
                      >
                        <Text style={[
                          styles.filterChipText,
                          tempPlatform === platform && styles.filterChipTextActive
                        ]}>
                          {platform}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                ) : (
                  <Text style={styles.filterHintText}>No platforms found for this category</Text>
                )}
              </>
            )}

            {/* Region */}
            <Text style={styles.filterSectionTitle}>Region</Text>
            <Text style={styles.filterHintText}>Selecting a specific region also includes Global offers</Text>
            <View style={styles.filterChipsGrid}>
              {REGIONS.map((region) => (
                <TouchableOpacity
                  key={region.id}
                  style={[
                    styles.filterChip,
                    tempRegion === region.id && styles.filterChipActive
                  ]}
                  onPress={() => setTempRegion(tempRegion === region.id ? null : region.id)}
                >
                  <Text style={styles.filterChipEmoji}>{region.icon}</Text>
                  <Text style={[
                    styles.filterChipText,
                    tempRegion === region.id && styles.filterChipTextActive
                  ]}>
                    {region.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>

            {/* Price Range */}
            <Text style={styles.filterSectionTitle}>Price Range</Text>
            <View style={styles.priceInputRow}>
              <View style={styles.priceInputContainer}>
                <Text style={styles.priceInputLabel}>Min</Text>
                <TextInput
                  style={styles.priceInput}
                  placeholder="0"
                  placeholderTextColor="#6b7280"
                  keyboardType="numeric"
                  value={tempMinPrice}
                  onChangeText={setTempMinPrice}
                />
              </View>
              <Text style={styles.priceDash}>-</Text>
              <View style={styles.priceInputContainer}>
                <Text style={styles.priceInputLabel}>Max</Text>
                <TextInput
                  style={styles.priceInput}
                  placeholder="999"
                  placeholderTextColor="#6b7280"
                  keyboardType="numeric"
                  value={tempMaxPrice}
                  onChangeText={setTempMaxPrice}
                />
              </View>
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.modalActions}>
            <TouchableOpacity style={styles.clearButton} onPress={handleClear}>
              <Text style={styles.clearButtonText}>Clear All</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.applyButton} onPress={handleApply}>
              <Text style={styles.applyButtonText}>Apply Filters</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
});

export default function SearchScreen({ route }) {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const searchInputRef = useRef(null);
  
  // Tracks the latest search request — any result from an older ID is discarded
  const searchIdRef = React.useRef(0);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  
  // Filter state
  const [showFilterModal, setShowFilterModal] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedPlatform, setSelectedPlatform] = useState(null);
  const [selectedRegion, setSelectedRegion] = useState(null);
  const [minPrice, setMinPrice] = useState(null);
  const [maxPrice, setMaxPrice] = useState(null);
  
  // UI state
  const [recentlyVisited, setRecentlyVisited] = useState([]);

  // Load recently visited on mount and when screen focuses
  useFocusEffect(
    useCallback(() => {
      const loadRecent = async () => {
        try {
          const stored = await AsyncStorage.getItem('recentlyVisitedProducts');
          if (stored) setRecentlyVisited(JSON.parse(stored));
        } catch (e) {
          console.error('Error loading recently visited:', e);
        }
      };
      loadRecent();
    }, [])
  );

  const CATEGORY_EMOJI = {
    'gaming': String.fromCodePoint(0x1F3AE),
    'vod': String.fromCodePoint(0x1F3AC),
    'ai': String.fromCodePoint(0x1F916),
    'music': String.fromCodePoint(0x1F3B5),
  };

  const [discoverCategories, setDiscoverCategories] = useState([]);

  // Fetch discover categories from DB
  useEffect(() => {
    const load = async () => {
      const { data } = await getDiscoverCategories();
      if (data && data.length > 0) {
        setDiscoverCategories(data.map(c => ({
          id: c.category,
          name: c.display_name,
          emoji: CATEGORY_EMOJI[c.category] || String.fromCodePoint(0x1F4E6),
          colors: CATEGORY_COLORS[c.category] || ['#6b7280', '#4b5563'],
        })));
      } else {
        setDiscoverCategories([
          { id: 'gaming', name: 'Gaming', emoji: String.fromCodePoint(0x1F3AE), colors: ['#10b981', '#059669'] },
          { id: 'vod', name: 'VOD', emoji: String.fromCodePoint(0x1F3AC), colors: ['#ef4444', '#dc2626'] },
          { id: 'ai', name: 'AI', emoji: String.fromCodePoint(0x1F916), colors: ['#8b5cf6', '#7c3aed'] },
          { id: 'music', name: 'Music', emoji: String.fromCodePoint(0x1F3B5), colors: ['#ec4899', '#db2777'] },
        ]);
      }
    };
    load();
  }, []);

  // Handle incoming category param from Dashboard navigation
  useEffect(() => {
    const cat = route?.params?.category;
    if (cat) {
      handleCategorySelect(cat);
      navigation.setParams({ category: undefined });
    }
  }, [route?.params?.category]);

  // Handle autoFocus param — switch to results view with keyboard open
  useEffect(() => {
    if (route?.params?.autoFocus) {
      setShowResults(true);
      navigation.setParams({ autoFocus: undefined });
      InteractionManager.runAfterInteractions(() => {
        setTimeout(() => searchInputRef.current?.focus(), 50);
      });
    }
  }, [route?.params?.autoFocus]);

  // Search function
  const performSearch = useCallback(async (query, category, platform, region, minP, maxP) => {
    // Stamp this request; if a newer one starts before this finishes, discard the stale result
    const id = ++searchIdRef.current;
    setLoading(true);
    setShowResults(true);
    
    const { data } = await advancedSearchProducts({
      query: query || '',
      category: category,
      platform: platform,
      region: region,
      minPrice: minP,
      maxPrice: maxP,
      sortBy: 'name',
      sortAsc: true,
      limit: 50,
    });

    // A newer search was started — ignore this stale result entirely
    if (id !== searchIdRef.current) return;

    setSearchResults(data || []);
    setLoading(false);
  }, []);

  // Handle search submit
  const handleSearch = useCallback(() => {
    performSearch(searchQuery, selectedCategory, selectedPlatform, selectedRegion, minPrice, maxPrice);
  }, [searchQuery, selectedCategory, selectedPlatform, selectedRegion, minPrice, maxPrice, performSearch]);

  // Handle category selection from discover grid
  const handleCategorySelect = useCallback((categoryId) => {
    setSelectedCategory(categoryId);
    setSearchQuery('');
    performSearch('', categoryId, null, null, null, null);
  }, [performSearch]);


  // Handle filter apply
  const handleFilterApply = useCallback(({ category, platform, region, minPrice: minP, maxPrice: maxP }) => {
    setSelectedCategory(category);
    setSelectedPlatform(platform);
    setSelectedRegion(region);
    setMinPrice(minP);
    setMaxPrice(maxP);
    performSearch(searchQuery, category, platform, region, minP, maxP);
  }, [searchQuery, performSearch]);

  // Handle filter clear
  const handleFilterClear = useCallback(() => {
    setSelectedCategory(null);
    setSelectedPlatform(null);
    setSelectedRegion(null);
    setMinPrice(null);
    setMaxPrice(null);
    if (searchQuery || showResults) {
      performSearch(searchQuery, null, null, null, null, null);
    }
  }, [searchQuery, showResults, performSearch]);

  // Handle back to discover
  const handleBackToDiscover = useCallback(() => {
    setShowResults(false);
    setSearchQuery('');
    setSelectedCategory(null);
    setSelectedPlatform(null);
    setSelectedRegion(null);
    setMinPrice(null);
    setMaxPrice(null);
    setSearchResults([]);
  }, []);

  // Navigate to product - now receives full product object
  const handleProductPress = useCallback(async (product) => {
    navigation.navigate('ProductDetail', { 
      productId: product.id,
      region: product.region,
      duration: product.duration,
      displayName: product.displayName
    });
  }, [navigation]);

  // Count active filters
  const activeFilterCount = [selectedCategory, selectedPlatform, selectedRegion, minPrice, maxPrice].filter(Boolean).length;

  // Discover View (Default)
  if (!showResults) {
    return (
      <AnimatedScreen>
        <View style={styles.container}>
          <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
          
          <LinearGradient
            colors={['#06b6d4', '#141414']}
            style={[styles.header, { paddingTop: insets.top + 16 }]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
          >
            <Text style={styles.headerTitle}>Search</Text>
            
            <TouchableOpacity
              style={styles.searchBar}
              activeOpacity={0.8}
              onPress={() => {
                setShowResults(true);
                InteractionManager.runAfterInteractions(() => {
                  setTimeout(() => searchInputRef.current?.focus(), 50);
                });
              }}
            >
              <Ionicons name="search" size={20} color="#9ca3af" style={styles.searchIcon} />
              <Text style={styles.searchPlaceholder}>What are you looking for?</Text>
            </TouchableOpacity>
          </LinearGradient>

          <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent} removeClippedSubviews={false}>
            {recentlyVisited.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Recent searches</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.recentRow}>
                  {recentlyVisited.map((item, index) => {
                    const gradientColors = getColorsForProduct(item);
                    const icon = CATEGORY_ICONS[item.category] || 'cube';
                    return (
                      <TouchableOpacity
                        key={`${item.id}-${item.region}-${item.duration}-${index}`}
                        style={styles.recentCard}
                        activeOpacity={0.8}
                        onPress={() => navigation.navigate('ProductDetail', {
                          productId: item.id,
                          region: item.region,
                          duration: item.duration,
                          displayName: item.displayName,
                        })}
                      >
                        {item.image_url ? (
                          <ExpoImage source={{ uri: item.image_url }} style={styles.recentCardImage} contentFit="cover" cachePolicy="memory-disk" transition={200} />
                        ) : (
                          <LinearGradient colors={gradientColors} style={styles.recentCardImage}>
                            <Ionicons name={icon} size={32} color="#fff" />
                          </LinearGradient>
                        )}
                        <Text style={styles.recentCardName} numberOfLines={2}>{item.name}</Text>
                        {item.durationLabel && (
                          <Text style={styles.recentCardDuration}>{item.durationLabel}</Text>
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Discover</Text>
              <View style={styles.categoryGrid}>
                {discoverCategories.map((category, index) => (
                  <TouchableOpacity 
                    key={category.id} 
                    activeOpacity={0.9}
                    onPress={() => handleCategorySelect(category.id)}
                    style={[
                      styles.categoryCardWrapper,
                      index % 2 === 0 ? styles.leftCard : styles.rightCard
                    ]}
                  >
                    <View style={styles.categoryCard}>
                      <RNImage
                        source={CATEGORY_IMAGES[category.id]}
                        style={styles.categoryCardImage}
                        resizeMode="cover"
                      />
                      <View style={styles.categoryCardOverlay} pointerEvents="none">
                        <Text style={styles.categoryName}>{category.name}</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.bottomPadding} />
          </ScrollView>
        </View>
      </AnimatedScreen>
    );
  }

  // Search Results View
  return (
    <AnimatedScreen>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        
        <View style={[styles.filteredHeader, { paddingTop: insets.top + 8 }]}>
          <View style={styles.topNavRow}>
            <TouchableOpacity 
              style={styles.backButton} 
              onPress={handleBackToDiscover}
            >
              <Ionicons name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <View style={styles.filteredSearchBar}>
              <Ionicons name="search" size={20} color="#9ca3af" style={styles.searchIcon} />
              <TextInput
                ref={searchInputRef}
                style={styles.filteredSearchInput}
                placeholder="What are you looking for?"
                placeholderTextColor="#9ca3af"
                value={searchQuery}
                onChangeText={setSearchQuery}
                onSubmitEditing={handleSearch}
                returnKeyType="search"
              />
              {searchQuery.length > 0 && (
                <TouchableOpacity onPress={() => setSearchQuery('')}>
                  <Ionicons name="close-circle" size={20} color="#9ca3af" />
                </TouchableOpacity>
              )}
            </View>
            <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
              <Ionicons name="search" size={24} color="#06b6d4" />
            </TouchableOpacity>
          </View>

          <ScrollView 
            horizontal 
            showsHorizontalScrollIndicator={false} 
            style={styles.filterChipsRow}
            contentContainerStyle={styles.filterChipsContent}
          >
            <TouchableOpacity 
              style={[styles.filtersButton, activeFilterCount > 0 && styles.filtersButtonActive]} 
              onPress={() => setShowFilterModal(true)}
            >
              <Ionicons name="options" size={16} color="#fff" />
              <Text style={[styles.filtersButtonText, activeFilterCount > 0 && styles.filtersButtonTextActive]}>
                Filters {activeFilterCount > 0 ? '(' + activeFilterCount + ')' : ''}
              </Text>
            </TouchableOpacity>
            
            {selectedCategory && (
              <TouchableOpacity 
                style={styles.activeFilterChip}
                onPress={() => {
                  setSelectedCategory(null);
                  performSearch(searchQuery, null, selectedPlatform, selectedRegion, minPrice, maxPrice);
                }}
              >
                <Text style={styles.activeFilterText}>
                  {discoverCategories.find(c => c.id === selectedCategory)?.name}
                </Text>
                <Ionicons name="close" size={16} color="#ffffff" />
              </TouchableOpacity>
            )}
            
            {selectedPlatform && (
              <TouchableOpacity 
                style={styles.activeFilterChip}
                onPress={() => {
                  setSelectedPlatform(null);
                  performSearch(searchQuery, selectedCategory, null, selectedRegion, minPrice, maxPrice);
                }}
              >
                <Text style={styles.activeFilterText}>{selectedPlatform}</Text>
                <Ionicons name="close" size={16} color="#ffffff" />
              </TouchableOpacity>
            )}

            {selectedRegion && (
              <TouchableOpacity 
                style={styles.activeFilterChip}
                onPress={() => {
                  setSelectedRegion(null);
                  performSearch(searchQuery, selectedCategory, selectedPlatform, null, minPrice, maxPrice);
                }}
              >
                <Text style={styles.activeFilterText}>
                  {REGIONS.find(r => r.id === selectedRegion)?.icon} {REGIONS.find(r => r.id === selectedRegion)?.name}
                </Text>
                <Ionicons name="close" size={16} color="#ffffff" />
              </TouchableOpacity>
            )}
            
            {(minPrice || maxPrice) && (
              <TouchableOpacity 
                style={styles.activeFilterChip}
                onPress={() => {
                  setMinPrice(null);
                  setMaxPrice(null);
                  performSearch(searchQuery, selectedCategory, selectedPlatform, selectedRegion, null, null);
                }}
              >
                <Text style={styles.activeFilterText}>
                  ${minPrice || 0} - ${maxPrice || 'max'}
                </Text>
                <Ionicons name="close" size={16} color="#ffffff" />
              </TouchableOpacity>
            )}
          </ScrollView>

          <View style={styles.countToggleRow}>
            <Text style={styles.filteredItemCount}>
              {loading ? 'Searching...' : searchResults.length + ' ITEMS'}
            </Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#06b6d4" />
          </View>
        ) : searchResults.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="search-outline" size={64} color="#d1d5db" />
            <Text style={styles.emptyTitle}>No products found</Text>
            <Text style={styles.emptySubtitle}>
              Try adjusting your search or filters
            </Text>
            <TouchableOpacity style={styles.clearFiltersButton} onPress={handleFilterClear}>
              <Text style={styles.clearFiltersText}>Clear Filters</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <FlatList
            data={searchResults}
            keyExtractor={(item) => item.virtualId || item.id}
            renderItem={({ item }) => (
              <SearchResultItem
                product={item}
                onPress={handleProductPress}
              />
            )}
            contentContainerStyle={styles.productsContent}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews={false}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
          />
        )}

        <FilterModal
          visible={showFilterModal}
          onClose={() => setShowFilterModal(false)}
          selectedCategory={selectedCategory}
          selectedPlatform={selectedPlatform}
          selectedRegion={selectedRegion}
          minPrice={minPrice?.toString() || ''}
          maxPrice={maxPrice?.toString() || ''}
          onApply={handleFilterApply}
          onClear={handleFilterClear}
        />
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
    marginBottom: 20,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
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
    color: '#9ca3af',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 24,
  },
  section: {
    marginBottom: 32,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 16,
  },
  recentRow: {
    gap: 10,
    paddingRight: 8,
  },
  recentCard: {
    width: 120,
    borderRadius: 12,
    overflow: 'hidden',
  },
  recentCardImage: {
    width: 120,
    height: 150,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  recentCardName: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 6,
    lineHeight: 16,
  },
  recentCardDuration: {
    color: '#9ca3af',
    fontSize: 11,
    marginTop: 2,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  categoryCardWrapper: {
    width: '48%',
    height: 180,
    marginBottom: 12,
  },
  leftCard: {},
  rightCard: {},
  categoryCard: {
    flex: 1,
    borderRadius: 20,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 6,
  },
  categoryCardImage: {
    width: '100%',
    height: '100%',
    borderRadius: 20,
  },
  categoryCardOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
    padding: 14,
  },
  categoryName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    letterSpacing: 0.5,
  },
  bottomPadding: {
    height: 80,
  },
  filteredHeader: {
    backgroundColor: '#141414',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filteredSearchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    height: 48,
    paddingHorizontal: 12,
  },
  filteredSearchInput: {
    flex: 1,
    fontSize: 14,
    color: '#ffffff',
  },
  searchButton: {
    width: 40,
    height: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterChipsRow: {
    marginBottom: 12,
  },
  filterChipsContent: {
    gap: 8,
    flexDirection: 'row',
  },
  filtersButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1e1e1e',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  filtersButtonActive: {
    backgroundColor: '#06b6d4',
    borderColor: '#06b6d4',
  },
  filtersButtonText: {
    fontSize: 14,
    color: '#ffffff',
  },
  filtersButtonTextActive: {
    color: '#ffffff',
  },
  activeFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#374151',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  activeFilterText: {
    fontSize: 14,
    color: '#ffffff',
  },
  countToggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  filteredItemCount: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  productsContent: {
    padding: 16,
  },
  productItem: {
    flexDirection: 'row',
    backgroundColor: 'transparent',
    paddingVertical: 16,
    gap: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  productImageContainer: {
    width: 100,
    height: 100,
    borderRadius: 12,
    overflow: 'hidden',
  },
  productImageGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  productImageFull: {
    width: 100,
    height: 100,
    borderRadius: 12,
  },
  productDetailsColumn: {
    flex: 1,
    justifyContent: 'center',
  },
  productItemName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  productSeller: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 8,
  },
  pricingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  currentPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#06b6d4',
  },
  noOffersText: {
    fontSize: 14,
    color: '#9ca3af',
  },
  listingCount: {
    fontSize: 12,
    color: '#6b7280',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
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
  clearFiltersButton: {
    marginTop: 24,
    paddingHorizontal: 24,
    paddingVertical: 12,
    backgroundColor: '#06b6d4',
    borderRadius: 12,
  },
  clearFiltersText: {
    color: '#ffffff',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#1e1e1e',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  modalContent: {
    padding: 20,
  },
  filterSectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#d1d5db',
    marginBottom: 12,
    marginTop: 8,
  },
  filterHintText: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 12,
    marginTop: -8,
  },
  filterChipEmoji: {
    fontSize: 16,
  },
  filterChipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 16,
  },
  platformScroll: {
    marginBottom: 16,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginRight: 8,
  },
  filterChipActive: {
    backgroundColor: '#06b6d4',
  },
  filterChipText: {
    fontSize: 14,
    color: '#d1d5db',
  },
  filterChipTextActive: {
    color: '#ffffff',
  },
  priceInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 24,
  },
  priceInputContainer: {
    flex: 1,
  },
  priceInputLabel: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 6,
  },
  priceInput: {
    height: 48,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#ffffff',
  },
  priceDash: {
    fontSize: 18,
    color: '#9ca3af',
    marginTop: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  clearButton: {
    flex: 1,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
  },
  clearButtonText: {
    fontSize: 16,
    color: '#d1d5db',
    fontWeight: '600',
  },
  applyButton: {
    flex: 2,
    height: 50,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#06b6d4',
    borderRadius: 12,
  },
  applyButtonText: {
    fontSize: 16,
    color: '#ffffff',
    fontWeight: '600',
  },
});
