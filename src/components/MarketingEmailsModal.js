import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Switch } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function MarketingEmailsModal({ visible, onClose }) {
  const insets = useSafeAreaInsets();
  const [marketingEmailsEnabled, setMarketingEmailsEnabled] = useState(false);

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
          <TouchableOpacity 
            activeOpacity={1} 
            style={{ flex: 1 }}
            onPress={onClose}
          />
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
                <Text style={styles.headerTitle}>Marketing Emails</Text>
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
              </View>

              {/* Content */}
              <View style={styles.content}>
                <View style={styles.consentItem}>
                  <View style={styles.consentInfo}>
                    <Text style={styles.consentText}>
                      I give Share-Ban Limited consent to sending to my email commercial communication, including the one suited to me, about offers available on the Share-Ban marketplace
                    </Text>
                  </View>
                  <Switch
                    value={marketingEmailsEnabled}
                    onValueChange={setMarketingEmailsEnabled}
                    trackColor={{ false: '#374151', true: '#06b6d4' }}
                    thumbColor={marketingEmailsEnabled ? '#ffffff' : '#d1d5db'}
                    ios_backgroundColor="#374151"
                  />
                </View>

                <Text style={styles.disclaimer}>
                  The administrator of your personal data is Share-Ban Limited. You can withdraw your consent at anytime. If you withdraw your consent, it will not affect the legality of your data processed before. We process your personal data in line with our{' '}
                  <Text style={styles.privacyLink}>Privacy Policy</Text>.
                </Text>
              </View>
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
    justifyContent: 'flex-end',
  },
  modalTouchable: {
    alignSelf: 'stretch',
  },
  modalContainer: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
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
    paddingTop: 20,
    paddingBottom: 20,
  },
  consentItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  consentInfo: {
    flex: 1,
    marginRight: 16,
  },
  consentText: {
    fontSize: 14,
    color: '#ffffff',
    lineHeight: 22,
  },
  disclaimer: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.6)',
    lineHeight: 18,
  },
  privacyLink: {
    color: '#06b6d4',
    textDecorationLine: 'underline',
  },
});
