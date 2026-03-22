import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const serviceRoleKey = process.env.NEXT_PUBLIC_SUPABASE_SERVICE_ROLE_KEY!;

// For auth (login/session) — uses anon key, subject to RLS
export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// For admin data queries — uses service role key, bypasses all RLS
export const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

/**
 * Send a push notification to a user via the Expo Push API.
 * Looks up the user's push_token from profiles, then fires the notification.
 * Silently no-ops if the user has no token or notifications disabled.
 */
export async function sendPushToUser(
  userId: string,
  title: string,
  body: string,
  data: Record<string, unknown> = {}
) {
  try {
    const { data: profile } = await supabaseAdmin
      .from('profiles')
      .select('push_token, notifications_enabled')
      .eq('id', userId)
      .single();

    if (!profile?.push_token || profile.notifications_enabled === false) return;

    await fetch('https://exp.host/--/api/v2/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Accept-Encoding': 'gzip, deflate',
      },
      body: JSON.stringify({
        to: profile.push_token,
        title,
        body,
        data,
        sound: 'default',
        priority: 'high',
      }),
    });
  } catch {
    // Don't let push failures break admin actions
  }
}
