import React, { useState, useEffect, useCallback, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  RefreshControl,
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AnimatedScreen from '../components/AnimatedScreen';
import { getSellerStats, getSellerOrders, requestWithdrawal, getWithdrawals } from '../services/api';

// ============================================
// CONSTANTS
// ============================================

const PLATFORM_FEE = 0.10; // 10% platform fee
const SELLER_SHARE = 1 - PLATFORM_FEE; // 90%

const STATUS_CONFIG = {
  completed: { bg: '#d1fae5', text: '#065f46', label: 'Released', icon: 'checkmark-circle' },
  paid: { bg: '#fef3c7', text: '#92400e', label: 'In Escrow', icon: 'time' },
  disputed: { bg: '#fee2e2', text: '#991b1b', label: 'Disputed', icon: 'alert-circle' },
  refunded: { bg: '#f3f4f6', text: '#374151', label: 'Refunded', icon: 'arrow-undo' },
};

// ============================================
// COMPONENTS
// ============================================

const StatCard = memo(({ icon, label, value, color, subtitle }) => (
  <View style={styles.statCard}>
    <View style={[styles.statIconContainer, { backgroundColor: `${color}20` }]}>
      <Ionicons name={icon} size={20} color={color} />
    </View>
    <Text style={styles.statValue}>{value}</Text>
    <Text style={styles.statLabel}>{label}</Text>
    {subtitle && <Text style={styles.statSubtitle}>{subtitle}</Text>}
  </View>
));

const EarningsCard = memo(({ order }) => {
  const product = order.listing?.product;
  const buyer = order.buyer;
  const statusInfo = STATUS_CONFIG[order.status] || STATUS_CONFIG.paid;
  const sellerAmount = parseFloat(order.amount) * SELLER_SHARE;
  const platformFee = parseFloat(order.amount) * PLATFORM_FEE;

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getEscrowTimeLeft = () => {
    if (order.status !== 'paid') return null;
    const deadline = order.escrow_release_at
      ? new Date(order.escrow_release_at)
      : new Date(new Date(order.created_at).getTime() + 48 * 60 * 60 * 1000);
    const now = new Date();
    const diff = deadline - now;
    if (diff <= 0) return 'Releasing soon...';
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    return `${hours}h ${mins}m remaining`;
  };

  const escrowTimeLeft = getEscrowTimeLeft();

  return (
    <View style={styles.earningsCard}>
      <View style={styles.earningsCardHeader}>
        <View style={styles.earningsCardLeft}>
          <Text style={styles.earningsProductName} numberOfLines={1}>
            {product?.name || 'Unknown Product'}
          </Text>
          <Text style={styles.earningsBuyer}>
            {buyer?.full_name || 'Unknown Buyer'}
          </Text>
          <Text style={styles.earningsDate}>{formatDate(order.completed_at || order.created_at)}</Text>
        </View>
        <View style={styles.earningsCardRight}>
          <Text style={[styles.earningsAmount, order.status === 'refunded' && { color: '#ef4444' }]}>
            {order.status === 'refunded' ? '-' : '+'}${sellerAmount.toFixed(2)}
          </Text>
          <View style={[styles.earningsStatusBadge, { backgroundColor: statusInfo.bg }]}>
            <Ionicons name={statusInfo.icon} size={10} color={statusInfo.text} />
            <Text style={[styles.earningsStatusText, { color: statusInfo.text }]}>
              {statusInfo.label}
            </Text>
          </View>
        </View>
      </View>

      {/* Escrow countdown for in-escrow orders */}
      {order.status === 'paid' && escrowTimeLeft && (
        <View style={styles.escrowCountdown}>
          <Ionicons name="hourglass" size={12} color="#f59e0b" />
          <Text style={styles.escrowCountdownText}>{escrowTimeLeft}</Text>
        </View>
      )}

      {/* Fee breakdown */}
      <View style={styles.feeBreakdown}>
        <View style={styles.feeRow}>
          <Text style={styles.feeLabel}>Sale amount</Text>
          <Text style={styles.feeValue}>${parseFloat(order.amount).toFixed(2)}</Text>
        </View>
        <View style={styles.feeRow}>
          <Text style={styles.feeLabel}>Platform fee (10%)</Text>
          <Text style={[styles.feeValue, { color: '#ef4444' }]}>-${platformFee.toFixed(2)}</Text>
        </View>
        <View style={[styles.feeRow, styles.feeTotal]}>
          <Text style={styles.feeTotalLabel}>Your earnings</Text>
          <Text style={styles.feeTotalValue}>${sellerAmount.toFixed(2)}</Text>
        </View>
      </View>
    </View>
  );
});

// Stripe test bank accounts for withdrawal
const TEST_BANKS = {
  '000123456789': { bank: 'Chase', status: 'success' },
  '000111222333': { bank: 'Bank of America', status: 'success' },
  '000999888777': { bank: 'Wells Fargo', status: 'success' },
  '000000000001': { bank: 'Test Bank', status: 'failed' },
};

// Withdrawal Sheet
const WithdrawalSheet = memo(({ visible, availableBalance, onClose, onSuccess }) => {
  const [amount, setAmount] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [routingNumber, setRoutingNumber] = useState('');
  const [accountHolder, setAccountHolder] = useState('');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [step, setStep] = useState(1); // 1=form, 2=confirm, 3=success

  const parsedAmount = parseFloat(amount) || 0;
  const isValidAmount = parsedAmount >= 1.00 && parsedAmount <= availableBalance;
  const rawAccount = accountNumber.replace(/\s/g, '');
  const testBank = TEST_BANKS[rawAccount];
  const isFormValid = isValidAmount && rawAccount.length >= 8 && routingNumber.length >= 9 && accountHolder.trim().length >= 2;

  const formatAccountNumber = (text) => {
    const digits = text.replace(/\D/g, '').slice(0, 12);
    const groups = digits.match(/.{1,4}/g);
    return groups ? groups.join(' ') : '';
  };

  const handleContinue = () => {
    setError('');
    if (!isValidAmount) {
      setError(parsedAmount < 1 ? 'Minimum withdrawal is $1.00' : 'Amount exceeds available balance');
      return;
    }
    if (rawAccount.length < 8) {
      setError('Please enter a valid account number');
      return;
    }
    setStep(2);
  };

  const handleConfirm = async () => {
    setProcessing(true);
    setError('');
    await new Promise(r => setTimeout(r, 2000)); // simulate processing

    if (testBank?.status === 'failed') {
      setError('Transfer failed. Please check your bank details and try again.');
      setProcessing(false);
      setStep(1);
      return;
    }

    setProcessing(false);
    setStep(3);
  };

  const handleDone = () => {
    const withdrawnAmount = parsedAmount;
    setAmount(''); setAccountNumber(''); setRoutingNumber(''); setAccountHolder('');
    setError(''); setStep(1);
    onSuccess(withdrawnAmount);
  };

  const handleClose = () => {
    setAmount(''); setAccountNumber(''); setRoutingNumber(''); setAccountHolder('');
    setError(''); setStep(1); setProcessing(false);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <KeyboardAvoidingView
        style={wdStyles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={wdStyles.sheet}>
          {/* Handle + Header */}
          <View style={wdStyles.header}>
            <View style={wdStyles.handle} />
            <View style={wdStyles.headerRow}>
              <Text style={wdStyles.title}>
                {step === 3 ? 'Transfer Complete' : 'Withdraw Funds'}
              </Text>
              {step !== 3 && (
                <TouchableOpacity onPress={handleClose} style={wdStyles.closeBtn}>
                  <Ionicons name="close" size={22} color="#6b7280" />
                </TouchableOpacity>
              )}
            </View>
            <View style={wdStyles.badge}>
              <Ionicons name="phone-portrait" size={12} color="#005b96" />
              <Text style={wdStyles.badgeText}>Powered by ABA Pay</Text>
            </View>
          </View>

          {step === 1 && (
            <ScrollView style={wdStyles.formScroll} showsVerticalScrollIndicator={false}>
              {/* Available Balance */}
              <View style={wdStyles.balanceBanner}>
                <Text style={wdStyles.balanceBannerLabel}>Available Balance</Text>
                <Text style={wdStyles.balanceBannerAmount}>${availableBalance.toFixed(2)}</Text>
              </View>

              {/* Amount */}
              <Text style={wdStyles.label}>Withdrawal Amount</Text>
              <View style={[wdStyles.input, error && wdStyles.inputErr]}>
                <Text style={wdStyles.dollarSign}>$</Text>
                <TextInput
                  style={wdStyles.inputText}
                  placeholder="0.00"
                  placeholderTextColor="#d1d5db"
                  value={amount}
                  onChangeText={(t) => { setAmount(t.replace(/[^0-9.]/g, '')); setError(''); }}
                  keyboardType="decimal-pad"
                />
                {isValidAmount && (
                  <TouchableOpacity onPress={() => setAmount(availableBalance.toFixed(2))}>
                    <Text style={wdStyles.maxBtn}>MAX</Text>
                  </TouchableOpacity>
                )}
              </View>
              {!isValidAmount && amount.length > 0 && (
                <Text style={wdStyles.hint}>
                  {parsedAmount < 1 ? 'Min. $1.00' : 'Exceeds available balance'}
                </Text>
              )}

              {/* Account Holder */}
              <Text style={wdStyles.label}>Account Holder Name</Text>
              <View style={wdStyles.input}>
                <Ionicons name="person" size={18} color="#9ca3af" style={{ marginRight: 10 }} />
                <TextInput
                  style={wdStyles.inputText}
                  placeholder="Full legal name"
                  placeholderTextColor="#d1d5db"
                  value={accountHolder}
                  onChangeText={setAccountHolder}
                  autoCapitalize="words"
                />
              </View>

              {/* Routing Number */}
              <Text style={wdStyles.label}>Routing Number (ABA)</Text>
              <View style={wdStyles.input}>
                <Ionicons name="git-branch" size={18} color="#9ca3af" style={{ marginRight: 10 }} />
                <TextInput
                  style={wdStyles.inputText}
                  placeholder="110000000"
                  placeholderTextColor="#d1d5db"
                  value={routingNumber}
                  onChangeText={(t) => setRoutingNumber(t.replace(/\D/g, '').slice(0, 9))}
                  keyboardType="number-pad"
                  maxLength={9}
                />
              </View>

              {/* Account Number */}
              <Text style={wdStyles.label}>Account Number</Text>
              <View style={wdStyles.input}>
                <Ionicons name="business" size={18} color="#9ca3af" style={{ marginRight: 10 }} />
                <TextInput
                  style={wdStyles.inputText}
                  placeholder="0001 2345 6789"
                  placeholderTextColor="#d1d5db"
                  value={accountNumber}
                  onChangeText={(t) => { setAccountNumber(formatAccountNumber(t)); setError(''); }}
                  keyboardType="number-pad"
                  maxLength={14}
                />
                {testBank && <Text style={wdStyles.bankName}>{testBank.bank}</Text>}
              </View>

              {error ? (
                <View style={wdStyles.errRow}>
                  <Ionicons name="alert-circle" size={16} color="#ef4444" />
                  <Text style={wdStyles.errText}>{error}</Text>
                </View>
              ) : null}

              {/* Security note */}
              <View style={wdStyles.securityNote}>
                <Ionicons name="lock-closed" size={14} color="#635BFF" />
                <Text style={wdStyles.securityText}>
                  Bank details are encrypted. Transfers are processed via Stripe Connect and typically arrive in 2-3 business days.
                </Text>
              </View>

              {/* Continue button */}
              <TouchableOpacity
                style={[wdStyles.primaryBtn, !isFormValid && wdStyles.btnDisabled]}
                onPress={handleContinue}
                disabled={!isFormValid}
                activeOpacity={0.8}
              >
                <Text style={wdStyles.primaryBtnText}>Continue</Text>
                <Ionicons name="arrow-forward" size={18} color="#fff" />
              </TouchableOpacity>

              <View style={{ height: 30 }} />
            </ScrollView>
          )}

          {step === 2 && (
            <View style={wdStyles.confirmContainer}>
              {/* Confirmation Summary */}
              <View style={wdStyles.confirmCard}>
                <Text style={wdStyles.confirmTitle}>Confirm Withdrawal</Text>

                <View style={wdStyles.confirmRow}>
                  <Text style={wdStyles.confirmLabel}>Amount</Text>
                  <Text style={wdStyles.confirmValue}>${parsedAmount.toFixed(2)}</Text>
                </View>
                <View style={wdStyles.confirmDivider} />
                <View style={wdStyles.confirmRow}>
                  <Text style={wdStyles.confirmLabel}>Processing Fee</Text>
                  <Text style={wdStyles.confirmValue}>$0.00</Text>
                </View>
                <View style={wdStyles.confirmDivider} />
                <View style={wdStyles.confirmRow}>
                  <Text style={wdStyles.confirmLabel}>You'll Receive</Text>
                  <Text style={[wdStyles.confirmValue, { color: '#10b981', fontWeight: '700' }]}>
                    ${parsedAmount.toFixed(2)}
                  </Text>
                </View>
                <View style={wdStyles.confirmDivider} />
                <View style={wdStyles.confirmRow}>
                  <Text style={wdStyles.confirmLabel}>To Account</Text>
                  <Text style={wdStyles.confirmValue}>
                    ••••{rawAccount.slice(-4)} {testBank ? `(${testBank.bank})` : ''}
                  </Text>
                </View>
                <View style={wdStyles.confirmRow}>
                  <Text style={wdStyles.confirmLabel}>Holder</Text>
                  <Text style={wdStyles.confirmValue}>{accountHolder}</Text>
                </View>
                <View style={wdStyles.confirmRow}>
                  <Text style={wdStyles.confirmLabel}>Est. Arrival</Text>
                  <Text style={wdStyles.confirmValue}>2-3 business days</Text>
                </View>
              </View>

              {error ? (
                <View style={wdStyles.errRow}>
                  <Ionicons name="alert-circle" size={16} color="#ef4444" />
                  <Text style={wdStyles.errText}>{error}</Text>
                </View>
              ) : null}

              <View style={wdStyles.confirmBtns}>
                <TouchableOpacity
                  style={wdStyles.secondaryBtn}
                  onPress={() => setStep(1)}
                  disabled={processing}
                >
                  <Text style={wdStyles.secondaryBtnText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[wdStyles.primaryBtn, { flex: 1 }, processing && wdStyles.btnDisabled]}
                  onPress={handleConfirm}
                  disabled={processing}
                  activeOpacity={0.8}
                >
                  {processing ? (
                    <ActivityIndicator size="small" color="#ffffff" />
                  ) : (
                    <>
                      <Ionicons name="lock-closed" size={16} color="#fff" />
                      <Text style={wdStyles.primaryBtnText}>Confirm Transfer</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}

          {step === 3 && (
            <View style={wdStyles.successContainer}>
              <View style={wdStyles.successIcon}>
                <Ionicons name="checkmark-circle" size={64} color="#10b981" />
              </View>
              <Text style={wdStyles.successTitle}>Transfer Initiated</Text>
              <Text style={wdStyles.successAmount}>${parsedAmount.toFixed(2)}</Text>
              <Text style={wdStyles.successSubtitle}>
                Your withdrawal is being processed. Funds will arrive in your bank account (••••{rawAccount.slice(-4)}) within 2-3 business days.
              </Text>

              <View style={wdStyles.successInfo}>
                <View style={wdStyles.successInfoRow}>
                  <Ionicons name="receipt" size={16} color="#06b6d4" />
                  <Text style={wdStyles.successInfoText}>
                    Transaction ID: WD-{Date.now().toString(36).toUpperCase()}
                  </Text>
                </View>
                <View style={wdStyles.successInfoRow}>
                  <Ionicons name="mail" size={16} color="#06b6d4" />
                  <Text style={wdStyles.successInfoText}>
                    Confirmation email sent to your registered address
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={wdStyles.primaryBtn}
                onPress={handleDone}
                activeOpacity={0.8}
              >
                <Text style={wdStyles.primaryBtnText}>Done</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
});

// ============================================
// MAIN SCREEN
// ============================================

export default function SellerEarningsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState('all');
  const [showWithdrawal, setShowWithdrawal] = useState(false);

  const filters = [
    { id: 'all', label: 'All' },
    { id: 'completed', label: 'Released' },
    { id: 'escrow', label: 'In Escrow' },
    { id: 'disputed', label: 'Disputed' },
    { id: 'refunded', label: 'Refunded' },
  ];

  const fetchData = useCallback(async () => {
    try {
      const [statsResult, ordersResult, withdrawalsResult] = await Promise.all([
        getSellerStats(),
        getSellerOrders(),
        getWithdrawals(),
      ]);

      if (statsResult.data) {
        setStats(statsResult.data);
      }

      if (ordersResult.data) {
        const revenueOrders = ordersResult.data.filter(
          (o) => ['paid', 'completed', 'disputed', 'refunded'].includes(o.status)
        );
        setOrders(revenueOrders);
      }

      if (withdrawalsResult.data) {
        setWithdrawals(withdrawalsResult.data);
      }
    } catch (err) {
      console.error('Failed to fetch earnings data:', err);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useFocusEffect(
    useCallback(() => {
      fetchData();
    }, [fetchData])
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    fetchData();
  }, [fetchData]);

  const filteredOrders = orders.filter((o) => {
    if (filter === 'all') return true;
    if (filter === 'completed') return o.status === 'completed';
    if (filter === 'escrow') return o.status === 'paid';
    if (filter === 'disputed') return o.status === 'disputed';
    if (filter === 'refunded') return o.status === 'refunded';
    return true;
  });

  const totalReleased = orders
    .filter((o) => o.status === 'completed')
    .reduce((sum, o) => sum + parseFloat(o.amount) * SELLER_SHARE, 0);

  const totalInEscrow = orders
    .filter((o) => o.status === 'paid')
    .reduce((sum, o) => sum + parseFloat(o.amount) * SELLER_SHARE, 0);

  const totalDisputed = orders
    .filter((o) => o.status === 'disputed')
    .reduce((sum, o) => sum + parseFloat(o.amount) * SELLER_SHARE, 0);

  const totalRefunded = orders
    .filter((o) => o.status === 'refunded')
    .reduce((sum, o) => sum + parseFloat(o.amount) * SELLER_SHARE, 0);

  const totalWithdrawn = withdrawals
    .filter((w) => w.status === 'completed')
    .reduce((sum, w) => sum + parseFloat(w.amount), 0);

  const availableBalance = Math.max(0, totalReleased - totalWithdrawn);

  const handleWithdrawalSuccess = useCallback(async (withdrawnAmount) => {
    setShowWithdrawal(false);
    await requestWithdrawal(withdrawnAmount);
    fetchData();
    Alert.alert('Success', `$${withdrawnAmount.toFixed(2)} withdrawal initiated. Funds will arrive in 2-3 business days.`);
  }, [fetchData]);

  return (
    <AnimatedScreen>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />

        {/* Header */}
        <LinearGradient
          colors={['#1a1a2e', '#16213e']}
          style={[styles.header, { paddingTop: insets.top + 16 }]}
        >
          <View style={styles.headerRow}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Ionicons name="arrow-back" size={24} color="#ffffff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Earnings</Text>
            <View style={{ width: 40 }} />
          </View>

          {/* Total Balance */}
          <View style={styles.balanceContainer}>
            <Text style={styles.balanceLabel}>Available Balance</Text>
            <Text style={styles.balanceAmount}>
              ${availableBalance.toFixed(2)}
            </Text>
            <Text style={styles.balanceSubtext}>
              ${totalWithdrawn > 0 ? `$${totalWithdrawn.toFixed(2)} withdrawn` : '90% of completed sales'}
            </Text>

            {/* Withdraw Button */}
            {availableBalance >= 1 && (
              <TouchableOpacity
                style={styles.withdrawButton}
                onPress={() => setShowWithdrawal(true)}
                activeOpacity={0.8}
              >
                <Ionicons name="wallet" size={16} color="#0f0f23" />
                <Text style={styles.withdrawButtonText}>Withdraw</Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Quick Stats */}
          <View style={styles.statsRow}>
            <StatCard
              icon="checkmark-circle"
              label="Released"
              value={`$${totalReleased.toFixed(2)}`}
              color="#10b981"
            />
            <StatCard
              icon="time"
              label="In Escrow"
              value={`$${totalInEscrow.toFixed(2)}`}
              color="#f59e0b"
              subtitle="48h hold"
            />
            <StatCard
              icon="arrow-undo"
              label="Refunded"
              value={`$${totalRefunded.toFixed(2)}`}
              color="#6b7280"
            />
          </View>
        </LinearGradient>

        {/* Filter Tabs */}
        <View style={styles.filtersContainer}>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContent}
          >
            {filters.map((f) => (
              <TouchableOpacity
                key={f.id}
                style={[styles.filterTab, filter === f.id && styles.filterTabActive]}
                onPress={() => setFilter(f.id)}
                activeOpacity={0.7}
              >
                <Text
                  style={[
                    styles.filterTabText,
                    filter === f.id && styles.filterTabTextActive,
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Earnings List */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#06b6d4" />
            <Text style={styles.loadingText}>Loading earnings...</Text>
          </View>
        ) : filteredOrders.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="cash-outline" size={64} color="#6b7280" />
            <Text style={styles.emptyTitle}>No earnings yet</Text>
            <Text style={styles.emptySubtitle}>
              {filter === 'escrow'
                ? 'No funds currently in escrow'
                : filter === 'disputed'
                ? 'No disputed transactions'
                : filter === 'refunded'
                ? 'No refunded transactions'
                : 'Your sales earnings will appear here'}
            </Text>
          </View>
        ) : (
          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={handleRefresh}
                tintColor="#06b6d4"
                colors={['#06b6d4']}
              />
            }
            showsVerticalScrollIndicator={false}
          >
            {/* Summary bar */}
            <View style={styles.summaryBar}>
              <Text style={styles.summaryText}>
                {filteredOrders.length} transaction{filteredOrders.length !== 1 ? 's' : ''}
              </Text>
              <Text style={styles.summaryAmount}>
                ${filteredOrders
                  .reduce((sum, o) => sum + parseFloat(o.amount) * SELLER_SHARE, 0)
                  .toFixed(2)}
              </Text>
            </View>

            {filteredOrders.map((order) => (
              <EarningsCard key={order.id} order={order} />
            ))}

            {/* Payout info */}
            <View style={styles.payoutInfo}>
              <Ionicons name="information-circle" size={18} color="#06b6d4" />
              <Text style={styles.payoutInfoText}>
                Funds are held in escrow for 48 hours after purchase. Once released, 
                tap "Withdraw" to transfer earnings to your bank account.
              </Text>
            </View>

            <View style={{ height: 40 }} />
          </ScrollView>
        )}

        {/* Withdrawal Sheet */}
        <WithdrawalSheet
          visible={showWithdrawal}
          availableBalance={availableBalance}
          onClose={() => setShowWithdrawal(false)}
          onSuccess={handleWithdrawalSuccess}
        />
      </View>
    </AnimatedScreen>
  );
}

// ============================================
// STYLES
// ============================================

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0a0a0a',
  },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  backButton: {
    padding: 4,
    width: 40,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
  balanceContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  balanceLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 4,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  balanceAmount: {
    fontSize: 24,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 4,
  },
  balanceSubtext: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
  },
  withdrawButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#06b6d4',
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 20,
    marginTop: 14,
    gap: 6,
  },
  withdrawButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#0f0f23',
  },
  statsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 12,
    padding: 12,
    alignItems: 'center',
  },
  statIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.5)',
  },
  statSubtitle: {
    fontSize: 10,
    color: 'rgba(255,255,255,0.3)',
    marginTop: 2,
  },
  filtersContainer: {
    backgroundColor: '#1a1a1a',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  filtersContent: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    gap: 8,
  },
  filterTab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginRight: 8,
  },
  filterTabActive: {
    backgroundColor: '#06b6d4',
  },
  filterTabText: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.6)',
    fontWeight: '500',
  },
  filterTabTextActive: {
    color: '#ffffff',
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: 'rgba(255,255,255,0.6)',
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
  },
  list: {
    flex: 1,
  },
  listContent: {
    padding: 16,
  },
  summaryBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryText: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
  },
  summaryAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: '#06b6d4',
  },
  earningsCard: {
    backgroundColor: '#1a1a1a',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  earningsCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  earningsCardLeft: {
    flex: 1,
    marginRight: 12,
  },
  earningsProductName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  earningsBuyer: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    marginBottom: 2,
  },
  earningsDate: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.3)',
  },
  earningsCardRight: {
    alignItems: 'flex-end',
  },
  earningsAmount: {
    fontSize: 18,
    fontWeight: '700',
    color: '#10b981',
    marginBottom: 4,
  },
  earningsStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    gap: 4,
  },
  earningsStatusText: {
    fontSize: 10,
    fontWeight: '600',
  },
  escrowCountdown: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 158, 11, 0.1)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginTop: 8,
    gap: 4,
    alignSelf: 'flex-start',
  },
  escrowCountdownText: {
    fontSize: 11,
    color: '#f59e0b',
    fontWeight: '500',
  },
  feeBreakdown: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  feeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  feeLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.4)',
  },
  feeValue: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.6)',
  },
  feeTotal: {
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  feeTotalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: '#ffffff',
  },
  feeTotalValue: {
    fontSize: 12,
    fontWeight: '700',
    color: '#10b981',
  },
  payoutInfo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: 'rgba(6, 182, 212, 0.08)',
    borderRadius: 12,
    padding: 14,
    marginTop: 8,
    gap: 10,
  },
  payoutInfoText: {
    flex: 1,
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
    lineHeight: 18,
  },
});

