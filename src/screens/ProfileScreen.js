import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl, StatusBar, Alert, Linking, Platform, ActivityIndicator, Modal, TextInput } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AnimatedScreen from '../components/AnimatedScreen';
import CurrencyModal from '../components/CurrencyModal';

import PersonalizedAdsModal from '../components/PersonalizedAdsModal';
import MarketingEmailsModal from '../components/MarketingEmailsModal';
import DataPrivacyModal from '../components/DataPrivacyModal';
import HelpCenterModal from '../components/HelpCenterModal';
import PrivacyPolicyModal from '../components/PrivacyPolicyModal';
import TermsAndConditionsModal from '../components/TermsAndConditionsModal';
import AboutModal from '../components/AboutModal';
import { useAuth } from '../context/AuthContext';
import { useCurrency } from '../context/CurrencyContext';
import { uploadAvatar, updateMyProfile } from '../services/api';
import { supabase } from '../config/supabase';

export default function ProfileScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { user, profile, signOut, refreshProfile } = useAuth();
  const { currency, setCurrency } = useCurrency();
  const [currencyModalVisible, setCurrencyModalVisible] = useState(false);

  const [personalizedAdsModalVisible, setPersonalizedAdsModalVisible] = useState(false);
  const [marketingEmailsModalVisible, setMarketingEmailsModalVisible] = useState(false);
  const [dataPrivacyModalVisible, setDataPrivacyModalVisible] = useState(false);
  const [helpCenterModalVisible, setHelpCenterModalVisible] = useState(false);
  const [privacyPolicyModalVisible, setPrivacyPolicyModalVisible] = useState(false);
  const [termsModalVisible, setTermsModalVisible] = useState(false);
  const [aboutModalVisible, setAboutModalVisible] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [unreadNotifCount, setUnreadNotifCount] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [editNameModalVisible, setEditNameModalVisible] = useState(false);
  const [editNameValue, setEditNameValue] = useState('');
  const [savingName, setSavingName] = useState(false);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshProfile();
    setRefreshing(false);
  }, [refreshProfile]);

  // Refresh profile + unread count when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      refreshProfile();
      const fetchUnread = async () => {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;
        const { count } = await supabase
          .from('notifications')
          .select('*', { count: 'exact', head: true })
          .eq('user_id', user.id)
          .eq('is_read', false);
        setUnreadNotifCount(count || 0);
      };
      fetchUnread();
    }, [])
  );

  const handleLogout = async () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            const { error } = await signOut();
            if (error) {
              Alert.alert('Error', 'Failed to logout. Please try again.');
            }
            // Navigation will be handled automatically by AuthContext
          },
        },
      ]
    );
  };

  const handleLanguagePress = async () => {
    try {
      if (Platform.OS === 'android') {
        await Linking.sendIntent('android.settings.LOCALE_SETTINGS');
      } else if (Platform.OS === 'ios') {
        // Deep-link to Language & Region in iOS Settings
        const url = 'App-prefs:General&path=LANGUAGE_REGION';
        const supported = await Linking.canOpenURL(url);
        if (supported) {
          await Linking.openURL(url);
        } else {
          // Fallback for older iOS
          await Linking.openURL('App-prefs:root=General&path=LANGUAGE_REGION');
        }
      }
    } catch (error) {
      Alert.alert(
        'Unable to Open Settings',
        'Please go to Settings → General → Language & Region to change the language.',
        [{ text: 'OK' }]
      );
    }
  };

  // Get user display name and avatar from metadata or email
  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || 'User';

  const handleEditName = () => {
    setEditNameValue(profile?.full_name || user?.user_metadata?.full_name || '');
    setEditNameModalVisible(true);
  };

  const handleSaveName = async () => {
    const trimmed = editNameValue.trim();
    if (!trimmed) {
      Alert.alert('Error', 'Username cannot be empty.');
      return;
    }
    setSavingName(true);
    try {
      const { error } = await updateMyProfile({ full_name: trimmed });
      if (error) throw error;
      await refreshProfile();
      setEditNameModalVisible(false);
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to update username.');
    } finally {
      setSavingName(false);
    }
  };
  const avatarUrl = profile?.avatar_url || user?.user_metadata?.avatar_url || user?.user_metadata?.picture;

  const handleChangeAvatar = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please allow access to your photo library to change your avatar.',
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

    setUploadingAvatar(true);
    try {
      const { data, error } = await uploadAvatar(result.assets[0].uri, 'avatar_url');
      if (error) throw error;
      refreshProfile();
    } catch (err) {
      Alert.alert('Upload Failed', err.message || 'Could not update your avatar.');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const MenuItem = ({ icon, text, onPress, badge }) => (
    <TouchableOpacity style={styles.menuItem} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.menuItemLeft}>
        <Ionicons name={icon} size={24} color="#a0a0a0" />
        <Text style={styles.menuItemText}>{text}</Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {badge > 0 && (
          <View style={styles.menuItemBadge}>
            <Text style={styles.menuItemBadgeText}>{badge > 99 ? '99+' : badge}</Text>
          </View>
        )}
        <Ionicons name="chevron-forward" size={20} color="#6b7280" />
      </View>
    </TouchableOpacity>
  );

  const SectionHeader = ({ title }) => (
    <Text style={styles.sectionHeader}>{title}</Text>
  );

  return (
    <AnimatedScreen>
      <View style={styles.container}>
      <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
      
      <ScrollView 
        contentContainerStyle={[styles.scrollContent, { paddingTop: insets.top }]}
        bounces={false}
        overScrollMode="never"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#06b6d4" colors={['#06b6d4']} />}
      >
        {/* Header Section with Gradient */}
        <LinearGradient
          colors={['#1a1a2e', '#16213e']}
          style={styles.header}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        >
          <View style={styles.headerContent}>
            <Text style={styles.appName}>Share-Ban</Text>
            <TouchableOpacity onPress={handleChangeAvatar} activeOpacity={0.7} disabled={uploadingAvatar}>
              <View style={styles.avatarContainer}>
                {uploadingAvatar ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : avatarUrl ? (
                  <Image 
                    source={{ uri: avatarUrl }} 
                    style={styles.avatarImage}
                    placeholder={require('../../assets/icon.png')}
                    cachePolicy="memory-disk"
                  />
                ) : (
                  <Ionicons name="person" size={40} color="#ffffff" />
                )}
                <View style={styles.avatarBadge}>
                  <Ionicons name="camera" size={14} color="#ffffff" />
                </View>
              </View>
            </TouchableOpacity>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={styles.username}>{displayName}</Text>
              <TouchableOpacity onPress={handleEditName} activeOpacity={0.7}>
                <Ionicons name="pencil" size={16} color="#06b6d4" />
              </TouchableOpacity>
            </View>
            {user?.email && <Text style={styles.userEmail}>{user.email}</Text>}
          </View>
        </LinearGradient>

        {/* Buying Section */}
        <View style={styles.section}>
          <SectionHeader title="BUYING" />
          <MenuItem 
            icon="cart-outline" 
            text="Orders" 
            onPress={() => navigation.navigate('Orders')} 
          />
        </View>

        {/* Selling Section */}
        <View style={styles.section}>
          {profile?.role === 'seller' ? (
            <>
              <SectionHeader title="SELLING" />
              <MenuItem 
                icon="storefront-outline" 
                text="Seller Dashboard" 
                onPress={() => navigation.navigate('SellerDashboard')} 
              />
              <MenuItem 
                icon="layers-outline" 
                text="My Inventory" 
                onPress={() => navigation.navigate('SellerInventory')} 
              />
              <MenuItem 
                icon="add-circle-outline" 
                text="Add Listing" 
                onPress={() => navigation.navigate('AddListing')} 
              />
            </>
          ) : (
            <>
              <SectionHeader title="BECOME A SELLER" />
              <View style={styles.sellerPromoCard}>
                <View style={styles.sellerPromoIcon}>
                  <Ionicons name="rocket" size={32} color="#06b6d4" />
                </View>
                <Text style={styles.sellerPromoTitle}>Start Selling Today</Text>
                <Text style={styles.sellerPromoText}>
                  Turn your subscription keys into profit. Join thousands of sellers on Share-Ban.
                </Text>
                <TouchableOpacity 
                  style={styles.becomeSellerButton}
                  onPress={() => navigation.navigate('SellerOnboarding')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.becomeSellerText}>Become a Seller</Text>
                  <Ionicons name="arrow-forward" size={20} color="#fff" />
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* Settings Section */}
        <View style={styles.section}>
          <SectionHeader title="SETTINGS" />
          <MenuItem 
            icon="wallet-outline" 
            text={`Currency: ${currency}`} 
            onPress={() => setCurrencyModalVisible(true)} 
          />
          <MenuItem icon="globe-outline" text="Language: English" onPress={handleLanguagePress} />
          <MenuItem icon="notifications-outline" text="Notifications" onPress={() => navigation.navigate('Notifications')} badge={unreadNotifCount} />
          <MenuItem icon="eye-outline" text="Personalised advertising" onPress={() => setPersonalizedAdsModalVisible(true)} />
          <MenuItem icon="mail-outline" text="Marketing emails" onPress={() => setMarketingEmailsModalVisible(true)} />
          <MenuItem icon="shield-checkmark-outline" text="Data Privacy" onPress={() => setDataPrivacyModalVisible(true)} />
        </View>

        {/* Support Section */}
        <View style={styles.section}>
          <SectionHeader title="SUPPORT" />
          <MenuItem icon="headset-outline" text="Help center" onPress={() => setHelpCenterModalVisible(true)} />
        </View>

        {/* Legal Section */}
        <View style={styles.section}>
          <SectionHeader title="LEGAL" />
          <MenuItem icon="document-text-outline" text="Privacy Policy" onPress={() => setPrivacyPolicyModalVisible(true)} />
          <MenuItem icon="document-text-outline" text="Terms and conditions" onPress={() => setTermsModalVisible(true)} />
        </View>

        {/* About Section */}
        <View style={styles.section}>
          <SectionHeader title="ABOUT" />
          <MenuItem icon="information-circle-outline" text="About Share-Ban" onPress={() => setAboutModalVisible(true)} />
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout} activeOpacity={0.7}>
          <Ionicons name="log-out-outline" size={20} color="#ef4444" />
          <Text style={styles.logoutText}>Logout</Text>
        </TouchableOpacity>

        {/* Bottom Padding for Navigation */}
        <View style={styles.bottomPadding} />
      </ScrollView>

      {/* Currency Modal */}
      <CurrencyModal
        visible={currencyModalVisible}
        onClose={() => setCurrencyModalVisible(false)}
        selectedCurrency={currency}
        onSelectCurrency={setCurrency}
      />



      {/* Personalized Ads Modal */}
      <PersonalizedAdsModal
        visible={personalizedAdsModalVisible}
        onClose={() => setPersonalizedAdsModalVisible(false)}
      />

      {/* Marketing Emails Modal */}
      <MarketingEmailsModal
        visible={marketingEmailsModalVisible}
        onClose={() => setMarketingEmailsModalVisible(false)}
      />

      {/* Data Privacy Modal */}
      <DataPrivacyModal
        visible={dataPrivacyModalVisible}
        onClose={() => setDataPrivacyModalVisible(false)}
      />

      {/* Help Center Modal */}
      <HelpCenterModal
        visible={helpCenterModalVisible}
        onClose={() => setHelpCenterModalVisible(false)}
      />

      {/* Privacy Policy Modal */}
      <PrivacyPolicyModal
        visible={privacyPolicyModalVisible}
        onClose={() => setPrivacyPolicyModalVisible(false)}
      />

      {/* Terms and Conditions Modal */}
      <TermsAndConditionsModal
        visible={termsModalVisible}
        onClose={() => setTermsModalVisible(false)}
      />

      {/* About Modal */}
      <AboutModal
        visible={aboutModalVisible}
        onClose={() => setAboutModalVisible(false)}
      />

      {/* Edit Username Modal */}
      <Modal
        visible={editNameModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setEditNameModalVisible(false)}
      >
        <TouchableOpacity
          style={editNameStyles.overlay}
          activeOpacity={1}
          onPress={() => setEditNameModalVisible(false)}
        >
          <TouchableOpacity activeOpacity={1} onPress={(e) => e.stopPropagation()} style={editNameStyles.card}>
            <Text style={editNameStyles.title}>Edit Username</Text>
            <TextInput
              style={editNameStyles.input}
              value={editNameValue}
              onChangeText={setEditNameValue}
              placeholder="Enter new username"
              placeholderTextColor="#6b7280"
              maxLength={50}
              autoFocus
            />
            <View style={editNameStyles.actions}>
              <TouchableOpacity
                style={editNameStyles.cancelBtn}
                onPress={() => setEditNameModalVisible(false)}
              >
                <Text style={editNameStyles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[editNameStyles.saveBtn, savingName && { opacity: 0.5 }]}
                onPress={handleSaveName}
                disabled={savingName}
              >
                {savingName ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={editNameStyles.saveText}>Save</Text>
                )}
              </TouchableOpacity>
            </View>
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
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    paddingTop: 16,
    paddingBottom: 24,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  headerContent: {
    alignItems: 'center',
    paddingTop: 16,
  },
  appName: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 16,
  },
  avatarContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(6, 182, 212, 0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatarImage: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  avatarBadge: {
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
    borderColor: '#1a1a2e',
  },
  username: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  userEmail: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    marginTop: 4,
  },
  section: {
    paddingHorizontal: 24,
    marginTop: 32,
  },
  sectionHeader: {
    fontSize: 12,
    fontWeight: '600',
    color: 'rgba(255, 255, 255, 0.4)',
    letterSpacing: 1,
    marginBottom: 16,
    textTransform: 'uppercase',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderRadius: 8,
  },
  menuItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  menuItemText: {
    fontSize: 16,
    color: '#ffffff',
  },
  menuItemBadge: {
    backgroundColor: '#ef4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  menuItemBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 24,
    marginTop: 32,
    paddingVertical: 16,
    borderRadius: 8,
  },
  logoutText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#ef4444',
  },
  bottomPadding: {
    height: 80,
  },
  sellerPromoCard: {
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.2)',
  },
  sellerPromoIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  sellerPromoTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 8,
  },
  sellerPromoText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  becomeSellerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#06b6d4',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 10,
    gap: 8,
  },
  becomeSellerText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

const editNameStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  card: {
    backgroundColor: '#1a1a2e',
    borderRadius: 16,
    padding: 24,
    width: '100%',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 16,
  },
  input: {
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#ffffff',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    marginBottom: 20,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  cancelBtn: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#9ca3af',
  },
  saveBtn: {
    backgroundColor: '#06b6d4',
    paddingVertical: 10,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  saveText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
  },
});