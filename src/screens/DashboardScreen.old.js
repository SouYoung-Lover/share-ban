import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StatusBar,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Dimensions,
  FlatList
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AnimatedScreen from '../components/AnimatedScreen';

const { width: screenWidth } = Dimensions.get('window');

export default function DashboardScreen() {
  const insets = useSafeAreaInsets();
  const [activeSlide, setActiveSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [countdown, setCountdown] = useState({ hours: 4, minutes: 52, seconds: 33 });
  const [activeBudgetFilter, setActiveBudgetFilter] = useState('Up to $25');
  const carouselRef = useRef(null);

  // Carousel data
  const carouselSlides = [
    { id: 1, subtitle: 'UP TO EVEN', title: 'CHEAP AS DUCK', tagline: 'Up to even 98% off!' },
    { id: 2, subtitle: 'GAMING SUBSCRIPTIONS', title: 'Ultimate Gaming Access', tagline: 'All Major Platforms' },
    { id: 3, subtitle: 'SUBSCRIPTION BUNDLES', title: 'Get More Pay Less', tagline: 'Limited Time Offers' },
  ];

  // Categories
  const categories = ['Games', 'VOD', 'XBOX Live', 'Subscriptions', 'PSN', 'Nintendo'];

  // Limited Deals
  const limitedDeals = [
    { id: 1, name: 'Netflix Premium 1 Year', price: 119.99, originalPrice: 179.88, discount: 33, icon: 'tv', colors: ['#dc2626', '#000000'] },
    { id: 2, name: 'Spotify Premium Family 6 Months', price: 44.99, originalPrice: 89.94, discount: 50, icon: 'musical-notes', colors: ['#22c55e', '#15803d'] },
  ];

  // Bundles
  const bundles = [
    {
      id: 1,
      name: 'Ultimate Streaming Bundle',
      items: [
        { name: 'Netflix Premium 3 Months', price: 44.99 },
        { name: 'Disney+ 3 Months', price: 29.99 },
        { name: 'Spotify Premium 3 Months', price: 29.99 },
      ],
      totalPrice: 89.99,
      savings: 14.98,
      colors: ['#a855f7', '#db2777'],
    },
    {
      id: 2,
      name: 'Gaming Essentials Pack',
      items: [
        { name: 'Xbox Game Pass Ultimate 3 Months', price: 44.99 },
        { name: 'PlayStation Plus 3 Months', price: 29.99 },
        { name: 'Nintendo Switch Online 12 Months', price: 19.99 },
      ],
      totalPrice: 84.99,
      savings: 9.98,
      colors: ['#16a34a', '#0891b2'],
    },
  ];

  // Streaming Subscriptions
  const streamingItems = [
    { id: 1, name: 'Netflix Premium 1 Year', type: 'Account', region: 'Global', price: 119.99, icon: 'tv', colors: ['#dc2626', '#000000'] },
    { id: 2, name: 'Disney+ Premium 6 Months', type: 'Account', region: 'US/EU', price: 44.99, icon: 'film', colors: ['#2563eb', '#9333ea'] },
    { id: 3, name: 'YouTube Premium 3 Months', type: 'Key', region: 'Global', price: 35.99, icon: 'logo-youtube', colors: ['#ef4444', '#b91c1c'] },
    { id: 4, name: 'Apple Music 6 Months', type: 'Account', region: 'Global', price: 59.99, icon: 'headset', colors: ['#ec4899', '#ef4444'] },
  ];

  // Gaming Subscriptions
  const gamingItems = [
    { id: 1, name: 'Xbox Game Pass Ultimate 3 Months', type: 'Key', region: 'Global', price: 39.99, icon: 'game-controller', colors: ['#16a34a', '#166534'] },
    { id: 2, name: 'PlayStation Plus Premium 1 Year', type: 'Account', region: 'US/EU', price: 119.99, icon: 'game-controller', colors: ['#1d4ed8', '#312e81'] },
    { id: 3, name: 'Nintendo Switch Online 12 Months', type: 'Key', region: 'Global', price: 19.99, icon: 'game-controller', colors: ['#dc2626', '#b91c1c'] },
  ];

  // Steam Gift Cards
  const steamCards = [
    { id: 1, amount: 10, region: 'Global', price: 10 },
    { id: 2, amount: 20, region: 'US/EU', price: 20 },
    { id: 3, amount: 50, region: 'Global', price: 50 },
    { id: 4, amount: 100, region: 'Global', price: 100 },
  ];

  // PlayStation Gift Cards
  const playstationCards = [
    { id: 1, amount: 10, region: 'US', price: 10 },
    { id: 2, amount: 25, region: 'EU', price: 25 },
    { id: 3, amount: 50, region: 'Global', price: 50 },
    { id: 4, amount: 75, region: 'US/EU', price: 75 },
  ];

  // Bestsellers
  const bestsellers = [
    { id: 1, name: 'Netflix Premium 1 Year', price: 119.99, icon: 'tv', colors: ['#dc2626', '#000000'] },
    { id: 2, name: 'Spotify Premium 6 Months', price: 59.99, icon: 'musical-notes', colors: ['#22c55e', '#15803d'] },
    { id: 3, name: 'Xbox Game Pass Ultimate', price: 44.99, icon: 'game-controller', colors: ['#16a34a', '#166534'] },
  ];

  // New Releases
  const newReleases = [
    { id: 1, name: 'Disney+ Premium Bundle', price: 89.99, icon: 'film', colors: ['#2563eb', '#9333ea'] },
    { id: 2, name: 'Apple Music Family Plan', price: 149.99, icon: 'headset', colors: ['#ec4899', '#ef4444'] },
    { id: 3, name: 'PlayStation Plus Extra', price: 99.99, icon: 'game-controller', colors: ['#1d4ed8', '#312e81'] },
  ];

  // Budget Filters
  const budgetFilters = ['Up to $10', 'Up to $25', 'Up to $50', 'Up to $100'];

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown(prev => {
        let { hours, minutes, seconds } = prev;
        seconds--;
        if (seconds < 0) {
          seconds = 59;
          minutes--;
        }
        if (minutes < 0) {
          minutes = 59;
          hours--;
        }
        if (hours < 0) {
          hours = 23;
        }
        return { hours, minutes, seconds };
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Auto-scroll carousel
  useEffect(() => {
    if (isPaused) return;
    
    const interval = setInterval(() => {
      const nextIndex = (activeSlide + 1) % carouselSlides.length;
      setActiveSlide(nextIndex);
      carouselRef.current?.scrollToIndex({ index: nextIndex, animated: true });
    }, 5000);
    return () => clearInterval(interval);
  }, [activeSlide, isPaused]);

  // Carousel navigation
  const goToPrevSlide = () => {
    const prevIndex = activeSlide === 0 ? carouselSlides.length - 1 : activeSlide - 1;
    setActiveSlide(prevIndex);
    carouselRef.current?.scrollToIndex({ index: prevIndex, animated: true });
  };

  const goToNextSlide = () => {
    const nextIndex = (activeSlide + 1) % carouselSlides.length;
    setActiveSlide(nextIndex);
    carouselRef.current?.scrollToIndex({ index: nextIndex, animated: true });
  };

  const formatTime = (num) => num.toString().padStart(2, '0');

  // Service Logo Component
  const ServiceLogo = ({ icon, colors, size = 64 }) => (
    <LinearGradient
      colors={colors}
      style={[styles.serviceLogo, { width: size, height: size }]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
    >
      <Ionicons name={icon} size={size * 0.375} color="#ffffff" />
    </LinearGradient>
  );

  // Section Header Component
  const SectionHeader = ({ icon, iconColor, title, showSeeAll = false }) => (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionHeaderLeft}>
        {icon && <Ionicons name={icon} size={20} color={iconColor} />}
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      {showSeeAll && (
        <TouchableOpacity style={styles.seeAllButton}>
          <Text style={styles.seeAllText}>See All</Text>
          <Ionicons name="chevron-forward" size={16} color="#06b6d4" />
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <AnimatedScreen>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        
        {/* Black Status Bar Background */}
        <View style={[styles.statusBarBackground, { height: insets.top }]} />

      <ScrollView 
        style={styles.scrollView} 
        showsVerticalScrollIndicator={false}
        bounces={false}
        overScrollMode="never"
        contentContainerStyle={{ paddingTop: insets.top }}
      >
        {/* Dark Header Area with Blurred Background Effect */}
        <LinearGradient
          colors={['#1a1a2e', '#16213e', '#0f0f23']}
          style={styles.headerArea}
        >
          {/* Carousel */}
          <View style={styles.carouselContainer}>
            <FlatList
              ref={carouselRef}
              data={carouselSlides}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={(e) => {
                const index = Math.round(e.nativeEvent.contentOffset.x / (screenWidth - 48));
                setActiveSlide(index);
              }}
              renderItem={({ item, index }) => (
                <LinearGradient
                  colors={['#06b6d4', '#8b5cf6', '#1e1b4b']}
                  style={styles.carouselSlide}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                >
                  <View style={styles.carouselOverlay}>
                    <Text style={styles.carouselTitle}>{item.title}</Text>
                    <Text style={styles.carouselTagline}>{item.tagline}</Text>
                  </View>
                </LinearGradient>
              )}
              keyExtractor={(item) => item.id.toString()}
            />
            
            {/* Carousel Controls */}
            <View style={styles.carouselControls}>
              {/* Left: Pause + Indicators */}
              <View style={styles.carouselIndicators}>
                <TouchableOpacity style={styles.pauseButton} onPress={() => setIsPaused(!isPaused)}>
                  <Ionicons name={isPaused ? "play" : "pause"} size={14} color="#ffffff" />
                </TouchableOpacity>
                {carouselSlides.map((_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.carouselDot,
                      index === activeSlide ? styles.carouselDotActive : styles.carouselDotInactive
                    ]}
                  />
                ))}
              </View>
              
              {/* Right: Navigation Arrows */}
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
            <View style={styles.searchBar}>
              <Ionicons name="search" size={24} color="#6b7280" style={styles.searchIcon} />
              <TextInput
                style={styles.searchInput}
                placeholder="What are you looking for?"
                placeholderTextColor="#9ca3af"
              />
            </View>
          </View>

          {/* Discover Categories */}
          <View style={styles.section}>
            <TouchableOpacity style={styles.discoverHeader}>
              <Text style={styles.discoverTitle}>Discover categories</Text>
              <Ionicons name="chevron-forward" size={24} color="#6b7280" />
            </TouchableOpacity>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false} overScrollMode="never" decelerationRate="fast" style={styles.categoryScroll} contentContainerStyle={{ paddingRight: 24 }}>
              {categories.map((category, index) => (
                <TouchableOpacity key={index} style={styles.categoryChip}>
                  <Text style={styles.categoryChipText}>{category}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

        {/* Limited Deals */}
        <View style={styles.section}>
          <View style={styles.limitedDealsHeader}>
            <View style={styles.sectionHeaderLeft}>
              <Ionicons name="flame" size={20} color="#ef4444" />
              <Text style={styles.sectionTitle}>Limited Deals</Text>
            </View>
            <View style={styles.countdownBadge}>
              <Ionicons name="time" size={16} color="#ef4444" />
              <Text style={styles.countdownText}>
                {formatTime(countdown.hours)}:{formatTime(countdown.minutes)}:{formatTime(countdown.seconds)}
              </Text>
            </View>
          </View>
          {limitedDeals.map((deal) => (
            <View key={deal.id} style={styles.dealCard}>
              <ServiceLogo icon={deal.icon} colors={deal.colors} size={64} />
              <View style={styles.dealInfo}>
                <Text style={styles.dealName}>{deal.name}</Text>
                <View style={styles.dealPricing}>
                  <Text style={styles.dealPrice}>${deal.price.toFixed(2)}</Text>
                  <Text style={styles.dealOriginalPrice}>${deal.originalPrice.toFixed(2)}</Text>
                  <View style={styles.discountBadge}>
                    <Text style={styles.discountText}>-{deal.discount}%</Text>
                  </View>
                </View>
              </View>
              <TouchableOpacity style={styles.buyButton}>
                <Text style={styles.buyButtonText}>Buy</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Xbox Subscriptions */}
        <View style={styles.section}>
          <SectionHeader title="Xbox Subscriptions" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false} overScrollMode="never" decelerationRate="fast" style={styles.horizontalScroll} contentContainerStyle={{ paddingRight: 24 }}>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <LinearGradient colors={['#16a34a', '#15803d']} style={styles.productImageGradient}>
                  <Ionicons name="gift" size={40} color="#ffffff" />
                </LinearGradient>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">Xbox Live Gift Card</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">Xbox Live • Key • Cambodia</Text>
              <Text style={styles.productPrice}>$ 69.99</Text>
            </View>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <LinearGradient colors={['#22c55e', '#16a34a']} style={styles.productImageGradient}>
                  <Ionicons name="game-controller" size={40} color="#ffffff" />
                </LinearGradient>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">Xbox Game Pass Ultimate</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">Xbox Live • Key • Global</Text>
              <Text style={styles.productPrice}>$ 49.99</Text>
            </View>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <LinearGradient colors={['#4b5563', '#374151']} style={styles.productImageGradient}>
                  <Ionicons name="game-controller" size={40} color="#ffffff" />
                </LinearGradient>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">Xbox Game Pass</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">Xbox Live • Key • ASIA</Text>
              <Text style={styles.productPrice}>$ 9.99</Text>
            </View>
          </ScrollView>
        </View>

        {/* YouTube Subscriptions */}
        <View style={styles.section}>
          <SectionHeader title="YouTube Subscriptions" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false} overScrollMode="never" decelerationRate="fast" style={styles.horizontalScroll} contentContainerStyle={{ paddingRight: 24 }}>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <View style={styles.productImage}>
                  <Ionicons name="logo-youtube" size={48} color="#ef4444" />
                  <Text style={styles.productBadge}>$10</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">YouTube Premium</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">YouTube • Key • Cambodia</Text>
              <Text style={styles.productPrice}>$ 10.99</Text>
            </View>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <View style={styles.productImage}>
                  <Ionicons name="logo-youtube" size={48} color="#ef4444" />
                  <Text style={styles.productBadge}>$20</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">YouTube Premium</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">YouTube • Key • Global</Text>
              <Text style={styles.productPrice}>$ 21.49</Text>
            </View>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <View style={styles.productImage}>
                  <Ionicons name="logo-youtube" size={48} color="#ef4444" />
                  <Text style={styles.productBadge}>$50</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">YouTube Premium</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">YouTube • Key • Global</Text>
              <Text style={styles.productPrice}>$ 51.99</Text>
            </View>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <View style={styles.productImage}>
                  <Ionicons name="logo-youtube" size={48} color="#ef4444" />
                  <Text style={styles.productBadge}>$100</Text>
                </View>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">YouTube Premium</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">YouTube • Key • Cambodia</Text>
              <Text style={styles.productPrice}>$ 75.99</Text>
            </View>
          </ScrollView>
        </View>

        {/* ChatGPT Subscriptions */}
        <View style={styles.section}>
          <SectionHeader title="ChatGPT Subscriptions" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false} overScrollMode="never" decelerationRate="fast" style={styles.horizontalScroll} contentContainerStyle={{ paddingRight: 24 }}>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <LinearGradient colors={['#10b981', '#059669']} style={styles.productImageGradient}>
                  <Ionicons name="chatbubbles" size={40} color="#ffffff" />
                </LinearGradient>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">ChatGPT Gift Card</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">ChatGPT • Key • CAMBODIA</Text>
              <Text style={styles.productPrice}>$ 25.42</Text>
            </View>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <LinearGradient colors={['#6b7280', '#4b5563']} style={styles.productImageGradient}>
                  <Ionicons name="chatbubbles" size={40} color="#ffffff" />
                </LinearGradient>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">ChatGPT Gift Card</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">ChatGPT • Key • Global</Text>
              <Text style={styles.productPrice}>$ 41.13</Text>
            </View>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <LinearGradient colors={['#374151', '#1f2937']} style={styles.productImageGradient}>
                  <Ionicons name="sparkles" size={40} color="#ffffff" />
                </LinearGradient>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">ChatGPT Gift Card</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">OpenAI • Key • Global</Text>
              <Text style={styles.productPrice}>$ 10.84</Text>
            </View>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <LinearGradient colors={['#1e3a8a', '#1e40af']} style={styles.productImageGradient}>
                  <Ionicons name="diamond" size={40} color="#ffffff" />
                </LinearGradient>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">Gemini Gift Card</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">Google • Key • EU</Text>
              <Text style={styles.productPrice}>$ 20</Text>
            </View>
          </ScrollView>
        </View>

        {/* Spotify Subscriptions */}
        <View style={styles.section}>
          <SectionHeader title="Spotify Subscriptions" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} bounces={false} overScrollMode="never" decelerationRate="fast" style={styles.horizontalScroll} contentContainerStyle={{ paddingRight: 24 }}>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <LinearGradient colors={['#000000', '#1a1a1a']} style={styles.productImageGradient}>
                  <Ionicons name="musical-notes" size={40} color="#22c55e" />
                </LinearGradient>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">Spotify Premium</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">Spotify • Key • CAMBODIA</Text>
              <Text style={styles.productPrice}>$ 10.42</Text>
            </View>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <LinearGradient colors={['#22c55e', '#16a34a']} style={styles.productImageGradient}>
                  <Ionicons name="musical-notes" size={40} color="#ffffff" />
                </LinearGradient>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">Spotify Premium</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">Spotify • Key • CAMBODIA</Text>
              <Text style={styles.productPrice}>$ 12.13</Text>
            </View>
            <View style={styles.productCard}>
              <View style={styles.productImageContainer}>
                <LinearGradient colors={['#ef4444', '#dc2626']} style={styles.productImageGradient}>
                  <Ionicons name="musical-notes" size={40} color="#ffffff" />
                </LinearGradient>
              </View>
              <TouchableOpacity style={styles.cartButton}>
                <Ionicons name="cart-outline" size={20} color="#ffffff" />
              </TouchableOpacity>
              <Text style={styles.productName} numberOfLines={2} ellipsizeMode="tail">Apple Music</Text>
              <Text style={styles.productDetails} numberOfLines={2} ellipsizeMode="tail">Apple • Key • Global</Text>
              <Text style={styles.productPrice}>$ 4.99</Text>
            </View>
          </ScrollView>
        </View>

        {/* Subscription Banner */}
        <View style={styles.section}>
          <LinearGradient
            colors={['#06b6d4', '#2563eb']}
            style={styles.promoBanner}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
          >
            <Ionicons name="sparkles" size={48} color="#ffffff" />
            <Text style={styles.promoTitle}>Subscription Deals!</Text>
            <Text style={styles.promoDescription}>Save big on your favorite streaming services</Text>
            <TouchableOpacity style={styles.promoButton}>
              <Text style={styles.promoButtonText}>Shop Now</Text>
            </TouchableOpacity>
          </LinearGradient>
        </View>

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
    backgroundColor: '#ffffff',
  },
  statusBarBackground: {
    backgroundColor: '#000000',
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
  },
  scrollView: {
    flex: 1,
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
  },
  carouselOverlay: {
    padding: 24,
  },
  carouselTitle: {
    fontSize: 32,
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
    backgroundColor: '#ffffff',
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
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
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
    color: '#000000',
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000000',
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
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000000',
  },
  categoryScroll: {
    marginHorizontal: -24,
    paddingHorizontal: 24,
  },
  categoryChip: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#d1d5db',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 12,
    marginRight: 12,
  },
  categoryChipText: {
    fontSize: 14,
    color: '#374151',
  },
  limitedDealsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  countdownBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fef2f2',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
    gap: 6,
  },
  countdownText: {
    fontSize: 14,
    color: '#ef4444',
    fontWeight: '600',
  },
  dealCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  serviceLogo: {
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dealInfo: {
    flex: 1,
    marginLeft: 16,
  },
  dealName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000000',
    marginBottom: 4,
  },
  dealPricing: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dealPrice: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#06b6d4',
  },
  dealOriginalPrice: {
    fontSize: 14,
    color: '#9ca3af',
    textDecorationLine: 'line-through',
  },
  discountBadge: {
    backgroundColor: '#fef2f2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  discountText: {
    fontSize: 12,
    color: '#ef4444',
    fontWeight: '600',
  },
  buyButton: {
    backgroundColor: '#06b6d4',
    height: 40,
    paddingHorizontal: 24,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buyButtonText: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '600',
  },
  bundlesScroll: {
    marginHorizontal: -24,
    paddingHorizontal: 24,
  },
  bundleCard: {
    width: 280,
    borderRadius: 16,
    padding: 20,
    marginRight: 12,
  },
  bundleName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 12,
  },
  bundleItems: {
    marginBottom: 12,
  },
  bundleItem: {
    fontSize: 14,
    color: '#ffffff',
    marginBottom: 8,
  },
  bundleDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    marginBottom: 12,
  },
  bundlePricing: {
    marginBottom: 16,
  },
  bundleTotalLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  bundleTotalPrice: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  bundleSavings: {
    fontSize: 16,
    color: '#ffffff',
  },
  bundleButton: {
    backgroundColor: '#ffffff',
    height: 48,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bundleButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#9333ea',
  },
  subscriptionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  subscriptionInfo: {
    flex: 1,
    marginLeft: 16,
  },
  subscriptionName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#000000',
    marginBottom: 6,
  },
  subscriptionMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeBadgePurple: {
    backgroundColor: '#f3e8ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeBadgePurpleText: {
    fontSize: 12,
    color: '#7e22ce',
    fontWeight: '500',
  },
  typeBadgeGreen: {
    backgroundColor: '#dcfce7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  typeBadgeGreenText: {
    fontSize: 12,
    color: '#15803d',
    fontWeight: '500',
  },
  regionText: {
    fontSize: 12,
    color: '#6b7280',
  },
  subscriptionPrice: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#06b6d4',
  },
  giftCardsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  giftCard: {
    width: '48%',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  giftCardLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    marginTop: 8,
  },
  giftCardAmount: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  giftCardRegion: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    marginBottom: 12,
  },
  giftCardButton: {
    backgroundColor: '#ffffff',
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  giftCardButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#2563eb',
  },
  giftCardButtonPS: {
    backgroundColor: '#ffffff',
    height: 36,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  giftCardButtonTextPS: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1d4ed8',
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
  },
  productImageGradient: {
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  productImage: {
    width: '100%',
    height: '100%',
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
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
  productBadge: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    backgroundColor: '#ffffff',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    fontSize: 12,
    fontWeight: '600',
    color: '#000000',
    overflow: 'hidden',
  },
  productName: {
    fontSize: 13,
    fontWeight: '600',
    color: '#000000',
    marginBottom: 4,
    lineHeight: 18,
  },
  productDetails: {
    fontSize: 11,
    color: '#6b7280',
    marginBottom: 6,
    lineHeight: 14,
  },
  productPrice: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#06b6d4',
  },
  bestsellersCard: {
    width: 160,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  bestsellersName: {
    fontSize: 14,
    color: '#000000',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 8,
    height: 36,
  },
  bestsellersPrice: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#06b6d4',
    marginBottom: 12,
  },
  buyNowButton: {
    backgroundColor: '#06b6d4',
    height: 32,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  buyNowText: {
    fontSize: 12,
    color: '#ffffff',
    fontWeight: '600',
  },
  budgetFiltersScroll: {
    marginHorizontal: -24,
    paddingHorizontal: 24,
  },
  budgetChip: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#e5e7eb',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginRight: 8,
  },
  budgetChipActive: {
    backgroundColor: '#06b6d4',
    borderColor: '#06b6d4',
  },
  budgetChipText: {
    fontSize: 14,
    color: '#374151',
  },
  budgetChipTextActive: {
    color: '#ffffff',
  },
  promoBanner: {
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
  },
  promoTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    marginTop: 12,
  },
  promoDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 16,
    textAlign: 'center',
  },
  promoButton: {
    backgroundColor: '#ffffff',
    height: 40,
    paddingHorizontal: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  promoButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0891b2',
  },
  bottomPadding: {
    height: 100,
  },
});
