import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '../config/supabase';
import { Linking, Platform } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { makeRedirectUri } from 'expo-auth-session';
import { registerForPushNotifications } from '../services/notifications';

// Required for proper OAuth redirect handling on Android & web.
// Without this, Android shows the "Continue to Expo Go?" interstitial
// and the browser tab doesn't auto-close.
WebBrowser.maybeCompleteAuthSession();

const AuthContext = createContext({});

export const useAuth = () => useContext(AuthContext);

// App URL scheme for deep linking
const REDIRECT_URL = makeRedirectUri({
  scheme: 'shareban',
  path: 'auth/callback',
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState(false);

  // Fetch user profile from database, creating it if it doesn't exist yet
  // (handles re-login after DB wipe or first OAuth sign-in)
  const fetchProfile = async (userId) => {
    if (!userId) {
      setProfile(null);
      return;
    }
    
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();           // ← was .single(), which throws on 0 rows
      
      if (error) {
        console.error('Error fetching profile:', error);
        setProfile(null);
        return;
      }

      if (data) {
        // If full_name is empty (e.g. Google OAuth created profile with no name), fix it
        if (!data.full_name) {
          const { data: { user: authUser } } = await supabase.auth.getUser();
          const name = authUser?.user_metadata?.full_name
            || authUser?.user_metadata?.name
            || authUser?.email?.split('@')[0] || '';
          if (name) {
            const updates = { full_name: name };
            if (!data.avatar_url && (authUser?.user_metadata?.avatar_url || authUser?.user_metadata?.picture)) {
              updates.avatar_url = authUser.user_metadata.avatar_url || authUser.user_metadata.picture;
            }
            const { data: updated } = await supabase
              .from('profiles')
              .update(updates)
              .eq('id', userId)
              .select()
              .single();
            if (updated) { setProfile(updated); return; }
          }
        }
        setProfile(data);
        return;
      }

      // Profile missing (DB wiped or first OAuth sign-in) — create it
      const { data: { user: authUser } } = await supabase.auth.getUser();
      const email = authUser?.email ?? '';
      const fullName = authUser?.user_metadata?.full_name
        || authUser?.user_metadata?.name
        || email.split('@')[0];

      const { data: newProfile, error: insertError } = await supabase
        .from('profiles')
        .insert({ id: userId, email, full_name: fullName, role: 'buyer' })
        .select()
        .single();

      if (insertError) {
        console.error('Error creating profile:', insertError);
        setProfile(null);
      } else {
        setProfile(newProfile);
      }
    } catch (err) {
      console.error('Profile fetch error:', err);
      setProfile(null);
    }
  };

  // Fetch profile whenever user changes — kept OUTSIDE onAuthStateChange
  // to avoid deadlocking Supabase's internal auth lock.
  useEffect(() => {
    if (user?.id) {
      fetchProfile(user.id);
      registerForPushNotifications().catch(() => {});
    } else {
      setProfile(null);
    }
  }, [user?.id]);

  useEffect(() => {
    // Listen for ALL auth changes (including INITIAL_SESSION on first load).
    // IMPORTANT: This callback must be synchronous — never await supabase
    // calls here, because signInWithPassword holds an internal lock while
    // it awaits this callback via _notifyAllSubscribers. Any supabase call
    // (even supabase.from()...) needs getSession() which waits for the same
    // lock, causing a deadlock and the "stuck on loading" symptom.
    let initialSessionHandled = false;

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        console.log('Auth event:', event);

        if (event === 'INITIAL_SESSION') {
          initialSessionHandled = true;
        }

        if (event === 'SIGNED_OUT' || (event === 'TOKEN_REFRESHED' && !session)) {
          setSession(null);
          setUser(null);
          setProfile(null);
          setIsPasswordRecovery(false);
        } else if (event === 'TOKEN_REFRESHED') {
          // Same user, just refresh the session object
          setSession(session);
        } else if (event === 'PASSWORD_RECOVERY') {
          setSession(session);
          setUser(session?.user ?? null);
          setIsPasswordRecovery(true);
        } else {
          // INITIAL_SESSION, SIGNED_IN, USER_UPDATED
          setSession(session);
          setUser(session?.user ?? null);
        }
        setLoading(false);
      }
    );

    // Android fallback: INITIAL_SESSION can fail to fire when AsyncStorage
    // is slow or the Supabase listener misses the initial emit.  Call
    // getSession() outside the callback (safe — no lock held here) so the
    // app always finishes loading.
    supabase.auth.getSession().then(({ data: { session: s }, error }) => {
      if (!initialSessionHandled) {
        console.log('Fallback getSession (INITIAL_SESSION did not fire)');
        if (error) {
          console.log('Session error on fallback:', error.message);
          setSession(null);
          setUser(null);
        } else {
          setSession(s);
          setUser(s?.user ?? null);
        }
        setLoading(false);
      }
    }).catch(() => {
      // Last resort: make sure we never stay stuck on loading
      if (!initialSessionHandled) {
        setLoading(false);
      }
    });

    // Listen for deep link events (OAuth redirect)
    const handleDeepLink = async (event) => {
      console.log('Deep link received:', event.url);
      
      // Ignore Expo dev links
      if (event.url && event.url.startsWith('exp://')) {
        console.log('Ignoring Expo development link');
        return;
      }
      
      // Detect password recovery deep link
      const isRecoveryLink =
        event.url && (event.url.includes('reset-password') || event.url.includes('type=recovery'));

      // Check if it's our app's auth callback
      if (event.url && (event.url.includes('shareban://') || event.url.includes('auth/callback'))) {
        try {
          // Extract tokens from URL if present
          const url = new URL(event.url.replace('#', '?')); // Handle fragment as query
          const accessToken = url.searchParams.get('access_token');
          const refreshToken = url.searchParams.get('refresh_token');
          
          if (accessToken && refreshToken) {
            // setSession triggers onAuthStateChange which updates React state
            const { error } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            
            if (error) {
              console.error('Error setting session:', error);
            } else if (isRecoveryLink) {
              // PASSWORD_RECOVERY event may not fire on all platforms when
              // setSession is called manually, so set the flag directly.
              setIsPasswordRecovery(true);
            }
          }
        } catch (err) {
          console.error('Error handling deep link:', err);
        }
      }
    };
    
    const subscription2 = Linking.addEventListener('url', handleDeepLink);
    
    // Check for initial URL (app opened via deep link)
    Linking.getInitialURL().then((url) => {
      if (url) {
        handleDeepLink({ url });
      }
    });

    return () => {
      subscription.unsubscribe();
      subscription2.remove();
    };
  }, []);

  // Sign up with email and password
  const signUp = useCallback(async (email, password, fullName) => {
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  }, []);

  // Sign in with email and password
  const signIn = useCallback(async (email, password) => {
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    }
  }, []);

  // Sign out
  const signOut = useCallback(async () => {
    try {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return { error: null };
    } catch (error) {
      return { error };
    }
  }, []);

  // Sign in with Google
  const signInWithGoogle = useCallback(async () => {
    try {
      // Pre-warm the browser on Android for faster OAuth popup
      if (Platform.OS === 'android') {
        await WebBrowser.warmUpAsync();
      }

      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: REDIRECT_URL,
          skipBrowserRedirect: true, // We'll handle the redirect ourselves
        },
      });

      if (error) throw error;
      
      // Open the OAuth URL in an in-app browser
      if (data?.url) {
        const result = await WebBrowser.openAuthSessionAsync(
          data.url,
          REDIRECT_URL
        );
        
        console.log('WebBrowser result:', result);
        
        if (result.type === 'success' && result.url) {
          // Handle the redirect URL — setSession triggers onAuthStateChange
          // which updates React state; profile is fetched by the user effect.
          const url = new URL(result.url.replace('#', '?'));
          const accessToken = url.searchParams.get('access_token');
          const refreshToken = url.searchParams.get('refresh_token');
          
          if (accessToken && refreshToken) {
            const { error: sessionError } = await supabase.auth.setSession({
              access_token: accessToken,
              refresh_token: refreshToken,
            });
            
            if (sessionError) throw sessionError;
          }
        }
      }
      
      return { data, error: null };
    } catch (error) {
      return { data: null, error };
    } finally {
      if (Platform.OS === 'android') {
        await WebBrowser.coolDownAsync();
      }
    }
  }, []);

  // Refresh profile - stable reference
  const refreshProfile = useCallback(() => {
    if (user?.id) {
      fetchProfile(user.id);
    }
  }, [user?.id]);

  // Clear password recovery mode (called after successful update or cancel)
  const clearPasswordRecovery = useCallback(async () => {
    setIsPasswordRecovery(false);
    await supabase.auth.signOut();
  }, []);

  // Memoize context value to prevent unnecessary re-renders
  const value = useMemo(() => ({
    user,
    session,
    profile,
    loading,
    isPasswordRecovery,
    signUp,
    signIn,
    signOut,
    signInWithGoogle,
    refreshProfile,
    clearPasswordRecovery,
  }), [user, session, profile, loading, isPasswordRecovery, signUp, signIn, signOut, signInWithGoogle, refreshProfile, clearPasswordRecovery]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
