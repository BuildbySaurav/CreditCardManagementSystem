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

  // Accepts optional overrideUserId so callers right after signIn/signUp never hit a stale closure
  const refreshProfile = useCallback(
    async (overrideUserId) => {
      const targetUserId = overrideUserId || user?.id;
      if (targetUserId) {
        return loadUserProfile(targetUserId);
      }
      return null;
    },
    [user?.id, loadUserProfile]
  );

  // Synchronously apply authenticated session & profile before route navigation
  const completeAuthSession = useCallback(async (nextSession, nextProfile) => {
    const nextUser = nextSession?.user || null;
    setSession(nextSession || null);
    setUser(nextUser);
    if (nextUser?.id && nextProfile) {
      loadedUserIdRef.current = nextUser.id;
      setProfile(nextProfile);
      setAuthError('');
      setProfileLoading(false);
      try {
        const count = await fetchUnreadNotificationCount(nextUser.id);
        setUnreadCount(count);
      } catch {
        setUnreadCount(0);
      }
    }
  }, []);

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

      // Skip duplicate profile reload when already loaded for this user (e.g. TOKEN_REFRESHED or completeAuthSession)
      if (
        (event === 'TOKEN_REFRESHED' || event === 'INITIAL_SESSION' || event === 'SIGNED_IN') &&
        loadedUserIdRef.current === nextUserId
      ) {
        setProfileLoading(false);
        return;
      }

      setProfileLoading(true);
      setTimeout(() => {
        if (mounted && loadedUserIdRef.current !== nextUserId) {
          loadUserProfile(nextUserId);
        } else if (mounted) {
          setProfileLoading(false);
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
    completeAuthSession,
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
