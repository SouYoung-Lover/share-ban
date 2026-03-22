import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function TermsAndConditionsModal({ visible, onClose }) {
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
          <View style={{ height: '15%' }} />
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
                <Text style={styles.headerTitle}>Terms & Conditions</Text>
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
              </View>

              {/* Content */}
              <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                <Text style={styles.sectionTitle}>User Agreement</Text>
                <Text style={styles.sectionText}>
                  By using Share-Ban, you agree to comply with these terms and conditions. We reserve the right to modify these terms at any time.
                </Text>

                <Text style={styles.sectionTitle}>Account Responsibility</Text>
                <Text style={styles.sectionText}>
                  You are responsible for maintaining the confidentiality of your account credentials and all activities that occur under your account.
                </Text>

                <Text style={styles.sectionTitle}>Prohibited Activities</Text>
                <Text style={styles.sectionText}>
                  Users may not engage in fraudulent transactions, abuse the platform, or violate any applicable laws or regulations.
                </Text>

                <Text style={styles.sectionTitle}>Limitation of Liability</Text>
                <Text style={styles.sectionText}>
                  Share-Ban is provided on an "as-is" basis. We are not liable for any indirect or consequential damages arising from your use of our platform.
                </Text>

                <Text style={styles.sectionTitle}>Dispute Resolution</Text>
                <Text style={styles.sectionText}>
                  Any disputes will be resolved through binding arbitration in accordance with our dispute resolution procedures.
                </Text>

                <TouchableOpacity 
                  style={styles.viewFullButton}
                  onPress={() => Linking.openURL('https://share-ban.com/terms')}
                  activeOpacity={0.7}
                >
                  <Text style={styles.viewFullButtonText}>View Full Terms & Conditions</Text>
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
    paddingHorizontal: 20,
    paddingVertical: 16,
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
