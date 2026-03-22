import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function PrivacyPolicyModal({ visible, onClose }) {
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
          >
            <View
              style={[
                styles.modalContainer,
                { paddingBottom: insets.bottom + 20 }
              ]}
            >
              {/* Header */}
              <View style={styles.header}>
                <Text style={styles.headerTitle}>Privacy Policy</Text>
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
              </View>

              {/* Content */}
              <ScrollView 
                style={styles.content} 
                contentContainerStyle={styles.contentContainer}
                showsVerticalScrollIndicator={false}
              >
                <Text style={styles.sectionTitle}>Data Collection</Text>
                <Text style={styles.sectionText}>
                  We collect personal information to provide and improve our services. This includes your name, email, and transaction history.
                </Text>

                <Text style={styles.sectionTitle}>Data Usage</Text>
                <Text style={styles.sectionText}>
                  Your data is used to process orders, send notifications, and personalize your experience. We never sell your personal information.
                </Text>

                <Text style={styles.sectionTitle}>Data Security</Text>
                <Text style={styles.sectionText}>
                  We use industry-standard encryption and security measures to protect your personal data from unauthorized access.
                </Text>

                <Text style={styles.sectionTitle}>Your Rights</Text>
                <Text style={styles.sectionText}>
                  You can request to view, edit, or delete your personal information at any time. Contact us for data access requests.
                </Text>

                <TouchableOpacity 
                  style={styles.viewFullButton}
                  onPress={() => Linking.openURL('https://share-ban.com/privacy')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.viewFullButtonText}>View Full Privacy Policy</Text>
                  <Ionicons name="arrow-forward-outline" size={18} color="#06b6d4" />
                </TouchableOpacity>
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
    paddingVertical: 16,
    paddingBottom: 40,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#06b6d4',
    marginTop: 16,
    marginBottom: 8,
  },
  sectionText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 20,
  },
  viewFullButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 20,
    marginBottom: 12,
  },
  viewFullButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#06b6d4',
    marginRight: 8,
  },
});
