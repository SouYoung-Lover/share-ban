import React, { useState, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  ActivityIndicator,
  Switch,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import AnimatedScreen from '../components/AnimatedScreen';
import {
  getNotificationsEnabled,
  setNotificationsEnabled,
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  registerForPushNotifications,
} from '../services/notifications';

const TYPE_CONFIG = {
  kyc_approved: { icon: 'shield-checkmark', color: '#10b981', label: 'KYC' },
  kyc_rejected: { icon: 'shield-half', color: '#ef4444', label: 'KYC' },
  dispute_resolved: { icon: 'chatbubbles', color: '#f59e0b', label: 'Dispute' },
  order_paid: { icon: 'cart', color: '#3b82f6', label: 'Order' },
  escrow_released: { icon: 'wallet', color: '#8b5cf6', label: 'Escrow' },
  general: { icon: 'notifications', color: '#06b6d4', label: 'Info' },
};

function timeAgo(dateString) {
  const diff = Date.now() - new Date(dateString).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(dateString).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function NotificationsScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [enabled, setEnabled] = useState(true);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [toggling, setToggling] = useState(false);
  const [expandedIds, setExpandedIds] = useState(new Set());

  const loadData = useCallback(async () => {
    const [prefResult, notifsResult] = await Promise.all([
      getNotificationsEnabled(),
      getNotifications(),
    ]);
    setEnabled(prefResult);
    setNotifications(notifsResult.data || []);
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const handleToggle = async (value) => {
    setToggling(true);
    setEnabled(value);
    await setNotificationsEnabled(value);
    if (value) {
      await registerForPushNotifications();
    }
    setToggling(false);
  };

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    loadData();
  }, [loadData]);

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
  };

  const handleNotificationPress = async (notif) => {
    // Toggle expand/collapse
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(notif.id)) {
        next.delete(notif.id);
      } else {
        next.add(notif.id);
      }
      return next;
    });
    // Mark as read when first opened
    if (!notif.is_read) {
      await markNotificationRead(notif.id);
      setNotifications((prev) =>
        prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n))
      );
    }
  };

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  const renderContent = () => {
    if (loading) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#06b6d4" />
          <Text style={styles.loadingText}>Loading notifications...</Text>
        </View>
      );
    }

    if (notifications.length === 0) {
      return (
        <View style={styles.emptyContainer}>
          <View style={styles.emptyIconContainer}>
            <Ionicons name="notifications-off-outline" size={64} color="#6b7280" />
          </View>
          <Text style={styles.emptyTitle}>No notifications yet</Text>
          <Text style={styles.emptySubtitle}>
            You'll be notified about KYC results, dispute updates, and order activity
          </Text>
        </View>
      );
    }

    return (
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
        {notifications.map((notif) => {
          const config = TYPE_CONFIG[notif.type] || TYPE_CONFIG.general;
          const isExpanded = expandedIds.has(notif.id);
          return (
            <TouchableOpacity
              key={notif.id}
              style={[styles.notifCard, !notif.is_read && styles.notifCardUnread]}
              activeOpacity={0.8}
              onPress={() => handleNotificationPress(notif)}
            >
              <View style={[styles.notifIcon, { backgroundColor: `${config.color}20` }]}>
                <Ionicons name={config.icon} size={22} color={config.color} />
              </View>
              <View style={styles.notifBody}>
                <View style={styles.notifHeaderRow}>
                  <Text
                    style={styles.notifTitle}
                    numberOfLines={isExpanded ? undefined : 1}
                  >
                    {notif.title}
                  </Text>
                  {!notif.is_read && <View style={styles.unreadDot} />}
                </View>
                <Text
                  style={styles.notifMessage}
                  numberOfLines={isExpanded ? undefined : 2}
                >
                  {notif.body}
                </Text>
                <View style={styles.notifMeta}>
                  <Text style={styles.notifType}>{config.label}</Text>
                  <Text style={styles.notifTime}>{timeAgo(notif.created_at)}</Text>
                  <Ionicons
                    name={isExpanded ? 'chevron-up' : 'chevron-down'}
                    size={12}
                    color="#6b7280"
                    style={{ marginLeft: 'auto' }}
                  />
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
        <View style={{ height: 32 }} />
      </ScrollView>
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
          <Text style={styles.headerTitle}>Notifications</Text>
          {unreadCount > 0 ? (
            <TouchableOpacity style={styles.markAllButton} onPress={handleMarkAllRead}>
              <Ionicons name="checkmark-done" size={20} color="#06b6d4" />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 40 }} />
          )}
        </View>

        {/* Toggle Card */}
        <View style={styles.toggleCard}>
          <View style={styles.toggleInfo}>
            <View style={styles.toggleIconWrap}>
              <Ionicons
                name={enabled ? 'notifications' : 'notifications-off'}
                size={22}
                color={enabled ? '#06b6d4' : 'rgba(255,255,255,0.3)'}
              />
            </View>
            <View style={styles.toggleText}>
              <Text style={styles.toggleTitle}>Push Notifications</Text>
              <Text style={styles.toggleDescription}>
                {enabled
                  ? 'You will receive alerts for important events'
                  : 'Alerts disabled — events still logged below'}
              </Text>
            </View>
          </View>
          <Switch
            value={enabled}
            onValueChange={handleToggle}
            disabled={toggling}
            trackColor={{ false: '#374151', true: '#06b6d4' }}
            thumbColor={enabled ? '#ffffff' : '#d1d5db'}
            ios_backgroundColor="#374151"
          />
        </View>

        {/* Notification Log Header */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Recent Notifications</Text>
          {unreadCount > 0 && (
            <View style={styles.unreadBadge}>
              <Text style={styles.unreadBadgeText}>{unreadCount}</Text>
            </View>
          )}
        </View>

        {/* Content */}
        <View style={styles.content}>
          {renderContent()}
        </View>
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
  markAllButton: {
    padding: 4,
    width: 40,
    alignItems: 'flex-end',
  },
  // Toggle Card
  toggleCard: {
    backgroundColor: '#1a1a1a',
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  toggleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 12,
  },
  toggleIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: 'rgba(6,182,212,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  toggleText: {
    flex: 1,
  },
  toggleTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 2,
  },
  toggleDescription: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.5)',
  },
  // Section Header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 24,
    paddingBottom: 8,
    gap: 8,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  unreadBadge: {
    backgroundColor: '#06b6d4',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  unreadBadgeText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#ffffff',
  },
  content: {
    flex: 1,
  },
  // Loading
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: 'rgba(255,255,255,0.6)',
  },
  // Empty
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    paddingTop: 40,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.5)',
    textAlign: 'center',
    lineHeight: 20,
  },
  // List
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  // Notification Card
  notifCard: {
    flexDirection: 'row',
    backgroundColor: '#1a1a1a',
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  notifCardUnread: {
    borderColor: 'rgba(6,182,212,0.25)',
    backgroundColor: '#1c1f26',
  },
  notifIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  notifBody: {
    flex: 1,
  },
  notifHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  notifTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: '#ffffff',
    flex: 1,
    marginRight: 8,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#06b6d4',
  },
  notifMessage: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.6)',
    lineHeight: 18,
    marginBottom: 6,
  },
  notifMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  notifType: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.3)',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  notifTime: {
    fontSize: 11,
    color: 'rgba(255,255,255,0.3)',
  },
});
