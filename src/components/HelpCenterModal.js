import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, Linking } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function HelpCenterModal({ visible, onClose }) {
  const insets = useSafeAreaInsets();

  const faqs = [
    { question: 'How do I place an order?', answer: 'Browse products and tap the cart icon to checkout.' },
    { question: 'How do I track my order?', answer: 'Go to Orders section to view your order status.' },
    { question: 'Can I return items?', answer: 'Yes, items can be returned within 30 days of purchase.' },
    { question: 'How do I contact support?', answer: 'Email us at support@share-ban.com for assistance.' },
  ];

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
                <Text style={styles.headerTitle}>Help Center</Text>
                <TouchableOpacity style={styles.closeButton} onPress={onClose}>
                  <Ionicons name="close" size={24} color="#fff" />
                </TouchableOpacity>
              </View>

              {/* FAQs */}
              <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
                {faqs.map((item, index) => (
                  <View key={index} style={styles.faqItem}>
                    <Text style={styles.question}>{item.question}</Text>
                    <Text style={styles.answer}>{item.answer}</Text>
                  </View>
                ))}
                
                <TouchableOpacity 
                  style={styles.contactButton}
                  onPress={() => Linking.openURL('mailto:support@share-ban.com')}
                  activeOpacity={0.7}
                >
                  <Ionicons name="mail-outline" size={20} color="#06b6d4" />
                  <Text style={styles.contactButtonText}>Email Support</Text>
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
  faqItem: {
    marginBottom: 20,
  },
  question: {
    fontSize: 14,
    fontWeight: '600',
    color: '#06b6d4',
    marginBottom: 8,
  },
  answer: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    lineHeight: 20,
  },
  contactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    borderRadius: 12,
    paddingVertical: 14,
    marginTop: 12,
    marginBottom: 12,
  },
  contactButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#06b6d4',
    marginLeft: 8,
  },
});
