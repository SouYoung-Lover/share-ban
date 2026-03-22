import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ScrollView, Image, StatusBar, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import GoogleLogo from '../../assets/google-logo.svg';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../config/supabase'; // adjust path if needed

export default function CreateAccScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const { signUp, signInWithGoogle } = useAuth();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Password validation checks
  const passwordChecks = {
    minLength: password.length >= 8,
    hasUpperCase: /[A-Z]/.test(password),
    hasLowerCase: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    passwordsMatch: password === confirmPassword && confirmPassword.length > 0,
  };

  const handleCreateAccount = async () => {
    // Validate inputs
    if (!fullName.trim()) {
      Alert.alert('Error', 'Please enter your full name');
      return;
    }
    if (!email.trim()) {
      Alert.alert('Error', 'Please enter your email');
      return;
    }
    if (!password.trim()) {
      Alert.alert('Error', 'Please enter a password');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Error', 'Password must be at least 8 characters');
      return;
    }
    if (!passwordChecks.hasUpperCase) {
      Alert.alert('Error', 'Password must contain at least one uppercase letter');
      return;
    }
    if (!passwordChecks.hasLowerCase) {
      Alert.alert('Error', 'Password must contain at least one lowercase letter');
      return;
    }
    if (!passwordChecks.hasNumber) {
      Alert.alert('Error', 'Password must contain at least one number');
      return;
    }
    if (!confirmPassword.trim()) {
      Alert.alert('Error', 'Please confirm your password');
      return;
    }
    if (password !== confirmPassword) {
      Alert.alert('Error', 'Passwords do not match');
      return;
    }

    setIsLoading(true);
    const { data, error } = await signUp(email.trim(), password, fullName.trim());
    setIsLoading(false);

    // Check if signup succeeded (user exists) even if there's an error
    // Sometimes trigger warnings are returned as errors but signup actually worked
    if (!data?.user && error) {
      Alert.alert('Sign Up Error', error.message);
      return;
    }

    // Check if email confirmation is required
    if (data?.user?.identities?.length === 0) {
      Alert.alert(
        'Account Exists',
        'An account with this email already exists. Please sign in instead.'
      );
      return;
    }

    // Success - user will be automatically signed in if email confirmation is disabled
    // Otherwise, show confirmation message
    if (!data?.session) {
      Alert.alert(
        'Check Your Email',
        'We have sent you a confirmation email. Please verify your email to continue.',
        [{ text: 'OK', onPress: () => navigation.navigate('SignIn') }]
      );
    }
    // If session exists, AuthContext will automatically navigate to Main
  };

  const handleGoogleSignUp = async () => {
    setIsLoading(true);
    try {
      const { error } = await signInWithGoogle();
      if (error) {
        Alert.alert('Google Sign-In Error', error.message || 'Failed to sign in with Google');
      }
      // On success AuthContext handles navigation automatically
    } catch (err) {
      Alert.alert('Error', 'Something went wrong with Google sign-in');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />
      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        bounces={false}
        overScrollMode="never"
        showsVerticalScrollIndicator={false}
      >
        {/* Header Section with Gradient */}
        <LinearGradient
          colors={['#06b6d4', '#000000']}
          style={[styles.header, { paddingTop: insets.top + 16 }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
        >
          <View style={styles.headerContent}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#ffffff" />
            </TouchableOpacity>

            <View style={styles.logoContainer}>
              <View style={styles.logoInner}>
                <Image
                  source={require('../../assets/images/logo.png')}
                  style={styles.logoImage}
                />
              </View>
            </View>
            <Text style={styles.heading}>Create Account</Text>
            <Text style={styles.subtitle}>Join us today</Text>
          </View>
        </LinearGradient>

        {/* Form Card */}
        <View style={styles.formCard}>
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Full Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your full name"
              placeholderTextColor="#6b7280"
              value={fullName}
              onChangeText={setFullName}
              autoCapitalize="words"
              autoComplete="name"
              textContentType="name"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your email"
              placeholderTextColor="#6b7280"
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
              autoComplete="email"
              textContentType="emailAddress"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Password</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Create a password"
                placeholderTextColor="#6b7280"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoComplete="password-new"
                textContentType="newPassword"
              />
              <TouchableOpacity
                onPress={() => setShowPassword(!showPassword)}
                style={styles.eyeIcon}
              >
                <Ionicons
                  name={showPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color="#9ca3af"
                />
              </TouchableOpacity>
            </View>

            {/* Password Requirements */}
            {password.length > 0 && (
              <View style={styles.passwordRequirements}>
                <Text style={styles.requirementsTitle}>Password must contain:</Text>
                
                <View style={styles.requirementRow}>
                  <Ionicons 
                    name={passwordChecks.minLength ? 'checkmark-circle' : 'ellipse-outline'} 
                    size={16} 
                    color={passwordChecks.minLength ? '#10b981' : '#9ca3af'} 
                  />
                  <Text style={[styles.requirementText, passwordChecks.minLength && styles.requirementMet]}>
                    At least 8 characters
                  </Text>
                </View>

                <View style={styles.requirementRow}>
                  <Ionicons 
                    name={passwordChecks.hasUpperCase ? 'checkmark-circle' : 'ellipse-outline'} 
                    size={16} 
                    color={passwordChecks.hasUpperCase ? '#10b981' : '#9ca3af'} 
                  />
                  <Text style={[styles.requirementText, passwordChecks.hasUpperCase && styles.requirementMet]}>
                    One uppercase letter
                  </Text>
                </View>

                <View style={styles.requirementRow}>
                  <Ionicons 
                    name={passwordChecks.hasLowerCase ? 'checkmark-circle' : 'ellipse-outline'} 
                    size={16} 
                    color={passwordChecks.hasLowerCase ? '#10b981' : '#9ca3af'} 
                  />
                  <Text style={[styles.requirementText, passwordChecks.hasLowerCase && styles.requirementMet]}>
                    One lowercase letter
                  </Text>
                </View>

                <View style={styles.requirementRow}>
                  <Ionicons 
                    name={passwordChecks.hasNumber ? 'checkmark-circle' : 'ellipse-outline'} 
                    size={16} 
                    color={passwordChecks.hasNumber ? '#10b981' : '#9ca3af'} 
                  />
                  <Text style={[styles.requirementText, passwordChecks.hasNumber && styles.requirementMet]}>
                    One number
                  </Text>
                </View>
              </View>
            )}
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.label}>Confirm Password</Text>
            <View style={styles.passwordContainer}>
              <TextInput
                style={styles.passwordInput}
                placeholder="Confirm password"
                placeholderTextColor="#6b7280"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                secureTextEntry={!showConfirmPassword}
                autoComplete="password-new"
                textContentType="newPassword"
              />
              <TouchableOpacity
                onPress={() => setShowConfirmPassword(!showConfirmPassword)}
                style={styles.eyeIcon}
              >
                <Ionicons
                  name={showConfirmPassword ? 'eye-off' : 'eye'}
                  size={20}
                  color="#9ca3af"
                />
              </TouchableOpacity>
            </View>
            {confirmPassword.length > 0 && (
              <View style={styles.matchIndicator}>
                <Ionicons 
                  name={passwordChecks.passwordsMatch ? 'checkmark-circle' : 'close-circle'} 
                  size={16} 
                  color={passwordChecks.passwordsMatch ? '#10b981' : '#ef4444'} 
                />
                <Text style={[
                  styles.matchText, 
                  passwordChecks.passwordsMatch ? styles.matchSuccess : styles.matchError
                ]}>
                  {passwordChecks.passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
                </Text>
              </View>
            )}
          </View>

          <Text style={styles.termsText}>
            By creating an account, you agree to our Terms of Service and Privacy Policy
          </Text>

          <TouchableOpacity
            style={[styles.submitButton, isLoading && styles.submitButtonDisabled]}
            onPress={handleCreateAccount}
            activeOpacity={0.8}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <Text style={styles.submitButtonText}>Create Account</Text>
            )}
          </TouchableOpacity>

          {/* Divider */}
          <View style={styles.divider}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>OR</Text>
            <View style={styles.dividerLine} />
          </View>

          {/* Google Sign Up Button */}
          <TouchableOpacity 
            style={[styles.googleButton, isLoading && { opacity: 0.7 }]} 
            activeOpacity={0.8}
            onPress={handleGoogleSignUp}
            disabled={isLoading}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color="#000000" />
            ) : (
              <GoogleLogo width={24} height={24} />
            )}
            <Text style={styles.googleButtonText}>
              {isLoading ? 'Opening Google...' : 'Continue with Google'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Footer */}
        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => navigation.navigate('SignIn')}>
            <Text style={styles.footerLink}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollContent: {
    flexGrow: 1,
  },
  header: {
    paddingBottom: 60,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 40,
    borderBottomRightRadius: 40,
  },
  headerContent: {
    alignItems: 'center',
  },
  backButton: {
    position: 'absolute',
    top: 0,
    left: 0,
    zIndex: 1,
    padding: 8,
  },
  logoContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    padding: 3,
    marginBottom: 16,
    // Glow effect
    shadowColor: '#06b6d4',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 16,
    elevation: 14,
    // Gradient border emulated via background
    backgroundColor: '#06b6d4',
  },
  logoInner: {
    flex: 1,
    borderRadius: 37,
    backgroundColor: '#ffffff',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  logoImage: {
    width: 52,
    height: 52,
    resizeMode: 'contain',
  },
  heading: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#cffafe',
  },
  formCard: {
    backgroundColor: '#1f2937',
    marginHorizontal: 24,
    marginTop: -20,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#e5e7eb',
    marginBottom: 8,
  },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    paddingHorizontal: 16,
    fontSize: 16,
    backgroundColor: '#111827',
    color: '#ffffff',
  },
  passwordRequirements: {
    backgroundColor: '#111827',
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  requirementsTitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#9ca3af',
    marginBottom: 8,
  },
  requirementRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    gap: 8,
  },
  requirementText: {
    fontSize: 12,
    color: '#6b7280',
  },
  requirementMet: {
    color: '#10b981',
    fontWeight: '500',
  },
  matchIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  matchText: {
    fontSize: 12,
    fontWeight: '500',
  },
  matchSuccess: {
    color: '#10b981',
  },
  matchError: {
    color: '#ef4444',
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    borderRadius: 12,
    height: 48,
    backgroundColor: '#111827',
  },
  passwordInput: {
    flex: 1,
    paddingHorizontal: 16,
    fontSize: 16,
    color: '#ffffff',
  },
  eyeIcon: {
    padding: 12,
  },
  termsText: {
    color: '#9ca3af',
    fontSize: 12,
    lineHeight: 18,
    marginBottom: 24,
  },
  submitButton: {
    backgroundColor: '#06b6d4',
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submitButtonDisabled: {
    opacity: 0.7,
  },
  submitButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 24,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
  },
  dividerText: {
    paddingHorizontal: 16,
    color: '#6b7280',
    fontSize: 14,
    fontWeight: '500',
  },
  googleButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#111827',
    height: 56,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
    gap: 12,
  },
  googleButtonText: {
    fontSize: 16,
    color: '#e5e7eb',
    fontWeight: '500',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 32,
    marginBottom: 24,
  },
  footerText: {
    color: '#9ca3af',
    fontSize: 14,
  },
  footerLink: {
    color: '#06b6d4',
    fontSize: 14,
    fontWeight: '600',
  },
});
