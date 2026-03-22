import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StatusBar,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Image,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import AnimatedScreen from '../components/AnimatedScreen';
import { createDispute } from '../services/api';
import { supabase } from '../config/supabase';

const DISPUTE_REASONS = [
  {
    id: 'invalid_key',
    label: 'Invalid Key',
    description: 'The key does not work or is not recognized',
    icon: 'close-circle',
  },
  {
    id: 'wrong_region',
    label: 'Wrong Region',
    description: 'The key is for a different region than advertised',
    icon: 'globe',
  },
  {
    id: 'already_used',
    label: 'Already Used',
    description: 'The key has already been redeemed by someone else',
    icon: 'warning',
  },
  {
    id: 'other',
    label: 'Other Issue',
    description: 'Another problem not listed above',
    icon: 'help-circle',
  },
];

export default function DisputeScreen({ navigation, route }) {
  const { order } = route.params;
  const insets = useSafeAreaInsets();
  const [selectedReason, setSelectedReason] = useState(null);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [evidenceFiles, setEvidenceFiles] = useState([]);

  const product = order.listing?.product;

  const canSubmit = selectedReason && description.trim().length >= 10 && evidenceFiles.length > 0;

  // Check if order is within 48h escrow window
  const escrowDeadline = order.escrow_release_at 
    ? new Date(order.escrow_release_at) 
    : new Date(new Date(order.created_at).getTime() + 48 * 60 * 60 * 1000);
  const now = new Date();
  const isWithinEscrow = now < escrowDeadline;
  const hoursRemaining = Math.max(0, Math.floor((escrowDeadline - now) / (1000 * 60 * 60)));
  const minutesRemaining = Math.max(0, Math.floor(((escrowDeadline - now) % (1000 * 60 * 60)) / (1000 * 60)));

  const pickEvidence = async () => {
    if (evidenceFiles.length >= 5) {
      Alert.alert('Limit Reached', 'You can upload up to 5 files.');
      return;
    }

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please allow access to your photo library to attach evidence.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images', 'videos'],
      allowsMultipleSelection: true,
      quality: 0.6,
      selectionLimit: 5 - evidenceFiles.length,
    });

    if (!result.canceled && result.assets?.length) {
      const newFiles = result.assets.map((asset) => ({
        uri: asset.uri,
        type: asset.type || (asset.uri.match(/\.(mp4|mov|avi)$/i) ? 'video' : 'image'),
      }));
      setEvidenceFiles((prev) => [...prev, ...newFiles].slice(0, 5));
    }
  };

  const removeEvidence = (index) => {
    setEvidenceFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const uploadEvidence = async (file, userId, index) => {
    const ext = file.uri.split('.').pop()?.split('?')[0]?.toLowerCase() || 'jpg';
    const isVideo = file.type === 'video';
    const mimeType = isVideo ? `video/${ext === 'mov' ? 'quicktime' : ext}` : (ext === 'png' ? 'image/png' : 'image/jpeg');
    const fileName = `${userId}/${Date.now()}_${index}.${ext}`;

    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) throw new Error('Not authenticated');

    const supabaseUrl = 'https://adqquntsbdhhccyaksjp.supabase.co';
    const formBody = new FormData();
    formBody.append('file', { uri: file.uri, name: `evidence_${index}.${ext}`, type: mimeType });

    const uploadResponse = await fetch(
      `${supabaseUrl}/storage/v1/object/dispute-evidence/${fileName}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'x-upsert': 'true',
        },
        body: formBody,
      }
    );

    if (!uploadResponse.ok) {
      const errText = await uploadResponse.text();
      throw new Error(`Upload failed: ${errText}`);
    }

    return `${supabaseUrl}/storage/v1/object/public/dispute-evidence/${fileName}`;
  };

  const handleSubmit = async () => {
    if (!canSubmit) return;

    if (!isWithinEscrow) {
      Alert.alert(
        'Escrow Period Ended',
        'The 48-hour dispute window has passed. You can no longer open a dispute for this order.',
      );
      return;
    }

    Alert.alert(
      'Submit Dispute',
      'Are you sure you want to report an issue with this order? Our team will review your case.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit',
          style: 'destructive',
          onPress: async () => {
            setIsSubmitting(true);
            try {
              // Upload evidence files first
              const { data: { user } } = await supabase.auth.getUser();
              if (!user) throw new Error('Not authenticated');

              const evidenceUrls = await Promise.all(
                evidenceFiles.map((file, i) => uploadEvidence(file, user.id, i))
              );

              console.log('📝 Submitting dispute for order:', order.id);
              const { data, error } = await createDispute({
                order_id: order.id,
                seller_id: order.seller_id,
                reason: selectedReason,
                description: description.trim(),
                evidence_urls: evidenceUrls,
              });

              if (error) {
                console.error('❌ Dispute submission failed:', error);
                Alert.alert('Error', error.message || 'Failed to submit dispute');
                setIsSubmitting(false);
              } else {
                console.log('✅ Dispute submitted successfully:', data);
                Alert.alert(
                  'Dispute Submitted',
                  'Your dispute has been submitted successfully. Our team will review it within 24-48 hours.',
                  [{ text: 'OK', onPress: () => navigation.goBack() }],
                );
              }
            } catch (err) {
              console.error('❌ Unexpected error:', err);
              Alert.alert('Error', 'An unexpected error occurred');
              setIsSubmitting(false);
            }
          },
        },
      ],
    );
  };

  return (
    <AnimatedScreen>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />

        {/* Header */}
        <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
          <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#ffffff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Report Issue</Text>
          <View style={{ width: 40 }} />
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.scrollView}
            contentContainerStyle={styles.scrollContent}
            showsVerticalScrollIndicator={false}
          >
            {/* Order Info Card */}
            <View style={styles.orderInfoCard}>
              <View style={styles.orderInfoHeader}>
                <Ionicons name="cube" size={20} color="#06b6d4" />
                <Text style={styles.orderInfoTitle}>
                  {product?.name || 'Unknown Product'}
                </Text>
              </View>
              <Text style={styles.orderInfoId}>
                Order #{order.id.slice(0, 8).toUpperCase()}
              </Text>
              <View style={styles.escrowBadge}>
                <Ionicons
                  name={isWithinEscrow ? 'shield-checkmark' : 'shield'}
                  size={16}
                  color={isWithinEscrow ? '#10b981' : '#ef4444'}
                />
                <Text
                  style={[
                    styles.escrowText,
                    { color: isWithinEscrow ? '#10b981' : '#ef4444' },
                  ]}
                >
                  {isWithinEscrow
                    ? `Escrow active – ${hoursRemaining}h ${minutesRemaining}m remaining`
                    : 'Escrow period has ended'}
                </Text>
              </View>
            </View>

            {/* Reason Selector */}
            <Text style={styles.sectionTitle}>What's the issue?</Text>
            <View style={styles.reasonsContainer}>
              {DISPUTE_REASONS.map((reason) => (
                <TouchableOpacity
                  key={reason.id}
                  style={[
                    styles.reasonCard,
                    selectedReason === reason.id && styles.reasonCardActive,
                  ]}
                  onPress={() => setSelectedReason(reason.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.reasonHeader}>
                    <View
                      style={[
                        styles.reasonIconContainer,
                        selectedReason === reason.id && styles.reasonIconContainerActive,
                      ]}
                    >
                      <Ionicons
                        name={reason.icon}
                        size={20}
                        color={selectedReason === reason.id ? '#06b6d4' : 'rgba(255,255,255,0.3)'}
                      />
                    </View>
                    <View style={styles.reasonTextContainer}>
                      <Text
                        style={[
                          styles.reasonLabel,
                          selectedReason === reason.id && styles.reasonLabelActive,
                        ]}
                      >
                        {reason.label}
                      </Text>
                      <Text style={styles.reasonDescription}>{reason.description}</Text>
                    </View>
                    <View
                      style={[
                        styles.radioOuter,
                        selectedReason === reason.id && styles.radioOuterActive,
                      ]}
                    >
                      {selectedReason === reason.id && <View style={styles.radioInner} />}
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>

            {/* Description */}
            <Text style={styles.sectionTitle}>Describe the issue</Text>
            <View style={styles.descriptionContainer}>
              <TextInput
                style={styles.descriptionInput}
                multiline
                numberOfLines={5}
                placeholder="Please provide details about the issue you encountered with the key. Include any error messages or steps you took..."
                placeholderTextColor="rgba(255,255,255,0.3)"
                value={description}
                onChangeText={setDescription}
                textAlignVertical="top"
              />
              <Text style={styles.charCount}>
                {description.length}/500{' '}
                {description.length < 10 && description.length > 0
                  ? '(minimum 10 characters)'
                  : ''}
              </Text>
            </View>

            {/* Evidence Upload */}
            <Text style={styles.sectionTitle}>Upload Evidence</Text>
            <Text style={styles.evidenceHint}>
              Attach screenshots or videos showing the issue (required, up to 5 files)
            </Text>

            {evidenceFiles.length > 0 && (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.evidencePreviewScroll}
                contentContainerStyle={styles.evidencePreviewContainer}
              >
                {evidenceFiles.map((file, index) => (
                  <View key={index} style={styles.evidenceItem}>
                    {file.type === 'video' ? (
                      <View style={styles.evidenceVideoPlaceholder}>
                        <Ionicons name="videocam" size={28} color="#06b6d4" />
                        <Text style={styles.evidenceVideoLabel}>Video</Text>
                      </View>
                    ) : (
                      <Image source={{ uri: file.uri }} style={styles.evidenceImage} />
                    )}
                    <TouchableOpacity
                      style={styles.evidenceRemoveButton}
                      onPress={() => removeEvidence(index)}
                    >
                      <Ionicons name="close-circle" size={22} color="#ef4444" />
                    </TouchableOpacity>
                  </View>
                ))}
              </ScrollView>
            )}

            <TouchableOpacity
              style={styles.addEvidenceButton}
              onPress={pickEvidence}
              activeOpacity={0.7}
              disabled={evidenceFiles.length >= 5}
            >
              <Ionicons name="cloud-upload" size={24} color={evidenceFiles.length >= 5 ? 'rgba(255,255,255,0.3)' : '#06b6d4'} />
              <Text style={[styles.addEvidenceText, evidenceFiles.length >= 5 && { color: 'rgba(255,255,255,0.3)' }]}>
                {evidenceFiles.length === 0 ? 'Add Photo or Video' : `Add More (${evidenceFiles.length}/5)`}
              </Text>
            </TouchableOpacity>

            {/* Warning */}
            <View style={styles.warningCard}>
              <Ionicons name="information-circle" size={20} color="#f59e0b" />
              <Text style={styles.warningText}>
                Filing a false dispute may result in account suspension. Please ensure your claim is
                legitimate before submitting.
              </Text>
            </View>

            {/* Submit Button */}
            <TouchableOpacity
              style={[styles.submitButton, !canSubmit && styles.submitButtonDisabled]}
              onPress={handleSubmit}
              disabled={!canSubmit || isSubmitting}
              activeOpacity={0.8}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <>
                  <Ionicons name="flag" size={20} color="#ffffff" />
                  <Text style={styles.submitButtonText}>Submit Dispute</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={{ height: insets.bottom + 32 }} />
          </ScrollView>
        </KeyboardAvoidingView>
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
    backgroundColor: '#1a1a1a',
    paddingHorizontal: 16,
    paddingBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backButton: {
    padding: 4,
    width: 40,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    flex: 1,
    textAlign: 'center',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  // Order Info Card
  orderInfoCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 16,
    padding: 16,
    marginBottom: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  orderInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  orderInfoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  orderInfoId: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
    marginBottom: 12,
  },
  escrowBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
    borderRadius: 8,
    padding: 10,
  },
  escrowText: {
    fontSize: 12,
    fontWeight: '500',
  },
  // Section Title
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
  },
  // Reason Cards
  reasonsContainer: {
    marginBottom: 24,
    gap: 8,
  },
  reasonCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  reasonCardActive: {
    borderColor: '#06b6d4',
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
  },
  reasonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  reasonIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  reasonIconContainerActive: {
    backgroundColor: 'rgba(6, 182, 212, 0.2)',
  },
  reasonTextContainer: {
    flex: 1,
  },
  reasonLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  reasonLabelActive: {
    color: '#06b6d4',
  },
  reasonDescription: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.5)',
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  radioOuterActive: {
    borderColor: '#06b6d4',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#06b6d4',
  },
  // Description
  descriptionContainer: {
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 24,
  },
  descriptionInput: {
    color: '#ffffff',
    fontSize: 14,
    padding: 16,
    minHeight: 120,
    lineHeight: 20,
  },
  charCount: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.4)',
    paddingHorizontal: 16,
    paddingBottom: 12,
    textAlign: 'right',
  },
  // Warning
  warningCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 24,
    gap: 12,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: '#f59e0b',
    lineHeight: 18,
  },
  // Submit Button
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#ef4444',
    borderRadius: 12,
    paddingVertical: 16,
    gap: 8,
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  // Evidence
  evidenceHint: {
    fontSize: 13,
    color: 'rgba(255, 255, 255, 0.5)',
    marginBottom: 12,
  },
  evidencePreviewScroll: {
    marginBottom: 12,
  },
  evidencePreviewContainer: {
    gap: 10,
  },
  evidenceItem: {
    position: 'relative',
    width: 100,
    height: 100,
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  evidenceImage: {
    width: '100%',
    height: '100%',
    borderRadius: 10,
  },
  evidenceVideoPlaceholder: {
    width: '100%',
    height: '100%',
    backgroundColor: '#1a1a1a',
    alignItems: 'center',
    justifyContent: 'center',
  },
  evidenceVideoLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.5)',
    marginTop: 4,
  },
  evidenceRemoveButton: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: 11,
  },
  addEvidenceButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    paddingVertical: 16,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
    borderStyle: 'dashed',
    marginBottom: 24,
  },
  addEvidenceText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#06b6d4',
  },
});
