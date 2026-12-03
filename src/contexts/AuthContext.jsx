import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../services/supabaseClient';
import { fetchProfile, logoutUser } from '../services/authService';
import { fetchUnreadNotificationCount } from '../services/notificationService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [profileLoading, setProfileLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const loadedUserIdRef = useRef(null);

  const loadUserProfile = useCallback(async (userId) => {
    if (!userId || !supabase) {
      loadedUserIdRef.current = null;
      setProfile(null);
      setUnreadCount(0);
      setProfileLoading(false);
      return null;
    }

    setProfileLoading(true);
    try {
      const profileData = await fetchProfile(userId);
      let count = 0;
      try {
        count = await fetchUnreadNotificationCount(userId);
      } catch {
        count = 0;
      }
      loadedUserIdRef.current = userId;
      setProfile(profileData);
      setUnreadCount(count);
      setAuthError('');
      return profileData;
    } catch (err) {
      loadedUserIdRef.current = null;
      setProfile(null);
      setAuthError(err.message || 'Unable to load account profile.');
      return null;
    } finally {
      setProfileLoading(false);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (user?.id) {
      return loadUserProfile(user.id);
    }
    return null;
  }, [user?.id, loadUserProfile]);

  const refreshUnreadCount = useCallback(async () => {
    if (user?.id && supabase) {
      const count = await fetchUnreadNotificationCount(user.id);
      setUnreadCount(count);
    }
  }, [user?.id]);

  useEffect(() => {
    let mounted = true;

    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return () => {
        mounted = false;
      };
    }

    async function initSession() {
      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        const activeSession = data?.session || null;
        setSession(activeSession);
        setUser(activeSession?.user || null);
        if (activeSession?.user?.id) {
          await loadUserProfile(activeSession.user.id);
        }
      } catch (err) {
        if (mounted) setAuthError(err.message || 'Failed to initialize authentication.');
      } finally {
        if (mounted) setLoading(false);
      }
    }

    initSession();

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user || null);

      const nextUserId = nextSession?.user?.id || null;
      if (!nextUserId || event === 'SIGNED_OUT') {
        loadedUserIdRef.current = null;
        setProfile(null);
        setUnreadCount(0);
        setAuthError('');
        setProfileLoading(false);
        return;
      }

      // Avoid resetting/refetching profile on routine TOKEN_REFRESHED if already loaded for this user
      if (event === 'TOKEN_REFRESHED' && loadedUserIdRef.current === nextUserId) {
        return;
      }

      // Mark profileLoading synchronously so ProtectedRoute/LoginPage wait cleanly for profile resolution
      setProfileLoading(true);
      setTimeout(() => {
        if (mounted) {
          loadUserProfile(nextUserId);
        }
      }, 0);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadUserProfile]);

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await logoutUser();
    loadedUserIdRef.current = null;
    setSession(null);
    setUser(null);
    setProfile(null);
    setUnreadCount(0);
    setAuthError('');
    setProfileLoading(false);
  }, []);

  const value = {
    session,
    user,
    profile,
    unreadCount,
    loading,
    profileLoading,
    authError,
    isConfigured: isSupabaseConfigured,
    isAuthenticated: Boolean(session && user),
    isAdmin: profile?.role === 'admin' && profile?.account_status === 'Active',
    refreshProfile,
    refreshUnreadCount,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
