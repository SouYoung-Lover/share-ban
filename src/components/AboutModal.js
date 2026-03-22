import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function AboutModal({ visible, onClose }) {
  const insets = useSafeAreaInsets();

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <TouchableOpacity 
        style={styles.overlay} 
        activeOpacity={1} 
        onPress={onClose}
      >
        <View style={styles.modalWrapper}>
          <View style={{ height: '5%' }} />
          <TouchableOpacity 
            activeOpacity={1} 
            onPress={(e) => e.stopPropagation()}
            style={styles.modalTouchable}
            onStartShouldSetResponder={() => true}
          >
            <View
              style={[
                styles.modalContainer,
                { paddingBottom: insets.bottom + 20 }
              ]}
            >
              {/* Header */}
              <View style={styles.header}>
                <Text style={styles.headerTitle}>About Share-Ban</Text>
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
              </View>

              {/* Content */}
              <ScrollView 
                style={styles.content} 
                contentContainerStyle={styles.contentContainer}
                showsVerticalScrollIndicator={false}
                nestedScrollEnabled={true}
              >
                {/* App Logo/Icon */}
                <View style={styles.logoContainer}>
                  <View style={styles.logoCircle}>
                    <Ionicons name="bag-check-outline" size={40} color="#06b6d4" />
                  </View>
                </View>

                {/* App Name and Version */}
                <Text style={styles.appName}>Share-Ban</Text>
                <Text style={styles.version}>Version 1.0.0</Text>

                {/* Description */}
                <Text style={styles.description}>
                  Share-Ban is your ultimate marketplace for buying and selling quality products. Browse curated collections, track orders, and enjoy seamless transactions with our user-friendly platform.
                </Text>

                {/* Features */}
                <Text style={styles.sectionTitle}>Key Features</Text>
                <View style={styles.featuresList}>
                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle-outline" size={20} color="#06b6d4" />
                    <Text style={styles.featureText}>Browse & Discover Products</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle-outline" size={20} color="#06b6d4" />
                    <Text style={styles.featureText}>Secure Transactions</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle-outline" size={20} color="#06b6d4" />
                    <Text style={styles.featureText}>Track Your Orders</Text>
                  </View>
                  <View style={styles.featureItem}>
                    <Ionicons name="checkmark-circle-outline" size={20} color="#06b6d4" />
                    <Text style={styles.featureText}>Personalized Recommendations</Text>
                  </View>
                </View>

                {/* Company Info */}
                <Text style={styles.sectionTitle}>Company</Text>
                <Text style={styles.companyText}>
                  Share-Ban Limited{'\n'}
                  Founded in 2024{'\n'}
                  Global Marketplace Platform{'\n\n'}
                  Email: support@share-ban.com{'\n'}
                  Website: www.share-ban.com
                </Text>

                {/* Copyright */}
                <Text style={styles.copyright}>
                  © 2024 Share-Ban Limited. All rights reserved.
                </Text>
              </ScrollView>
            </View>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
  },
  modalWrapper: {
    flex: 1,
  },
  modalTouchable: {
    flex: 1,
  },
  modalContainer: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    flex: 1,
    paddingBottom: 0,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  contentContainer: {
    paddingHorizontal: 20,
    paddingVertical: 24,
    paddingBottom: 40,
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  appName: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 4,
  },
  version: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.6)',
    textAlign: 'center',
    marginBottom: 16,
  },
  description: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#06b6d4',
    marginBottom: 12,
  },
  featuresList: {
    marginBottom: 24,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  featureText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    marginLeft: 12,
  },
  companyText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 22,
    marginBottom: 20,
  },
  copyright: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    textAlign: 'center',
    marginBottom: 12,
  },
});
