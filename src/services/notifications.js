import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import { supabase } from '../config/supabase';

// Configure how notifications appear when app is in foreground
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

/**
 * Request notification permissions and register push token in profiles table.
 * Returns the Expo push token string or null if unavailable.
 * Gracefully no-ops in Expo Go (SDK 53+) where remote push is not supported.
 */
export async function registerForPushNotifications() {
  try {
    if (!Device.isDevice) {
      return null;
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return null;
    }

    // Android needs a notification channel
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#06b6d4',
      });
    }

    // getExpoPushTokenAsync throws in Expo Go since SDK 53 — catch it silently
    let token = null;
    try {
      const tokenData = await Notifications.getExpoPushTokenAsync({
        projectId: '7990df1f-a5c9-41cb-a604-ef6d6402bcc8',
      });
      token = tokenData.data;

      const { data: { user } } = await supabase.auth.getUser();
      if (user && token) {
        await supabase
          .from('profiles')
          .update({ push_token: token })
          .eq('id', user.id);
      }
    } catch {
      // Running in Expo Go — remote push tokens unavailable, skip silently
    }

    return token;
  } catch {
    return null;
  }
}

/**
 * Get user's notification preference from profiles table.
 */
export async function getNotificationsEnabled() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return true;

  const { data } = await supabase
    .from('profiles')
    .select('notifications_enabled')
    .eq('id', user.id)
    .single();

  return data?.notifications_enabled ?? true;
}

/**
 * Toggle notification preference in profiles table.
 * When enabled, also registers push token if not already set.
 */
export async function setNotificationsEnabled(enabled) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  const updates = { notifications_enabled: enabled };

  if (enabled) {
    // Register token when enabling
    await registerForPushNotifications();
  }

  await supabase
    .from('profiles')
    .update(updates)
    .eq('id', user.id);
}

/**
 * Fetch the user's notification log (most recent first).
 */
export async function getNotifications(limit = 50) {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { data: null, error: new Error('Not authenticated') };

  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(limit);

  return { data, error };
}

/**
 * Mark a single notification as read.
 */
export async function markNotificationRead(notificationId) {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId);

  return { error };
}

/**
 * Mark all notifications as read for current user.
 */
export async function markAllNotificationsRead() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', user.id)
    .eq('is_read', false);
}

/**
 * Send a local push notification (only if user has notifications enabled).
 * Also inserts a record into the notifications table regardless of preference
 * so the log always has the entry.
 */
export async function sendLocalNotification({ title, body, type = 'general', data = {}, userId }) {
  // Always insert into notifications table (the log)
  if (userId) {
    await supabase.from('notifications').insert({
      user_id: userId,
      title,
      body,
      type,
      data,
    });
  }

  // Only fire a device alert if notifications are enabled
  const enabled = await getNotificationsEnabled();
  if (enabled) {
    try {
      await Notifications.scheduleNotificationAsync({
        content: {
          title,
          body,
          data,
          sound: 'default',
        },
        trigger: null, // fire immediately
      });
    } catch {
      // Local scheduling not supported in Expo Go — skip silently
    }
  }
}