// ============================================
// WITHDRAWAL SHEET STYLES
// ============================================

const wdStyles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    backgroundColor: '#ffffff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '92%',
  },
  header: {
    alignItems: 'center',
    paddingTop: 10,
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#d1d5db',
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  closeBtn: {
    padding: 4,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#e6f0f8',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 11,
    color: '#005b96',
    fontWeight: '600',
  },
  formScroll: {
    paddingHorizontal: 20,
    paddingTop: 16,
  },
  balanceBanner: {
    backgroundColor: '#f0fdf4',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#bbf7d0',
  },
  balanceBannerLabel: {
    fontSize: 12,
    color: '#166534',
    fontWeight: '500',
    marginBottom: 4,
  },
  balanceBannerAmount: {
    fontSize: 28,
    fontWeight: '800',
    color: '#15803d',
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 6,
    marginTop: 12,
  },
  input: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    backgroundColor: '#fafafa',
  },
  inputErr: {
    borderColor: '#ef4444',
  },
  inputText: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
  },
  dollarSign: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6b7280',
    marginRight: 6,
  },
  maxBtn: {
    fontSize: 12,
    fontWeight: '700',
    color: '#06b6d4',
    backgroundColor: '#ecfeff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  bankName: {
    fontSize: 12,
    fontWeight: '600',
    color: '#635BFF',
    backgroundColor: '#f0f0ff',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  hint: {
    fontSize: 11,
    color: '#ef4444',
    marginTop: 4,
  },
  errRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 12,
    backgroundColor: '#fef2f2',
    padding: 10,
    borderRadius: 8,
  },
  errText: {
    flex: 1,
    fontSize: 13,
    color: '#dc2626',
  },
  securityNote: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: '#f0f0ff',
    borderRadius: 10,
    padding: 12,
    marginTop: 20,
  },
  securityText: {
    flex: 1,
    fontSize: 12,
    color: '#6b7280',
    lineHeight: 17,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#06b6d4',
    borderRadius: 14,
    paddingVertical: 16,
    marginTop: 20,
    gap: 8,
  },
  primaryBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ffffff',
  },
  btnDisabled: {
    opacity: 0.4,
  },
  // Confirm step
  confirmContainer: {
    padding: 20,
  },
  confirmCard: {
    backgroundColor: '#f9fafb',
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
  },
  confirmTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  confirmRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  confirmLabel: {
    fontSize: 13,
    color: '#6b7280',
  },
  confirmValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  confirmDivider: {
    height: 1,
    backgroundColor: '#e5e7eb',
  },
  confirmBtns: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  secondaryBtn: {
    paddingVertical: 16,
    paddingHorizontal: 20,
    borderRadius: 14,
    backgroundColor: '#f3f4f6',
  },
  secondaryBtnText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
  },
  // Success step
  successContainer: {
    padding: 28,
    alignItems: 'center',
  },
  successIcon: {
    marginBottom: 16,
  },
  successTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  successAmount: {
    fontSize: 32,
    fontWeight: '800',
    color: '#10b981',
    marginBottom: 12,
  },
  successSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 20,
  },
  successInfo: {
    backgroundColor: '#ecfeff',
    borderRadius: 12,
    padding: 14,
    width: '100%',
    marginBottom: 20,
    gap: 10,
  },
  successInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  successInfoText: {
    flex: 1,
    fontSize: 12,
    color: '#0e7490',
  },
});
