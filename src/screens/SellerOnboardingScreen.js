import React, { useState, useEffect } from 'react';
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
  Image,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { submitSellerKYC, getMyKYC, updateSellerKYC, updateMyProfile } from '../services/api';
import { supabase } from '../config/supabase';
import { useAuth } from '../context/AuthContext';

const STEPS = [
  { id: 1, title: 'Business Info', icon: 'business-outline' },
  { id: 2, title: 'Verification', icon: 'shield-checkmark-outline' },
  { id: 3, title: 'Review', icon: 'checkmark-circle-outline' },
];



export default function SellerOnboardingScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { refreshProfile } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [existingKYC, setExistingKYC] = useState(null);
  const [checkingKYC, setCheckingKYC] = useState(true);

  // Form data
  const [formData, setFormData] = useState({
    businessName: '',
    businessType: 'individual',
    companyRegNumber: '',
    companyAddress: '',
    country: 'Cambodia',
    phone: '',
    documentType: 'national_id',
    documentFrontUri: null,
    documentBackUri: null,
    selfieUri: null,
  });

  useEffect(() => {
    checkExistingKYC();
  }, []);

  const checkExistingKYC = async () => {
    setCheckingKYC(true);
    const { data, error } = await getMyKYC();
    if (data) {
      setExistingKYC(data);
      // Pre-fill form with existing data
      // Only pre-fill image fields if they're already uploaded to Supabase Storage (https URLs).
      // Old local file:/// URIs from pre-storage submissions are no longer accessible on device.
      const isRemoteUrl = (url) => typeof url === 'string' && url.startsWith('http');
      setFormData({
        businessName: data.business_name || '',
        businessType: data.business_type || 'individual',
        companyRegNumber: data.company_reg_number || '',
        companyAddress: data.company_address || '',
        country: data.country || 'Cambodia',
        phone: data.phone || '',
        documentType: data.document_type || 'national_id',
        documentFrontUri: isRemoteUrl(data.document_front_url) ? data.document_front_url : null,
        documentBackUri: isRemoteUrl(data.document_back_url) ? data.document_back_url : null,
        selfieUri: isRemoteUrl(data.selfie_url) ? data.selfie_url : null,
      });
    }
    setCheckingKYC(false);
  };

  const pickImage = async (type) => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permission Required',
        'Please allow access to your photo library to upload documents.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Open Settings', onPress: () => Linking.openSettings() },
        ]
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: type === 'selfie' ? [1, 1] : [4, 3],
      quality: 0.6,
    });

    if (!result.canceled) {
      const uri = result.assets[0].uri;
      if (type === 'front') {
        setFormData({ ...formData, documentFrontUri: uri });
      } else if (type === 'back') {
        setFormData({ ...formData, documentBackUri: uri });
      } else {
        setFormData({ ...formData, selfieUri: uri });
      }
    }
  };

  const validateStep1 = () => {
    if (!formData.businessName.trim()) {
      Alert.alert('Error', 'Please enter your business/seller name');
      return false;
    }
    if (formData.businessType === 'company') {
      if (!formData.companyRegNumber.trim()) {
        Alert.alert('Error', 'Please enter your company registration number');
        return false;
      }
      if (!formData.companyAddress.trim()) {
        Alert.alert('Error', 'Please enter your company address');
        return false;
      }
    }
    if (!formData.phone.trim()) {
      Alert.alert('Error', 'Please enter your phone number');
      return false;
    }
    return true;
  };

  const validateStep2 = () => {
    if (!formData.documentFrontUri) {
      Alert.alert('Error', 'Please upload the front of your document');
      return false;
    }
    if (formData.documentType === 'national_id') {
      if (!formData.documentBackUri) {
        Alert.alert('Error', 'Please upload the back of your National ID');
        return false;
      }
      if (!formData.selfieUri) {
        Alert.alert('Error', 'Please upload a selfie holding your ID');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (currentStep === 1 && !validateStep1()) return;
    if (currentStep === 2 && !validateStep2()) return;
    setCurrentStep(currentStep + 1);
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      navigation.goBack();
    }
  };

  const uploadKycImage = async (uri, userId, label) => {
    // If it's already a public URL (resubmission with existing upload), skip
    if (uri.startsWith('http')) return uri;

    const rawExt = uri.split('.').pop()?.split('?')[0]?.toLowerCase() || 'jpg';
    const ext = ['jpg', 'jpeg', 'png', 'webp'].includes(rawExt) ? rawExt : 'jpg';
    const mimeType = ext === 'png' ? 'image/png' : 'image/jpeg';
    const fileName = `${userId}/${label}_${Date.now()}.${ext}`;

    // Use FormData with a direct REST POST — more reliable in React Native
    // than fetch(uri).blob() which can fail for newly picked images on Android.
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData?.session?.access_token;
    if (!token) throw new Error('Not authenticated');

    const supabaseUrl = 'https://adqquntsbdhhccyaksjp.supabase.co';
    const formData = new FormData();
    formData.append('file', { uri, name: `${label}.${ext}`, type: mimeType });

    const uploadResponse = await fetch(
      `${supabaseUrl}/storage/v1/object/kyc-documents/${fileName}`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'x-upsert': 'true',
        },
        body: formData,
      }
    );

    if (!uploadResponse.ok) {
      const errText = await uploadResponse.text();
      throw new Error(`Upload failed (${label}): ${errText}`);
    }

    return `${supabaseUrl}/storage/v1/object/public/kyc-documents/${fileName}`;
  };

  const handleSubmit = async () => {
    setIsLoading(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Upload images — passport only needs front
      const isPassport = formData.documentType === 'passport';
      const uploadPromises = [uploadKycImage(formData.documentFrontUri, user.id, 'doc_front')];
      if (!isPassport) {
        uploadPromises.push(
          uploadKycImage(formData.documentBackUri, user.id, 'doc_back'),
          uploadKycImage(formData.selfieUri, user.id, 'selfie'),
        );
      }
      const uploadResults = await Promise.all(uploadPromises);
      const frontUrl = uploadResults[0];
      const backUrl = isPassport ? null : uploadResults[1];
      const selfieUrl = isPassport ? null : uploadResults[2];

      const kycData = {
        business_name: formData.businessName.trim(),
        business_type: formData.businessType,
        ...(formData.businessType === 'company' && {
          company_reg_number: formData.companyRegNumber.trim(),
          company_address: formData.companyAddress.trim(),
        }),
        country: 'Cambodia',
        phone: formData.phone.trim(),
        document_type: formData.documentType,
        document_front_url: frontUrl,
        document_back_url: backUrl,
        selfie_url: selfieUrl,
        status: 'pending',
      };

      let result;
      if (existingKYC) {
        result = await updateSellerKYC(kycData);
      } else {
        result = await submitSellerKYC(kycData);
      }

      if (result.error) {
        Alert.alert('Error', result.error.message || 'Failed to submit KYC');
        return;
      }

      // Sync shop_name to profiles table immediately so it shows everywhere
      await updateMyProfile({ shop_name: formData.businessName.trim() });

      Alert.alert(
        'Application Submitted!',
        'Your seller application has been submitted for review. You will be notified once it is approved.',
        [{ text: 'OK', onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      Alert.alert('Error', err.message || 'Failed to upload documents');
    } finally {
      setIsLoading(false);
    }
  };

  const renderStepIndicator = () => (
    <View style={styles.stepIndicator}>
      {STEPS.map((step, index) => (
        <React.Fragment key={step.id}>
          <View style={styles.stepItem}>
            <View
              style={[
                styles.stepCircle,
                currentStep >= step.id && styles.stepCircleActive,
                currentStep > step.id && styles.stepCircleCompleted,
              ]}
            >
              {currentStep > step.id ? (
                <Ionicons name="checkmark" size={16} color="#fff" />
              ) : (
                <Text
                  style={[
                    styles.stepNumber,
                    currentStep >= step.id && styles.stepNumberActive,
                  ]}
                >
                  {step.id}
                </Text>
              )}
            </View>
            <Text
              style={[
                styles.stepTitle,
                currentStep >= step.id && styles.stepTitleActive,
              ]}
            >
              {step.title}
            </Text>
          </View>
          {index < STEPS.length - 1 && (
            <View
              style={[
                styles.stepLine,
                currentStep > step.id && styles.stepLineActive,
              ]}
            />
          )}
        </React.Fragment>
      ))}
    </View>
  );

  const renderStep1 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.sectionTitle}>Business Information</Text>
      <Text style={styles.sectionSubtitle}>
        Tell us about your business or yourself as a seller
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Business/Seller Name *</Text>
        <TextInput
          style={styles.input}
          value={formData.businessName}
          onChangeText={(text) =>
            setFormData({ ...formData, businessName: text })
          }
          placeholder="Enter your business or seller name"
          placeholderTextColor="#999"
        />
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Business Type *</Text>
        <View style={styles.radioGroup}>
          <TouchableOpacity
            style={[
              styles.radioOption,
              formData.businessType === 'individual' && styles.radioOptionActive,
            ]}
            onPress={() =>
              setFormData({ ...formData, businessType: 'individual' })
            }
          >
            <Ionicons
              name={
                formData.businessType === 'individual'
                  ? 'radio-button-on'
                  : 'radio-button-off'
              }
              size={20}
              color={formData.businessType === 'individual' ? '#06b6d4' : '#9ca3af'}
            />
            <Text
              style={[
                styles.radioText,
                formData.businessType === 'individual' && styles.radioTextActive,
              ]}
            >
              Individual
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.radioOption,
              formData.businessType === 'company' && styles.radioOptionActive,
            ]}
            onPress={() =>
              setFormData({ ...formData, businessType: 'company' })
            }
          >
            <Ionicons
              name={
                formData.businessType === 'company'
                  ? 'radio-button-on'
                  : 'radio-button-off'
              }
              size={20}
              color={formData.businessType === 'company' ? '#06b6d4' : '#9ca3af'}
            />
            <Text
              style={[
                styles.radioText,
                formData.businessType === 'company' && styles.radioTextActive,
              ]}
            >
              Company
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Country</Text>
        <View style={styles.countryDisplay}>
          <Text style={styles.countryFlag}>🇰🇭</Text>
          <Text style={styles.countryName}>Cambodia</Text>
          <Ionicons name="checkmark-circle" size={20} color="#06b6d4" />
        </View>
      </View>

      {formData.businessType === 'company' && (
        <>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Company Registration Number *</Text>
            <TextInput
              style={styles.input}
              value={formData.companyRegNumber}
              onChangeText={(text) => setFormData({ ...formData, companyRegNumber: text })}
              placeholder="e.g. Co. 12345 / 2023"
              placeholderTextColor="#999"
            />
          </View>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Company Address *</Text>
            <TextInput
              style={[styles.input, { minHeight: 80, textAlignVertical: 'top' }]}
              value={formData.companyAddress}
              onChangeText={(text) => setFormData({ ...formData, companyAddress: text })}
              placeholder="Full registered company address"
              placeholderTextColor="#999"
              multiline
              numberOfLines={3}
            />
          </View>
        </>
      )}

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Phone Number *</Text>
        <TextInput
          style={styles.input}
          value={formData.phone}
          onChangeText={(text) => setFormData({ ...formData, phone: text })}
          placeholder="Enter your phone number"
          placeholderTextColor="#999"
          keyboardType="phone-pad"
        />
      </View>
    </View>
  );

  const renderStep2 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.sectionTitle}>Identity Verification</Text>
      <Text style={styles.sectionSubtitle}>
        Upload your ID documents for verification
      </Text>

      <View style={styles.inputGroup}>
        <Text style={styles.label}>Document Type *</Text>
        <View style={styles.radioGroup}>
          <TouchableOpacity
            style={[
              styles.radioOption,
              formData.documentType === 'national_id' && styles.radioOptionActive,
            ]}
            onPress={() =>
              setFormData({ ...formData, documentType: 'national_id' })
            }
          >
            <Ionicons
              name={
                formData.documentType === 'national_id'
                  ? 'radio-button-on'
                  : 'radio-button-off'
              }
              size={20}
              color={formData.documentType === 'national_id' ? '#06b6d4' : '#9ca3af'}
            />
            <Text
              style={[
                styles.radioText,
                formData.documentType === 'national_id' && styles.radioTextActive,
              ]}
            >
              National ID
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.radioOption,
              formData.documentType === 'passport' && styles.radioOptionActive,
            ]}
            onPress={() =>
              setFormData({ ...formData, documentType: 'passport' })
            }
          >
            <Ionicons
              name={
                formData.documentType === 'passport'
                  ? 'radio-button-on'
                  : 'radio-button-off'
              }
              size={20}
              color={formData.documentType === 'passport' ? '#06b6d4' : '#9ca3af'}
            />
            <Text
              style={[
                styles.radioText,
                formData.documentType === 'passport' && styles.radioTextActive,
              ]}
            >
              Passport
            </Text>
          </TouchableOpacity>
        </View>
        <Text style={styles.uploadHint}>
          {formData.documentType === 'passport'
            ? 'Passport: 1 image required (photo page)'
            : 'National ID: 3 images required (front, back, selfie with ID)'}
        </Text>
      </View>

      <View style={styles.uploadSection}>
        <Text style={styles.uploadLabel}>
          {formData.documentType === 'passport' ? 'Passport Photo Page *' : 'Front of National ID *'}
        </Text>
        <TouchableOpacity
          style={styles.uploadBox}
          onPress={() => pickImage('front')}
        >
          {formData.documentFrontUri ? (
            <Image
              source={{ uri: formData.documentFrontUri }}
              style={styles.uploadedImage}
            />
          ) : (
            <>
              <Ionicons name="cloud-upload-outline" size={40} color="#9ca3af" />
              <Text style={styles.uploadText}>Tap to upload</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {formData.documentType === 'national_id' && (
        <>
          <View style={styles.uploadSection}>
            <Text style={styles.uploadLabel}>Back of National ID *</Text>
            <TouchableOpacity
              style={styles.uploadBox}
              onPress={() => pickImage('back')}
            >
              {formData.documentBackUri ? (
                <Image
                  source={{ uri: formData.documentBackUri }}
                  style={styles.uploadedImage}
                />
              ) : (
                <>
                  <Ionicons name="cloud-upload-outline" size={40} color="#9ca3af" />
                  <Text style={styles.uploadText}>Tap to upload</Text>
                </>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.uploadSection}>
            <Text style={styles.uploadLabel}>Selfie Holding ID *</Text>
            <Text style={styles.uploadHint}>
              Take a photo of yourself holding your ID document
            </Text>
            <TouchableOpacity
              style={styles.uploadBox}
              onPress={() => pickImage('selfie')}
            >
              {formData.selfieUri ? (
                <Image
                  source={{ uri: formData.selfieUri }}
                  style={styles.uploadedImage}
                />
              ) : (
                <>
                  <Ionicons name="person-circle-outline" size={40} color="#9ca3af" />
                  <Text style={styles.uploadText}>Tap to upload selfie</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </>
      )}
    </View>
  );

  const renderStep3 = () => (
    <View style={styles.stepContent}>
      <Text style={styles.sectionTitle}>Review & Submit</Text>
      <Text style={styles.sectionSubtitle}>
        Please review your information before submitting
      </Text>

      <View style={styles.reviewCard}>
        <View style={styles.reviewRow}>
          <Text style={styles.reviewLabel}>Business Name</Text>
          <Text style={styles.reviewValue}>{formData.businessName}</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={styles.reviewLabel}>Business Type</Text>
          <Text style={styles.reviewValue}>
            {formData.businessType === 'individual' ? 'Individual' : 'Company'}
          </Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={styles.reviewLabel}>Country</Text>
          <Text style={styles.reviewValue}>🇰🇭 Cambodia</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={styles.reviewLabel}>Phone</Text>
          <Text style={styles.reviewValue}>{formData.phone}</Text>
        </View>
        <View style={styles.reviewRow}>
          <Text style={styles.reviewLabel}>Document Type</Text>
          <Text style={styles.reviewValue}>
            {formData.documentType === 'national_id'
              ? 'National ID'
              : 'Passport'}
          </Text>
        </View>
        {formData.businessType === 'company' && (
          <>
            <View style={styles.reviewRow}>
              <Text style={styles.reviewLabel}>Reg. Number</Text>
              <Text style={styles.reviewValue}>{formData.companyRegNumber}</Text>
            </View>
            <View style={styles.reviewRow}>
              <Text style={styles.reviewLabel}>Company Address</Text>
              <Text style={[styles.reviewValue, { flex: 1, textAlign: 'right' }]} numberOfLines={2}>{formData.companyAddress}</Text>
            </View>
          </>
        )}
        <View style={styles.reviewRow}>
          <Text style={styles.reviewLabel}>Documents</Text>
          <Text style={styles.reviewValue}>
            {formData.documentType === 'passport'
              ? (formData.documentFrontUri ? '✓ Passport uploaded' : 'Missing document')
              : (formData.documentFrontUri && formData.documentBackUri && formData.selfieUri
                  ? '✓ All 3 images uploaded'
                  : 'Missing documents')}
          </Text>
        </View>
      </View>

      <View style={styles.termsBox}>
        <Ionicons name="information-circle-outline" size={24} color="#06b6d4" />
        <View style={styles.termsContent}>
          <Text style={styles.termsTitle}>Seller Agreement</Text>
          <Text style={styles.termsText}>
            By submitting, you agree to:{'\n'}
            • 10% platform commission on each sale{'\n'}
            • 48-hour escrow period before payout{'\n'}
            • Share-Ban's Terms of Service
          </Text>
        </View>
      </View>
    </View>
  );

  if (checkingKYC) {
    return (
      <View style={[styles.container, styles.loadingContainer]}>
        <StatusBar barStyle="light-content" />
        <ActivityIndicator size="large" color="#06b6d4" />
        <Text style={styles.loadingText}>Checking application status...</Text>
      </View>
    );
  }

  if (existingKYC?.status === 'pending') {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <StatusBar barStyle="light-content" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Application Status</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.statusContainer}>
          <View style={styles.statusIcon}>
            <Ionicons name="time-outline" size={60} color="#f59e0b" />
          </View>
          <Text style={styles.statusTitle}>Application Pending</Text>
          <Text style={styles.statusText}>
            Your seller application is being reviewed by our team. This usually
            takes 1-2 business days.
          </Text>
          <TouchableOpacity
            style={styles.statusButton}
            onPress={() => navigation.goBack()}
          >
            <Text style={styles.statusButtonText}>Go Back</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (existingKYC?.status === 'approved') {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <StatusBar barStyle="light-content" />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Ionicons name="arrow-back" size={24} color="#fff" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Application Status</Text>
          <View style={{ width: 24 }} />
        </View>
        <View style={styles.statusContainer}>
          <View style={[styles.statusIcon, { backgroundColor: 'rgba(16, 185, 129, 0.2)' }]}>
            <Ionicons name="checkmark-circle" size={60} color="#10b981" />
          </View>
          <Text style={styles.statusTitle}>You're a Seller!</Text>
          <Text style={styles.statusText}>
            Your seller application has been approved. You can now start listing
            your products.
          </Text>
          <TouchableOpacity
            style={[styles.statusButton, { backgroundColor: '#10b981' }]}
            onPress={async () => {
              await refreshProfile();
              navigation.replace('SellerDashboard');
            }}
          >
            <Text style={styles.statusButtonText}>Go to Seller Dashboard</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="light-content" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={handleBack}>
          <Ionicons name="arrow-back" size={24} color="#fff" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Become a Seller</Text>
        <View style={{ width: 24 }} />
      </View>

      {/* Step Indicator */}
      {renderStepIndicator()}

      {/* Content */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {existingKYC?.status === 'rejected' && (
          <View style={styles.rejectedBanner}>
            <Ionicons name="warning-outline" size={20} color="#dc2626" />
            <View style={styles.rejectedContent}>
              <Text style={styles.rejectedTitle}>Previous Application Rejected</Text>
              <Text style={styles.rejectedReason}>
                {existingKYC.rejection_reason || 'Please update your information and resubmit.'}
              </Text>
            </View>
          </View>
        )}

        {currentStep === 1 && renderStep1()}
        {currentStep === 2 && renderStep2()}
        {currentStep === 3 && renderStep3()}
      </ScrollView>

      {/* Bottom Actions */}
      <View style={[styles.bottomActions, { paddingBottom: insets.bottom + 16 }]}>
        {currentStep < 3 ? (
          <TouchableOpacity style={styles.nextButton} onPress={handleNext}>
            <Text style={styles.nextButtonText}>Continue</Text>
            <Ionicons name="arrow-forward" size={20} color="#fff" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.nextButton, styles.submitButton]}
            onPress={handleSubmit}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Text style={styles.nextButtonText}>Submit Application</Text>
                <Ionicons name="checkmark" size={20} color="#fff" />
              </>
            )}
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#9ca3af',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#000000',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  stepIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
    paddingHorizontal: 16,
    backgroundColor: '#141414',
  },
  stepItem: {
    alignItems: 'center',
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#374151',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  stepCircleActive: {
    backgroundColor: '#06b6d4',
  },
  stepCircleCompleted: {
    backgroundColor: '#10b981',
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  stepNumberActive: {
    color: '#fff',
  },
  stepTitle: {
    fontSize: 12,
    color: '#6b7280',
  },
  stepTitleActive: {
    color: '#06b6d4',
    fontWeight: '500',
  },
  stepLine: {
    width: 60,
    height: 2,
    backgroundColor: '#374151',
    marginHorizontal: 8,
    marginBottom: 20,
  },
  stepLineActive: {
    backgroundColor: '#10b981',
  },
  scrollView: {
    flex: 1,
    backgroundColor: '#141414',
  },
  scrollContent: {
    padding: 16,
  },
  stepContent: {
    backgroundColor: '#1f2937',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 4,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '500',
    color: '#e5e7eb',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    color: '#ffffff',
  },
  radioGroup: {
    flexDirection: 'row',
    gap: 16,
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  radioOptionActive: {
    borderColor: '#06b6d4',
    backgroundColor: 'rgba(6, 182, 212, 0.15)',
  },
  radioText: {
    marginLeft: 8,
    fontSize: 14,
    color: '#9ca3af',
  },
  radioTextActive: {
    color: '#06b6d4',
    fontWeight: '500',
  },
  countryDisplay: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 10,
  },
  countryFlag: {
    fontSize: 22,
  },
  countryName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '500',
    color: '#06b6d4',
  },
  uploadSection: {
    marginBottom: 20,
  },
  uploadLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#e5e7eb',
    marginBottom: 8,
  },
  uploadHint: {
    fontSize: 12,
    color: '#6b7280',
    marginBottom: 8,
  },
  uploadBox: {
    height: 150,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111827',
    overflow: 'hidden',
  },
  uploadText: {
    marginTop: 8,
    fontSize: 14,
    color: '#6b7280',
  },
  uploadedImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  reviewCard: {
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  reviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  reviewLabel: {
    fontSize: 14,
    color: '#9ca3af',
  },
  reviewValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#e5e7eb',
  },
  termsBox: {
    flexDirection: 'row',
    backgroundColor: 'rgba(6, 182, 212, 0.1)',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(6, 182, 212, 0.3)',
  },
  termsContent: {
    flex: 1,
    marginLeft: 12,
  },
  termsTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#06b6d4',
    marginBottom: 4,
  },
  termsText: {
    fontSize: 12,
    color: '#67e8f9',
    lineHeight: 20,
  },
  bottomActions: {
    padding: 16,
    backgroundColor: '#141414',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.1)',
  },
  nextButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#06b6d4',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 8,
  },
  submitButton: {
    backgroundColor: '#10b981',
  },
  nextButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  statusContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#141414',
  },
  statusIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  statusTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
  },
  statusText: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  statusButton: {
    backgroundColor: '#f59e0b',
    paddingVertical: 14,
    paddingHorizontal: 32,
    borderRadius: 12,
  },
  statusButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  rejectedBanner: {
    flexDirection: 'row',
    backgroundColor: 'rgba(220, 38, 38, 0.15)',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: 'rgba(220, 38, 38, 0.4)',
  },
  rejectedContent: {
    flex: 1,
    marginLeft: 12,
  },
  rejectedTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#f87171',
    marginBottom: 4,
  },
  rejectedReason: {
    fontSize: 12,
    color: '#fca5a5',
  },
});
