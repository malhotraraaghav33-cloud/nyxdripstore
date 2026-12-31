import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { verifyAdminAccess } from '../lib/adminService';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { VerifiedAdminIdentity } from '../types/admin';

interface AdminSignInResult {
  ok: boolean;
  message: string;
}

interface AdminAuthContextValue {
  isConfigured: boolean;
  checking: boolean;
  isAuthorizedAdmin: boolean;
  admin: VerifiedAdminIdentity | null;
  authError: string | null;
  signInAdmin: (email: string, password: string) => Promise<AdminSignInResult>;
  signOutAdmin: () => Promise<void>;
  reverifySession: () => Promise<void>;
  clearAuthError: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [checking, setChecking] = useState<boolean>(isSupabaseConfigured);
  const [admin, setAdmin] = useState<VerifiedAdminIdentity | null>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const verifyingUserIdRef = useRef<string | null>(null);
  const activeSignInRef = useRef(false);

  const clearAdminState = useCallback(() => {
    setAdmin(null);
    verifyingUserIdRef.current = null;
  }, []);

  const validateSession = useCallback(
    async (session: Session | null, rejectNonAdminWithSignOut = false) => {
      if (!session?.user) {
        clearAdminState();
        setChecking(false);
        return false;
      }

      if (verifyingUserIdRef.current === session.user.id) {
        return false;
      }
      verifyingUserIdRef.current = session.user.id;

      try {
        const result = await verifyAdminAccess(session.user);
        if (!result.authorized || !result.identity) {
          clearAdminState();
          setAuthError(
            result.error || 'Access denied. This portal is restricted to verified administrators.',
          );
          if (rejectNonAdminWithSignOut && supabase) {
            await supabase.auth.signOut();
          }
          setChecking(false);
          return false;
        }

        setAdmin(result.identity);
        setAuthError(null);
        setChecking(false);
        return true;
      } finally {
        if (verifyingUserIdRef.current === session.user.id) {
          verifyingUserIdRef.current = null;
        }
      }
    },
    [clearAdminState],
  );

  const reverifySession = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      clearAdminState();
      setChecking(false);
      return;
    }
    setChecking(true);
    try {
      const { data, error } = await supabase.auth.getSession();
      if (error || !data.session) {
        clearAdminState();
        setChecking(false);
        return;
      }
      await validateSession(data.session, false);
    } catch {
      clearAdminState();
      setAuthError('Unable to verify administrator session. Please sign in again.');
      setChecking(false);
    }
  }, [clearAdminState, validateSession]);

  // Initial verification + live Supabase session listener
  useEffect(() => {
    const client = supabase;
    if (!client || !isSupabaseConfigured) {
      setChecking(false);
      return;
    }

    let mounted = true;
    client.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        return validateSession(data.session, false);
      })
      .catch(() => {
        if (!mounted) return;
        clearAdminState();
        setChecking(false);
      });

    const { data: listener } = client.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      // Avoid double-running during explicit signInAdmin call
      if (activeSignInRef.current) return;

      if (event === 'SIGNED_OUT' || !nextSession) {
        clearAdminState();
        setChecking(false);
        return;
      }

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        void validateSession(nextSession, false);
      }
    });

    // Re-verify role on tab focus so revoked admins are immediately locked out
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && mounted) {
        void client.auth.getSession().then(({ data }) => {
          if (mounted && data.session) {
            void validateSession(data.session, true);
          } else if (mounted) {
            clearAdminState();
          }
        });
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [clearAdminState, validateSession]);

  const signInAdmin = useCallback(
    async (rawEmail: string, password: string): Promise<AdminSignInResult> => {
      if (!supabase || !isSupabaseConfigured) {
        return {
          ok: false,
          message:
            'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY) are not configured.',
        };
      }

      const email = rawEmail.trim().toLowerCase();
      if (!email || !EMAIL_PATTERN.test(email)) {
        return { ok: false, message: 'Enter a valid administrator email address.' };
      }
      if (!password) {
        return { ok: false, message: 'Enter your password.' };
      }

      setAuthError(null);
      activeSignInRef.current = true;
      try {
        // Deliberately do NOT call check_account_exists on admin login to avoid email enumeration.
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error || !data.session?.user) {
          const lower = (error?.message || '').toLowerCase();
          if (error?.status === 429 || lower.includes('rate limit')) {
            return { ok: false, message: 'Too many sign-in attempts. Please wait and try again.' };
          }
          if (error?.status === 402 || lower.includes('quota')) {
            return {
              ok: false,
              message:
                'Supabase usage quota reached. Check project billing/usage limits in the Supabase Dashboard.',
            };
          }
          if (lower.includes('failed to fetch') || lower.includes('networkerror')) {
            return {
              ok: false,
              message: 'Unable to reach Supabase authentication. Check your network connection.',
            };
          }
          return { ok: false, message: 'Invalid administrator credentials.' };
        }

        const verified = await verifyAdminAccess(data.session.user);
        if (!verified.authorized || !verified.identity) {
          // Non-admin account — immediately terminate session on server & client.
          await supabase.auth.signOut();
          clearAdminState();
          const denial =
            verified.error || 'Access denied. This account does not have administrator privileges.';
          setAuthError(denial);
          return { ok: false, message: denial };
        }

        setAdmin(verified.identity);
        setAuthError(null);
        return { ok: true, message: 'Verified administrator session active.' };
      } catch {
        clearAdminState();
        return { ok: false, message: 'Authentication request failed. Please try again.' };
      } finally {
        activeSignInRef.current = false;
      }
    },
    [clearAdminState],
  );

  const signOutAdmin = useCallback(async () => {
    try {
      if (supabase) {
        const { error } = await supabase.auth.signOut({ scope: 'global' });
        if (error) {
          await supabase.auth.signOut();
        }
      }
    } finally {
      clearAdminState();
      setAuthError(null);
      setChecking(false);
    }
  }, [clearAdminState]);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      checking,
      isAuthorizedAdmin: Boolean(admin && admin.role === 'admin'),
      admin,
      authError,
      signInAdmin,
      signOutAdmin,
      reverifySession,
      clearAuthError,
    }),
    [checking, admin, authError, signInAdmin, signOutAdmin, reverifySession, clearAuthError],
  );

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth(): AdminAuthContextValue {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used within AdminAuthProvider');
  return ctx;
}
