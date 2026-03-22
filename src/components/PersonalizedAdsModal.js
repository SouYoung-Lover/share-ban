import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function PersonalizedAdsModal({ visible, onClose }) {
  const insets = useSafeAreaInsets();

  const handleAcceptAll = () => {
    onClose();
  };

  const handleAdjustPreferences = () => {
    onClose();
  };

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
                <Text style={styles.headerTitle}>Personalized Ads</Text>
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
              </View>

              {/* Content */}
              <View style={styles.content}>
                <Text style={styles.mainTitle}>Want a customized experience?{'\n'}We need your consent</Text>
                <Text style={styles.description}>
                  We use your personal data and take ads-related actions to match our offers to yours needs. Accept all instances of our data usage or adjust your preferences to accept only some of them.
                </Text>

                {/* Buttons */}
                <TouchableOpacity 
                  style={styles.acceptButton} 
                  onPress={handleAcceptAll}
                  activeOpacity={0.8}
                >
                  <Text style={styles.acceptButtonText}>Accept All</Text>
                </TouchableOpacity>

                <TouchableOpacity 
                  style={styles.adjustButton} 
                  onPress={handleAdjustPreferences}
                  activeOpacity={0.8}
                >
                  <Text style={styles.adjustButtonText}>Adjust Preferences</Text>
                </TouchableOpacity>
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
    paddingTop: 24,
    paddingBottom: 20,
  },
  mainTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  description: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 20,
    textAlign: 'center',
    marginBottom: 24,
  },
  acceptButton: {
    backgroundColor: '#06b6d4',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 12,
  },
  acceptButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  adjustButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
  },
  adjustButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#06b6d4',
  },
});
