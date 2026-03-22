import React, { useState, useEffect, useCallback, memo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  StatusBar, 
  ScrollView, 
  TouchableOpacity, 
  ActivityIndicator,
  Alert,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import AnimatedScreen from '../components/AnimatedScreen';
import { checkout, getCart } from '../services/api';
import { useCurrency } from '../context/CurrencyContext';
import { formatPrice } from '../utils/currency';

// Platform colors
const PLATFORM_COLORS = {
  'Netflix': ['#e50914', '#b20710'],
  'Spotify': ['#1db954', '#191414'],
  'Disney+': ['#0063e5', '#032541'],
  'Xbox': ['#107c10', '#0e6b0e'],
  'PlayStation': ['#003791', '#00246a'],
  'Steam': ['#1b2838', '#171a21'],
  'ChatGPT': ['#10a37f', '#0d8a6c'],
  'Notion': ['#000000', '#1a1a1a'],
  'Apple': ['#ec4899', '#ef4444'],
  'YouTube': ['#ff0000', '#cc0000'],
  'Amazon': ['#ff9900', '#cc7a00'],
};

const CATEGORY_COLORS = {
  'gaming': ['#10b981', '#059669'],
  'vod': ['#ef4444', '#dc2626'],
  'ai': ['#8b5cf6', '#7c3aed'],
  'music': ['#ec4899', '#db2777'],
};

const CATEGORY_ICONS = {
  'gaming': 'game-controller',
  'vod': 'tv',
  'ai': 'sparkles',
  'music': 'musical-notes',
};

const getColorsForProduct = (product) => {
  if (!product) return ['#6b7280', '#4b5563'];
  return PLATFORM_COLORS[product.platform] || CATEGORY_COLORS[product.category] || ['#6b7280', '#4b5563'];
};

// Order Item Summary Component
const OrderItemSummary = memo(({ item }) => {
  const product = item.listing?.product;
  const listing = item.listing;
  const colors = getColorsForProduct(product);
  const icon = CATEGORY_ICONS[product?.category] || 'cube';
  const price = listing?.price || 0;
  const totalPrice = price * item.quantity;
  const { currency } = useCurrency();

  const formatDuration = (duration) => {
    const durationMap = {
      '1_month': '1 Month',
      '3_months': '3 Months',
      '6_months': '6 Months',
      '12_months': '12 Months',
      'lifetime': 'Lifetime'
    };
    return durationMap[duration] || duration || '1 Month';
  };

  return (
    <View style={styles.orderItem}>
      <View style={styles.itemImage}>
        {product?.image_url ? (
          <Image source={{ uri: product.image_url }} style={styles.itemImageGradient} contentFit="cover" cachePolicy="memory-disk" />
        ) : (
          <LinearGradient colors={colors} style={styles.itemImageGradient}>
            <Ionicons name={icon} size={24} color="#ffffff" />
          </LinearGradient>
        )}
      </View>
      <View style={styles.itemDetails}>
        <Text style={styles.itemName} numberOfLines={1}>
          {product?.name || 'Unknown Product'}
        </Text>
        <Text style={styles.itemMeta}>
          {product?.platform} • {formatDuration(listing?.duration)}
        </Text>
        <Text style={styles.itemQuantity}>Qty: {item.quantity}</Text>
      </View>
      <View style={styles.itemPriceContainer}>
        <Text style={styles.itemPrice}>{formatPrice(totalPrice, currency)}</Text>
      </View>
    </View>
  );
});

// Stripe test card numbers for the mock payment sheet
const TEST_CARDS = {
  '4242424242424242': { brand: 'Visa', status: 'success' },
  '4000056655665556': { brand: 'Visa (Debit)', status: 'success' },
  '5555555555554444': { brand: 'Mastercard', status: 'success' },
  '5200828282828210': { brand: 'MC (Debit)', status: 'success' },
  '378282246310005':  { brand: 'Amex', status: 'success' },
  '4000000000009995': { brand: 'Visa', status: 'insufficient_funds' },
  '4000000000000002': { brand: 'Visa', status: 'card_declined' },
};

// Payment Sheet
const MockPaymentSheet = memo(({ visible, amount, onClose, onSuccess }) => {
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [paying, setPaying] = useState(false);
  const [cardError, setCardError] = useState('');

  const formatCardNumber = (text) => {
    const digits = text.replace(/\D/g, '').slice(0, 16);
    const groups = digits.match(/.{1,4}/g);
    return groups ? groups.join(' ') : '';
  };

  const formatExpiry = (text) => {
    const digits = text.replace(/\D/g, '').slice(0, 4);
    if (digits.length > 2) return digits.slice(0, 2) + '/' + digits.slice(2);
    return digits;
  };

  const rawCard = cardNumber.replace(/\s/g, '');
  const testCard = TEST_CARDS[rawCard];
  const isFormValid = rawCard.length >= 15 && expiry.length === 5 && cvc.length >= 3;

  const handlePay = async () => {
    setCardError('');
    setPaying(true);
    await new Promise(r => setTimeout(r, 1500)); // simulate processing

    if (testCard?.status === 'insufficient_funds') {
      setCardError('Your card has insufficient funds.');
      setPaying(false);
      return;
    }
    if (testCard?.status === 'card_declined') {
      setCardError('Your card was declined.');
      setPaying(false);
      return;
    }

    setPaying(false);
    setCardNumber(''); setExpiry(''); setCvc('');
    onSuccess();
  };

  const handleClose = () => {
    setCardNumber(''); setExpiry(''); setCvc('');
    setCardError(''); setPaying(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        style={mockStyles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={mockStyles.sheet}>
          {/* Handle + Header */}
          <View style={mockStyles.header}>
            <View style={mockStyles.handle} />
            <View style={mockStyles.headerRow}>
              <Text style={mockStyles.title}>Pay ${amount?.toFixed(2)}</Text>
              <TouchableOpacity onPress={handleClose} style={mockStyles.closeBtn}>
                <Ionicons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>
            <View style={mockStyles.badge}>
              <Ionicons name="lock-closed" size={12} color="#635BFF" />
              <Text style={mockStyles.badgeText}>Secured by Stripe</Text>
            </View>
          </View>

          {/* Card Form */}
          <View style={mockStyles.form}>
            <Text style={mockStyles.label}>Card number</Text>
            <View style={[mockStyles.input, cardError && rawCard.length > 0 && mockStyles.inputErr]}>
              <Ionicons name="card" size={20} color="#9ca3af" style={{ marginRight: 10 }} />
              <TextInput
                style={mockStyles.inputText}
                placeholder="4242 4242 4242 4242"
                placeholderTextColor="#d1d5db"
                value={cardNumber}
                onChangeText={(t) => { setCardNumber(formatCardNumber(t)); setCardError(''); }}
                keyboardType="number-pad"
                maxLength={19}
              />
              {testCard && <Text style={mockStyles.brand}>{testCard.brand}</Text>}
            </View>

            <View style={mockStyles.row}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={mockStyles.label}>Expiry</Text>
                <View style={mockStyles.input}>
                  <TextInput
                    style={mockStyles.inputText}
                    placeholder="MM/YY"
                    placeholderTextColor="#d1d5db"
                    value={expiry}
                    onChangeText={(t) => setExpiry(formatExpiry(t))}
                    keyboardType="number-pad"
                    maxLength={5}
                  />
                </View>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={mockStyles.label}>CVC</Text>
                <View style={mockStyles.input}>
                  <TextInput
                    style={mockStyles.inputText}
                    placeholder="123"
                    placeholderTextColor="#d1d5db"
                    value={cvc}
                    onChangeText={(t) => setCvc(t.replace(/\D/g, '').slice(0, 4))}
                    keyboardType="number-pad"
                    maxLength={4}
                    secureTextEntry
                  />
                </View>
              </View>
            </View>

            {cardError ? (
              <View style={mockStyles.errRow}>
                <Ionicons name="alert-circle" size={16} color="#ef4444" />
                <Text style={mockStyles.errText}>{cardError}</Text>
              </View>
            ) : null}
          </View>

          {/* Security note */}
          <View style={mockStyles.hint}>
            <Ionicons name="shield-checkmark" size={16} color="#635BFF" />
            <Text style={mockStyles.hintText}>
              Your payment is encrypted and securely processed via Stripe.
            </Text>
          </View>

          {/* Pay button */}
          <TouchableOpacity
            style={[mockStyles.payBtn, !isFormValid && mockStyles.payBtnDisabled]}
            onPress={handlePay}
            disabled={!isFormValid || paying}
            activeOpacity={0.8}
          >
            {paying ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={mockStyles.payBtnText}>Pay ${amount?.toFixed(2)}</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
});

// ABA Pay Mock Payment Sheet
const MockABAPaySheet = memo(({ visible, amount, onClose, onSuccess }) => {
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName] = useState('');
  const [pin, setPin] = useState('');
  const [paying, setPaying] = useState(false);

  const formatAccountNumber = (text) => {
    return text.replace(/\D/g, '').slice(0, 12);
  };

  const isFormValid = accountNumber.length >= 6 && accountName.length >= 2 && pin.length >= 4;

  const handlePay = async () => {
    setPaying(true);
    await new Promise(r => setTimeout(r, 1800));
    setPaying(false);
    setAccountNumber(''); setAccountName(''); setPin('');
    onSuccess();
  };

  const handleClose = () => {
    setAccountNumber(''); setAccountName(''); setPin('');
    setPaying(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        style={abaStyles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={abaStyles.sheet}>
          {/* Handle + Header */}
          <View style={abaStyles.header}>
            <View style={abaStyles.handle} />
            <View style={abaStyles.headerRow}>
              <Text style={abaStyles.title}>Pay ${amount?.toFixed(2)}</Text>
              <TouchableOpacity onPress={handleClose} style={abaStyles.closeBtn}>
                <Ionicons name="close" size={22} color="#6b7280" />
              </TouchableOpacity>
            </View>
            <View style={abaStyles.badge}>
              <Image source={require('../../assets/images/aba.png')} style={{ width: 16, height: 16, borderRadius: 8 }} contentFit="cover" />
              <Text style={abaStyles.badgeText}>ABA Pay</Text>
            </View>
          </View>

          {/* ABA Form */}
          <View style={abaStyles.form}>
            <Text style={abaStyles.label}>Account Number</Text>
            <View style={abaStyles.input}>
              <Ionicons name="keypad" size={20} color="#9ca3af" style={{ marginRight: 10 }} />
              <TextInput
                style={abaStyles.inputText}
                placeholder="Enter account number"
                placeholderTextColor="#d1d5db"
                value={accountNumber}
                onChangeText={(t) => setAccountNumber(formatAccountNumber(t))}
                keyboardType="number-pad"
                maxLength={12}
              />
            </View>

            <Text style={abaStyles.label}>Account Name</Text>
            <View style={abaStyles.input}>
              <Ionicons name="person" size={20} color="#9ca3af" style={{ marginRight: 10 }} />
              <TextInput
                style={abaStyles.inputText}
                placeholder="Enter account holder name"
                placeholderTextColor="#d1d5db"
                value={accountName}
                onChangeText={setAccountName}
                autoCapitalize="words"
                maxLength={50}
              />
            </View>

            <Text style={abaStyles.label}>PIN</Text>
            <View style={abaStyles.input}>
              <Ionicons name="lock-closed" size={20} color="#9ca3af" style={{ marginRight: 10 }} />
              <TextInput
                style={abaStyles.inputText}
                placeholder="Enter PIN"
                placeholderTextColor="#d1d5db"
                value={pin}
                onChangeText={(t) => setPin(t.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                secureTextEntry
              />
            </View>
          </View>

          {/* Security note */}
          <View style={abaStyles.hint}>
            <Ionicons name="shield-checkmark" size={16} color="#005b96" />
            <Text style={abaStyles.hintText}>
              Your payment is securely processed through ABA Bank.
            </Text>
          </View>

          {/* Pay button */}
          <TouchableOpacity
            style={[abaStyles.payBtn, !isFormValid && abaStyles.payBtnDisabled]}
            onPress={handlePay}
            disabled={!isFormValid || paying}
            activeOpacity={0.8}
          >
            {paying ? (
              <ActivityIndicator size="small" color="#ffffff" />
            ) : (
              <Text style={abaStyles.payBtnText}>Pay ${amount?.toFixed(2)}</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
});

// Payment Method Card Component
const PaymentMethodCard = memo(({ method, selected, onSelect }) => {
  const methods = {
    stripe: {
      name: 'Credit/Debit Card',
      icon: 'card-outline',
      description: 'Visa, Mastercard, etc.',
      color: '#635BFF',
    },
    aba_pay: {
      name: 'ABA Pay',
      icon: 'phone-portrait-outline',
      description: 'ABA Bank mobile payment',
      color: '#005b96',
    },
  };

  const methodInfo = methods[method];

  return (
    <TouchableOpacity 
      style={[styles.paymentCard, selected && styles.paymentCardSelected]}
      onPress={() => onSelect(method)}
      activeOpacity={0.7}
    >
      <View style={[styles.paymentIcon, { backgroundColor: method === 'aba_pay' ? 'transparent' : 'transparent' }]}>
        {method === 'aba_pay' ? (
          <Image source={require('../../assets/images/aba.png')} style={{ width: 48, height: 48, borderRadius: 12 }} contentFit="cover" />
        ) : (
          <Image source={require('../../assets/images/stripe.png')} style={{ width: 48, height: 48, borderRadius: 12 }} contentFit="cover" />
        )}
      </View>
      <View style={styles.paymentInfo}>
        <Text style={styles.paymentName}>{methodInfo.name}</Text>
        <Text style={styles.paymentDescription}>{methodInfo.description}</Text>
      </View>
      <View style={[styles.radioOuter, selected && styles.radioOuterSelected]}>
        {selected && <View style={styles.radioInner} />}
      </View>
    </TouchableOpacity>
  );
});

export default function CheckoutScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute();
  const { currency } = useCurrency();
  
  const [cartItems, setCartItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('stripe');
  const [showMockSheet, setShowMockSheet] = useState(false);
  const [showABASheet, setShowABASheet] = useState(false);

  // Fetch cart data
  const fetchCart = useCallback(async () => {
    setLoading(true);
    const { data, error } = await getCart();
    if (data && data.length > 0) {
      setCartItems(data);
    } else {
      // If cart is empty, go back
      Alert.alert('Cart Empty', 'Your cart is empty.', [
        { text: 'OK', onPress: () => navigation.goBack() }
      ]);
    }
    setLoading(false);
  }, [navigation]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => {
    const price = item.listing?.price || 0;
    return sum + (price * item.quantity);
  }, 0);
  
  const platformFee = subtotal * 0.05; // 5% platform fee (shown for transparency)
  const total = subtotal; // Fee is included in listed price

  const itemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Callback after user enters credentials in mock sheet — runs the full checkout
  const handleMockPaymentSuccess = useCallback(async () => {
    setShowMockSheet(false);
    setShowABASheet(false);
    setProcessing(true);

    try {
      const result = await checkout(paymentMethod);

      if (result.error) {
        Alert.alert('Payment Failed', result.error.message || 'Could not process payment.');
        setProcessing(false);
        return;
      }

      const data = result.data;
      setProcessing(false);

      Alert.alert(
        'Order Confirmed! \ud83c\udf89',
        `Your order has been placed!\n\n${data.orderCount} item(s) purchased\nTotal: $${data.totalAmount?.toFixed(2)}\n\nYou can view your subscription keys in the Orders screen.`,
        [{ text: 'View Orders', onPress: () => navigation.reset({ index: 1, routes: [{ name: 'Main' }, { name: 'Orders' }] }) }]
      );
    } catch (error) {
      Alert.alert('Error', 'An unexpected error occurred. Please try again.');
      setProcessing(false);
    }
  }, [navigation, paymentMethod]);

  const handleMockSheetClose = useCallback(() => {
    setShowMockSheet(false);
  }, []);

  const handleABASheetClose = useCallback(() => {
    setShowABASheet(false);
  }, []);

  // "Place Order" opens the appropriate payment sheet
  const handlePlaceOrder = useCallback(() => {
    if (paymentMethod === 'aba_pay') {
      setShowABASheet(true);
    } else {
      setShowMockSheet(true);
    }
  }, [paymentMethod]);

  if (loading) {
    return (
      <AnimatedScreen>
        <View style={[styles.container, styles.loadingContainer]}>
          <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
          <ActivityIndicator size="large" color="#06b6d4" />
          <Text style={styles.loadingText}>Loading checkout...</Text>
        </View>
      </AnimatedScreen>
    );
  }

  return (
    <AnimatedScreen>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        
        {/* Header with Progress */}
        <LinearGradient 
          colors={['#06b6d4', '#141414']} 
          style={[styles.header, { paddingTop: insets.top + 16 }]}
          start={{ x: 0, y: 0 }}
          end={{ x: 0, y: 1 }}
        >
          <View style={styles.headerRow}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#ffffff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Checkout</Text>
            <View style={styles.headerSpacer} />
          </View>
          <View style={styles.progressContainer}>
            <View style={styles.progressStepContent}>
              <View style={[styles.progressCircle, styles.progressCircleCompleted]}>
                <Ionicons name="checkmark" size={14} color="#ffffff" />
              </View>
              <Text style={[styles.progressLabel, styles.progressLabelActive]}>Cart</Text>
            </View>
            <View style={styles.progressStepContent}>
              <View style={[styles.progressCircle, styles.progressCircleActive]}>
                <View style={[styles.progressDot, styles.progressDotActive]} />
              </View>
              <Text style={[styles.progressLabel, styles.progressLabelActive]}>Checkout</Text>
            </View>
            <View style={styles.progressStepContent}>
              <View style={styles.progressCircle}>
                <View style={styles.progressDot} />
              </View>
              <Text style={styles.progressLabel}>Payment</Text>
            </View>
          </View>
        </LinearGradient>

        <ScrollView 
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Order Summary Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Order Summary</Text>
            <View style={styles.card}>
              {cartItems.map((item) => (
                <OrderItemSummary key={item.id} item={item} />
              ))}
            </View>
          </View>

          {/* Payment Method Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Payment Method</Text>
            <View style={styles.paymentMethods}>
              <PaymentMethodCard 
                method="stripe" 
                selected={paymentMethod === 'stripe'}
                onSelect={setPaymentMethod}
              />
              <PaymentMethodCard 
                method="aba_pay" 
                selected={paymentMethod === 'aba_pay'}
                onSelect={setPaymentMethod}
              />
            </View>
          </View>

          {/* Order Total Section */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Order Total</Text>
            <View style={styles.card}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Subtotal ({itemCount} items)</Text>
                <Text style={styles.totalValue}>{formatPrice(subtotal, currency)}</Text>
              </View>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Platform fee</Text>
                <Text style={styles.totalValueSmall}>Included</Text>
              </View>
              <View style={styles.divider} />
              <View style={styles.totalRow}>
                <Text style={styles.grandTotalLabel}>Total</Text>
                <Text style={styles.grandTotalValue}>{formatPrice(total, currency)}</Text>
              </View>
            </View>
          </View>

          {/* Info Note */}
          <View style={styles.infoNote}>
            <Ionicons name="shield-checkmark-outline" size={20} color="#06b6d4" />
            <Text style={styles.infoText}>
              Your payment is protected by our 48-hour escrow system. 
              If there's an issue with your subscription key, you can open a dispute.
            </Text>
          </View>

          {/* Spacer for bottom button — adapts to iOS safe area */}
          <View style={{ height: 100 + insets.bottom }} />
        </ScrollView>

        {/* Mock Payment Sheet (Stripe) */}
        <MockPaymentSheet
          visible={showMockSheet}
          amount={total}
          onClose={handleMockSheetClose}
          onSuccess={handleMockPaymentSuccess}
        />

        {/* Mock Payment Sheet (ABA Pay) */}
        <MockABAPaySheet
          visible={showABASheet}
          amount={total}
          onClose={handleABASheetClose}
          onSuccess={handleMockPaymentSuccess}
        />

        {/* Place Order Button */}
        <View style={[styles.bottomContainer, { paddingBottom: insets.bottom + 16 }]}>
          <TouchableOpacity 
            style={[styles.placeOrderButton, processing && styles.placeOrderButtonDisabled]}
            onPress={handlePlaceOrder}
            disabled={processing}
            activeOpacity={0.8}
          >
            {processing ? (
              <>
                <ActivityIndicator size="small" color="#ffffff" style={{ marginRight: 8 }} />
                <Text style={styles.placeOrderText}>Processing...</Text>
              </>
            ) : (
              <>
                <Ionicons name="lock-closed" size={20} color="#ffffff" style={{ marginRight: 8 }} />
                <Text style={styles.placeOrderText}>Place Order • {formatPrice(total, currency)}</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </AnimatedScreen>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#141414',
  },
  loadingContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#9ca3af',
  },
  header: {
    paddingBottom: 20,
    paddingHorizontal: 16,
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  backButton: {
    padding: 8,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#ffffff',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 44,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    paddingHorizontal: 32,
  },
  progressStepContent: {
    alignItems: 'center',
    width: 64,
  },
  progressCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressCircleActive: {
    backgroundColor: '#06b6d4',
  },
  progressCircleCompleted: {
    backgroundColor: '#10b981',
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(255,255,255,0.5)',
  },
  progressDotActive: {
    backgroundColor: '#ffffff',
  },
  progressLabel: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: 11,
    marginTop: 4,
  },
  progressLabelActive: {
    color: '#ffffff',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 12,
  },
  card: {
    backgroundColor: '#1e1e1e',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  orderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  itemImage: {
    marginRight: 12,
  },
  itemImageGradient: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  itemDetails: {
    flex: 1,
  },
  itemName: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  itemMeta: {
    fontSize: 13,
    color: '#9ca3af',
    marginBottom: 2,
  },
  itemQuantity: {
    fontSize: 12,
    color: '#6b7280',
  },
  itemPriceContainer: {
    alignItems: 'flex-end',
  },
  itemPrice: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  paymentMethods: {
    gap: 12,
  },
  paymentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e1e1e',
    borderRadius: 16,
    padding: 16,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.1)',
    marginBottom: 12,
  },
  paymentCardSelected: {
    borderColor: '#06b6d4',
    backgroundColor: 'rgba(6,182,212,0.1)',
  },
  paymentIcon: {
    width: 48,
    height: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  paymentInfo: {
    flex: 1,
  },
  paymentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  paymentDescription: {
    fontSize: 13,
    color: '#9ca3af',
  },
  radioOuter: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4b5563',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioOuterSelected: {
    borderColor: '#06b6d4',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#06b6d4',
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  totalLabel: {
    fontSize: 15,
    color: '#9ca3af',
  },
  totalValue: {
    fontSize: 15,
    fontWeight: '600',
    color: '#d1d5db',
  },
  totalValueSmall: {
    fontSize: 14,
    color: '#6b7280',
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginVertical: 8,
  },
  grandTotalLabel: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
  grandTotalValue: {
    fontSize: 20,
    fontWeight: '700',
    color: '#06b6d4',
  },
  infoNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(6,182,212,0.1)',
    borderRadius: 12,
    padding: 16,
    gap: 12,
    borderWidth: 1,
    borderColor: 'rgba(6,182,212,0.2)',
    marginBottom: 24,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: '#22d3ee',
    lineHeight: 18,
  },
  bottomContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#141414',
    paddingHorizontal: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  placeOrderButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#06b6d4',
    borderRadius: 16,
    paddingVertical: 18,
    shadowColor: '#06b6d4',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  placeOrderButtonDisabled: {
    backgroundColor: '#4b5563',
    shadowOpacity: 0,
  },
  placeOrderText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#ffffff',
  },
});

// Styles for the mock payment sheet
const mockStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e5e7eb',
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
    flex: 1,
    textAlign: 'center',
  },
  closeBtn: {
    position: 'absolute',
    right: 0,
    padding: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0ff',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 8,
    gap: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#635BFF',
  },
  form: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    backgroundColor: '#fafafa',
  },
  inputErr: {
    borderColor: '#ef4444',
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    color: '#1f2937',
    letterSpacing: 0.5,
  },
  row: {
    flexDirection: 'row',
  },
  brand: {
    fontSize: 12,
    fontWeight: '600',
    color: '#635BFF',
    backgroundColor: '#f0f0ff',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  errRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 8,
  },
  errText: {
    fontSize: 13,
    color: '#ef4444',
    fontWeight: '500',
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#f5f3ff',
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
  },
  hintText: {
    fontSize: 12,
    color: '#635BFF',
    flex: 1,
  },
  payBtn: {
    backgroundColor: '#635BFF',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payBtnDisabled: {
    backgroundColor: '#c4b5fd',
  },
  payBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#ffffff',
  },
});

// Styles for ABA Pay sheet
const abaStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
    paddingBottom: 40,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#e5e7eb',
    marginBottom: 16,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1f2937',
    flex: 1,
    textAlign: 'center',
  },
  closeBtn: {
    position: 'absolute',
    right: 0,
    padding: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#e6f0f8',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginTop: 8,
    gap: 4,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#005b96',
  },
  form: {
    marginBottom: 12,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginBottom: 14,
    backgroundColor: '#fafafa',
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    color: '#1f2937',
    letterSpacing: 0.5,
  },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#e6f0f8',
    padding: 12,
    borderRadius: 10,
    marginBottom: 20,
  },
  hintText: {
    fontSize: 12,
    color: '#005b96',
    flex: 1,
  },
  payBtn: {
    backgroundColor: '#005b96',
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  payBtnDisabled: {
    backgroundColor: '#93c5e4',
  },
  payBtnText: {
    fontSize: 17,
    fontWeight: '700',
    color: '#ffffff',
  },
});
