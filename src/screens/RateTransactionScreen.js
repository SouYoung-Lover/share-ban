import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, RefreshControl, TextInput, StatusBar, Alert, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AnimatedScreen from '../components/AnimatedScreen';
import { getMyOrders, createReview } from '../services/api';

const DURATION_LABELS = {
  '1_month': '1 Month', '3_months': '3 Months',
  '6_months': '6 Months', '12_months': '12 Months', 'lifetime': 'Lifetime',
};

function orderToTransaction(order) {
  const product = order.listing?.product;
  const listing = order.listing;
  const seller = order.seller;
  const durationLabel = listing?.duration ? DURATION_LABELS[listing.duration] || listing.duration : null;
  return {
    id: order.id.slice(0, 8).toUpperCase(),
    order_id: order.id,
    seller_id: order.seller?.id || order.seller_id,
    seller: seller?.shop_name || seller?.full_name || (seller?.email ? seller.email.split('@')[0] : 'Unknown Seller'),
    service: product ? `${product.name}${durationLabel ? ' \u2022 ' + durationLabel : ''}` : 'Unknown Service',
    date: new Date(order.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
    amount: `$${parseFloat(order.amount).toFixed(2)}`,
  };
}

export default function RateTransactionScreen({ navigation, route }) {
  const insets = useSafeAreaInsets();
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [transaction, setTransaction] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const transactionParam = route?.params?.transaction;

  const fetchTransaction = useCallback(async () => {
    setIsLoading(true);
    try {
      // If opened from OrdersScreen a transaction is passed directly
      if (transactionParam) {
        setTransaction(transactionParam);
        setIsLoading(false);
        return;
      }
      // Fallback: load the most recent completed order
      const { data, error } = await getMyOrders('completed');
      if (!error && data && data.length > 0) {
        setTransaction(orderToTransaction(data[0]));
      }
    } catch (error) {
      console.error('Error fetching transaction:', error);
    } finally {
      setIsLoading(false);
    }
  }, [transactionParam]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await fetchTransaction();
    setRefreshing(false);
  }, [fetchTransaction]);

  useEffect(() => {
    fetchTransaction();
  }, [fetchTransaction]);

  const handleSubmitRating = async () => {
    if (rating === 0) {
      Alert.alert('Rating Required', 'Please select a star rating before submitting.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await createReview({
        order_id: transaction.order_id,
        seller_id: transaction.seller_id,
        rating,
        comment: review.trim() || null,
      });

      if (error) {
        Alert.alert('Error', error.message || 'Failed to submit rating. Please try again.');
      } else {
        Alert.alert(
          'Thank You!',
          'Your rating has been submitted successfully.',
          [{ text: 'OK', onPress: () => navigation.goBack() }]
        );
      }
    } catch (err) {
      Alert.alert('Error', 'Something went wrong. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const renderStars = () => {
    return (
      <View style={styles.starsContainer}>
        {[1, 2, 3, 4, 5].map((star) => (
          <TouchableOpacity
            key={star}
            onPress={() => setRating(star)}
            activeOpacity={0.7}
            style={styles.starButton}
          >
            <Ionicons
              name={star <= rating ? 'star' : 'star-outline'}
              size={48}
              color={star <= rating ? '#fbbf24' : '#6b7280'}
            />
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderEmptyState = () => (
    <View style={styles.emptyStateContainer}>
      <View style={styles.emptyStateIcon}>
        <Ionicons name="receipt-outline" size={80} color="#6b7280" />
      </View>
      <Text style={styles.emptyStateTitle}>No Transaction Found</Text>
      <Text style={styles.emptyStateSubtitle}>
        There's no transaction available to rate at this time.
      </Text>
      <TouchableOpacity
        style={styles.emptyStateButton}
        onPress={() => navigation.goBack()}
        activeOpacity={0.8}
      >
        <Text style={styles.emptyStateButtonText}>Go Back</Text>
      </TouchableOpacity>
    </View>
  );

  const renderLoadingState = () => (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#06b6d4" />
      <Text style={styles.loadingText}>Loading transaction...</Text>
    </View>
  );

  return (
    <AnimatedScreen>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        
        {/* Header Section with Gradient */}
        <LinearGradient
          colors={['#1a1a2e', '#16213e']}
          style={[styles.header, { paddingTop: insets.top + 16 }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        >
          <View style={styles.headerContent}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#ffffff" />
            </TouchableOpacity>

            <View style={styles.headerTextContainer}>
              <Text style={styles.heading}>Rate Transaction</Text>
              <Text style={styles.subtitle}>Share your experience</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Main Content Area */}
        <View style={styles.contentArea}>
          {isLoading ? (
            renderLoadingState()
          ) : !transaction ? (
            renderEmptyState()
          ) : (
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              bounces={false}
              overScrollMode="never"
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#06b6d4" colors={['#06b6d4']} />}
            >
              {/* Transaction Details Card */}
              <View style={styles.transactionCard}>
                <Text style={styles.cardTitle}>Transaction Details</Text>
                
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Order ID</Text>
                  <Text style={styles.detailValue}>#{transaction.id}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Seller</Text>
                  <Text style={styles.detailValue}>{transaction.seller}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Service</Text>
                  <Text style={styles.detailValue}>{transaction.service}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Date</Text>
                  <Text style={styles.detailValue}>{transaction.date}</Text>
                </View>

                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Amount</Text>
                  <Text style={styles.detailValueBold}>{transaction.amount}</Text>
                </View>
              </View>

              {/* Rating Card */}
              <View style={styles.ratingCard}>
                <Text style={styles.cardTitle}>Your Rating</Text>
                <Text style={styles.ratingSubtext}>
                  How would you rate this transaction?
                </Text>

                {renderStars()}

                {rating > 0 && (
                  <Text style={styles.ratingText}>
                    {rating === 1 && 'Poor'}
                    {rating === 2 && 'Fair'}
                    {rating === 3 && 'Good'}
                    {rating === 4 && 'Very Good'}
                    {rating === 5 && 'Excellent'}
                  </Text>
                )}
              </View>

              {/* Review Card */}
              <View style={styles.reviewCard}>
                <Text style={styles.cardTitle}>Your Review (Optional)</Text>
                <Text style={styles.reviewSubtext}>
                  Tell us more about your experience
                </Text>

                <TextInput
                  style={styles.reviewInput}
                  placeholder="Write your review here..."
                  placeholderTextColor="#6b7280"
                  value={review}
                  onChangeText={setReview}
                  multiline
                  numberOfLines={6}
                  textAlignVertical="top"
                  maxLength={500}
                />

                <Text style={styles.characterCount}>
                  {review.length}/500 characters
                </Text>
              </View>

              {/* Submit Button */}
              <View style={styles.buttonContainer}>
                <TouchableOpacity
                  style={[styles.submitButton, isSubmitting && styles.submitButtonDisabled]}
                  onPress={handleSubmitRating}
                  activeOpacity={0.8}
                  disabled={isSubmitting}
                >
                  <Text style={styles.submitButtonText}>
                    {isSubmitting ? 'Submitting...' : 'Submit Rating'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.cancelButton}
                  onPress={() => navigation.goBack()}
                  activeOpacity={0.8}
                >
                  <Text style={styles.cancelButtonText}>Cancel</Text>
                </TouchableOpacity>
              </View>

              {/* Bottom Padding */}
              <View style={styles.bottomPadding} />
            </ScrollView>
          )}
        </View>
      </View>
    </AnimatedScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 16,
  },
  header: {
    paddingBottom: 40,
    paddingHorizontal: 24,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: 8,
    marginRight: 16,
  },
  headerTextContainer: {
    flex: 1,
  },
  heading: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#cffafe',
  },
  contentArea: {
    flex: 1,
    backgroundColor: '#141414',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    marginTop: -16,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#9ca3af',
  },
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingVertical: 60,
  },
  emptyStateIcon: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#1f2937',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyStateSubtitle: {
    fontSize: 16,
    color: '#9ca3af',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
  },
  emptyStateButton: {
    backgroundColor: '#06b6d4',
    paddingHorizontal: 32,
    paddingVertical: 14,
    borderRadius: 12,
  },
  emptyStateButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  transactionCard: {
    backgroundColor: '#1f2937',
    marginHorizontal: 24,
    marginTop: 8,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.1)',
  },
  detailLabel: {
    fontSize: 14,
    color: '#9ca3af',
  },
  detailValue: {
    fontSize: 14,
    color: '#e5e7eb',
    fontWeight: '500',
  },
  detailValueBold: {
    fontSize: 16,
    color: '#06b6d4',
    fontWeight: '700',
  },
  ratingCard: {
    backgroundColor: '#1f2937',
    marginHorizontal: 24,
    marginTop: 24,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    alignItems: 'center',
  },
  ratingSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 24,
    textAlign: 'center',
  },
  starsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  starButton: {
    padding: 4,
  },
  ratingText: {
    fontSize: 16,
    color: '#e5e7eb',
    fontWeight: '600',
    marginTop: 8,
  },
  reviewCard: {
    backgroundColor: '#1f2937',
    marginHorizontal: 24,
    marginTop: 24,
    borderRadius: 24,
    padding: 24,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  reviewSubtext: {
    fontSize: 14,
    color: '#9ca3af',
    marginBottom: 16,
  },
  reviewInput: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    color: '#ffffff',
    minHeight: 120,
    backgroundColor: '#111827',
  },
  characterCount: {
    fontSize: 12,
    color: '#6b7280',
    marginTop: 8,
    textAlign: 'right',
  },
  buttonContainer: {
    marginHorizontal: 24,
    marginTop: 32,
    gap: 12,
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
  cancelButton: {
    backgroundColor: '#374151',
    height: 56,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#e5e7eb',
    fontSize: 16,
    fontWeight: '600',
  },
  bottomPadding: {
    height: 32,
  },
});
