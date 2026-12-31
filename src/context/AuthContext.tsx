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
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  CustomerProfile,
  DemoOrderReceipt,
  PaymentMethod,
  SavedAddress,
  UserRole,
} from '../types/store';

interface AuthResult {
  ok: boolean;
  message: string;
  needsEmailConfirmation?: boolean;
  accountNotFound?: boolean;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function mapSupabaseAuthError(
  rawMessage: string,
  status: number | undefined,
  mode: 'login' | 'register',
): { message: string; accountNotFound?: boolean } {
  const lower = rawMessage.toLowerCase();

  if (
    status === 402 ||
    lower.includes('exceed_cached_egress_quota') ||
    lower.includes('quota')
  ) {
    return {
      message:
        'Our authentication service has reached its current Supabase usage quota. Please try again later or check the Supabase project billing/usage limit.',
    };
  }
  if (lower.includes('failed to fetch') || lower.includes('networkerror') || lower.includes('load failed')) {
    return {
      message:
        'Unable to reach the authentication server. Check your internet connection and Supabase project URL.',
    };
  }
  if (
    status === 429 ||
    lower.includes('rate limit') ||
    lower.includes('too many requests') ||
    lower.includes('over_email_send_rate_limit')
  ) {
    return {
      message: 'Too many attempts. Please wait a minute and try again.',
    };
  }
  if (lower.includes('database error saving new user') || lower.includes('database error finding user')) {
    return {
      message:
        'Registration failed due to a database setup error in Supabase (profiles trigger or table policy). Run the registration migration SQL in Supabase SQL Editor and try again.',
    };
  }
  if (lower.includes('signups not allowed') || lower.includes('signup_disabled') || lower.includes('signup is disabled')) {
    return {
      message:
        'New account registration is currently disabled in Supabase Authentication settings.',
    };
  }
  if (lower.includes('already registered') || lower.includes('already exists') || lower.includes('user_already_exists')) {
    return {
      message: 'An account with this email already exists. Please sign in instead.',
    };
  }
  if (lower.includes('email address') && lower.includes('invalid')) {
    return {
      message: 'Please enter a valid email address.',
    };
  }
  if (lower.includes('email_address_invalid') || lower.includes('unable to validate email')) {
    return {
      message: 'Please enter a valid email address.',
    };
  }
  if (lower.includes('weak_password') || lower.includes('password should be')) {
    return {
      message: 'Password is too weak. Use at least 8 characters with letters and numbers.',
    };
  }
  if (lower.includes('email not confirmed')) {
    return {
      message: 'Please confirm your email address via the link in your inbox before signing in.',
    };
  }
  if (mode === 'login') {
    if (
      lower.includes('user not found') ||
      lower.includes('account not found') ||
      lower.includes('no user')
    ) {
      return {
        accountNotFound: true,
        message: 'Account not found. Please register first.',
      };
    }
    if (lower.includes('invalid login credentials')) {
      return {
        message: 'Incorrect password. Please try again.',
      };
    }
  }
  return { message: rawMessage || 'Authentication request failed. Please try again.' };
}

interface ProfileRow {
  id: string;
  email: string | null;
  full_name: string | null;
  phone: string | null;
  role: UserRole;
  created_at: string;
}

interface OrderRow {
  id: string;
  order_ref: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string | null;
  shipping_address: string;
  shipping_city: string;
  shipping_postal_code: string;
  shipping_country: string;
  payment_method: PaymentMethod;
  order_status: string;
  tracking_number: string | null;
  subtotal: number;
  discount_total: number;
  shipping_total: number;
  total_amount: number;
  created_at: string;
  order_items?: {
    product_id: string | null;
    product_name: string;
    sku: string;
    variant: string;
    quantity: number;
    unit_price: number;
    line_total: number;
    image_url: string | null;
  }[];
}

interface AuthContextValue {
  isConfigured: boolean;
  authLoading: boolean;
  isSignedIn: boolean;
  isAdmin: boolean;
  user: User | null;
  profile: CustomerProfile;
  addresses: SavedAddress[];
  orders: DemoOrderReceipt[];
  newsletterEmail: string | null;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (fullName: string, email: string, password: string, phone?: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
  updateProfile: (
    updates: Partial<Pick<CustomerProfile, 'fullName' | 'phone'>>,
  ) => Promise<AuthResult>;
  refreshOrders: () => Promise<void>;
  addAddress: (address: Omit<SavedAddress, 'id'>) => void;
  updateAddress: (id: string, address: Omit<SavedAddress, 'id'>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  subscribeNewsletter: (email: string) => void;
}

const EMPTY_PROFILE: CustomerProfile = {
  fullName: '',
  email: '',
  phone: '',
  role: 'customer',
  memberSince: '',
  tierLabel: 'Member',
  referralCode: '',
};

const ADDRESS_STORAGE_KEY = 'nyxdripstore_saved_addresses_v1';

function readAddresses(): SavedAddress[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ADDRESS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function formatOrderStatus(status: string): string {
  const labels: Record<string, string> = {
    pending_payment: 'Pending Payment',
    confirmed: 'Confirmed',
    preparing: 'Preparing Shipment',
    in_transit: 'In Transit',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  };
  return labels[status] || status;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [profile, setProfile] = useState<CustomerProfile>(EMPTY_PROFILE);
  const [role, setRole] = useState<UserRole>('customer');
  const [orders, setOrders] = useState<DemoOrderReceipt[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>(readAddresses);
  const [newsletterEmail, setNewsletterEmail] = useState<string | null>(null);
  const suppressAutoSessionRef = useRef(false);
  const loadingUserIdRef = useRef<string | null>(null);
  const loadedUserIdRef = useRef<string | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(ADDRESS_STORAGE_KEY, JSON.stringify(addresses));
    } catch {
      // Ignore storage quota issues
    }
  }, [addresses]);

  const loadUserData = useCallback(async (activeUser: User, force = false) => {
    if (!supabase) return;
    if (!force && (loadingUserIdRef.current === activeUser.id || loadedUserIdRef.current === activeUser.id)) {
      return;
    }
    loadingUserIdRef.current = activeUser.id;
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('id, email, full_name, phone, role, created_at')
        .eq('id', activeUser.id)
        .maybeSingle();

      const row = profileData as ProfileRow | null;
      // Role is read strictly from public.profiles — never from user_metadata.
      const verifiedRole: UserRole = row?.role === 'admin' ? 'admin' : 'customer';
      setRole(verifiedRole);

      const createdDate = row?.created_at || activeUser.created_at;
      const memberSince = createdDate
        ? new Date(createdDate).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
        : '';

      setProfile({
        id: activeUser.id,
        fullName: row?.full_name?.trim() || activeUser.email?.split('@')[0] || 'Member',
        email: row?.email || activeUser.email || '',
        phone: row?.phone || '',
        role: verifiedRole,
        memberSince,
        tierLabel: verifiedRole === 'admin' ? 'Verified Admin' : 'Customer',
        referralCode: '',
      });

      const { data: orderRows } = await supabase
        .from('orders')
        .select(
          'id, order_ref, customer_name, customer_email, customer_phone, shipping_address, shipping_city, shipping_postal_code, shipping_country, payment_method, order_status, tracking_number, subtotal, discount_total, shipping_total, total_amount, created_at, order_items(product_id, product_name, sku, variant, quantity, unit_price, line_total, image_url)',
        )
        .eq('user_id', activeUser.id)
        .order('created_at', { ascending: false });

      if (orderRows) {
        const mappedOrders: DemoOrderReceipt[] = (orderRows as OrderRow[]).map((ord) => {
          const statusLabel = formatOrderStatus(ord.order_status);
          const placedAt = new Date(ord.created_at).toLocaleDateString('en-IN', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          });
          return {
            orderRef: ord.order_ref,
            placedAt,
            status: statusLabel,
            trackingNumber: ord.tracking_number || 'Pending dispatch',
            fullName: ord.customer_name,
            email: ord.customer_email,
            phone: ord.customer_phone || '',
            address: ord.shipping_address,
            city: ord.shipping_city,
            postalCode: ord.shipping_postal_code,
            country: ord.shipping_country,
            paymentMethod: ord.payment_method,
            shippingTier: ord.shipping_total > 50 ? 'express' : 'standard',
            subtotal: ord.subtotal,
            couponDiscount: ord.discount_total,
            referralDiscount: 0,
            shipping: ord.shipping_total,
            total: ord.total_amount,
            trackingSteps: [
              { label: 'Order Created', date: placedAt, completed: true },
              {
                label: 'Confirmed',
                date: ord.order_status === 'confirmed' ? 'Current' : '',
                completed: ['confirmed', 'preparing', 'in_transit', 'delivered'].includes(
                  ord.order_status,
                ),
                current: ord.order_status === 'confirmed',
              },
              {
                label: 'Preparing',
                date: '',
                completed: ['preparing', 'in_transit', 'delivered'].includes(ord.order_status),
                current: ord.order_status === 'preparing',
              },
              {
                label: 'In Transit',
                date: '',
                completed: ['in_transit', 'delivered'].includes(ord.order_status),
                current: ord.order_status === 'in_transit',
              },
              {
                label: 'Delivered',
                date: '',
                completed: ord.order_status === 'delivered',
                current: ord.order_status === 'delivered',
              },
            ],
            items: (ord.order_items || []).map((item) => ({
              productId: item.product_id || '',
              name: item.product_name,
              sku: item.sku,
              variant: item.variant,
              quantity: item.quantity,
              unitPrice: item.unit_price,
              lineTotal: item.line_total,
              image: item.image_url || '',
            })),
          };
        });
        setOrders(mappedOrders);
      } else {
        setOrders([]);
      }
      loadedUserIdRef.current = activeUser.id;
    } finally {
      if (loadingUserIdRef.current === activeUser.id) {
        loadingUserIdRef.current = null;
      }
    }
  }, []);

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!mounted) return;
        setSession(data.session);
        if (data.session?.user) {
          void loadUserData(data.session.user);
        }
      })
      .finally(() => {
        if (mounted) setAuthLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      if (suppressAutoSessionRef.current && nextSession?.user) {
        return;
      }
      setSession(nextSession);
      if (nextSession?.user) {
        void loadUserData(nextSession.user);
      } else {
        loadedUserIdRef.current = null;
        loadingUserIdRef.current = null;
        setProfile(EMPTY_PROFILE);
        setRole('customer');
        setOrders([]);
      }
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadUserData]);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthResult> => {
    if (!supabase || !isSupabaseConfigured) {
      return {
        ok: false,
        message:
          'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY) are not configured yet.',
      };
    }

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
      return {
        ok: false,
        message: 'Please enter a valid email address.',
      };
    }
    if (!password) {
      return {
        ok: false,
        message: 'Please enter your password.',
      };
    }

    // Strict Sign In check: verify the account exists before calling signInWithPassword.
    // Never automatically creates an account during Sign In.
    let accountCheckSupported = false;
    try {
      const { data: existsData, error: existsError } = await supabase.rpc('check_account_exists', {
        p_email: normalizedEmail,
      });
      if (!existsError && typeof existsData === 'boolean') {
        accountCheckSupported = true;
        if (!existsData) {
          return {
            ok: false,
            accountNotFound: true,
            message: 'Account not found. Please register first.',
          };
        }
      }
    } catch {
      // RPC not yet applied on remote DB; fall back to standard signInWithPassword below.
    }

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) {
        const mapped = mapSupabaseAuthError(error.message, error.status, 'login');
        if (error.message.toLowerCase().includes('invalid login credentials') && !accountCheckSupported) {
          return {
            ok: false,
            accountNotFound: true,
            message: 'Account not found. Please register first.',
          };
        }
        return {
          ok: false,
          accountNotFound: mapped.accountNotFound,
          message: mapped.message,
        };
      }
      return { ok: true, message: 'Signed in.' };
    } catch (err) {
      const raw = err instanceof Error ? err.message : 'Unable to reach Supabase authentication.';
      return { ok: false, message: mapSupabaseAuthError(raw, undefined, 'login').message };
    }
  }, []);

  const signUp = useCallback(
    async (fullName: string, email: string, password: string, phone = ''): Promise<AuthResult> => {
      if (!supabase || !isSupabaseConfigured) {
        return {
          ok: false,
          message:
            'Supabase environment variables (VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY) are not configured yet.',
        };
      }

      const trimmedName = fullName.trim();
      const normalizedEmail = email.trim().toLowerCase();

      if (trimmedName.length < 2) {
        return {
          ok: false,
          message: 'Please enter your full name to register.',
        };
      }

      if (!normalizedEmail || !EMAIL_PATTERN.test(normalizedEmail)) {
        return {
          ok: false,
          message: 'Please enter a valid email address.',
        };
      }

      if (password.length < 8) {
        return {
          ok: false,
          message: 'Password must be at least 8 characters long.',
        };
      }

      // Suppress automatic session activation so customers sign in explicitly after registering.
      suppressAutoSessionRef.current = true;
      try {
        // Public signup never passes or allows any role / admin field.
        // Database trigger always forces role = 'customer'.
        const { data, error } = await supabase.auth.signUp({
          email: normalizedEmail,
          password,
          options: {
            data: {
              full_name: trimmedName,
              phone: phone.trim(),
            },
          },
        });

        if (error) {
          const mapped = mapSupabaseAuthError(error.message, error.status, 'register');
          return { ok: false, message: mapped.message };
        }

        // Supabase returns empty identities when attempting to register an already-existing confirmed email.
        if (
          data.user &&
          Array.isArray(data.user.identities) &&
          data.user.identities.length === 0
        ) {
          return {
            ok: false,
            message: 'An account with this email already exists. Please sign in instead.',
          };
        }

        if (data.session) {
          await supabase.auth.signOut();
          loadedUserIdRef.current = null;
          loadingUserIdRef.current = null;
          setSession(null);
          setProfile(EMPTY_PROFILE);
          setRole('customer');
          setOrders([]);
          return {
            ok: true,
            message: 'Account created successfully. Please sign in with your email and password.',
          };
        }

        return {
          ok: true,
          needsEmailConfirmation: true,
          message:
            'Account created successfully. Check your email inbox to confirm your address before signing in.',
        };
      } catch (err) {
        const raw = err instanceof Error ? err.message : 'Unable to reach Supabase authentication.';
        return { ok: false, message: mapSupabaseAuthError(raw, undefined, 'register').message };
      } finally {
        suppressAutoSessionRef.current = false;
      }
    },
    [],
  );

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    loadedUserIdRef.current = null;
    loadingUserIdRef.current = null;
    setSession(null);
    setProfile(EMPTY_PROFILE);
    setRole('customer');
    setOrders([]);
  }, []);

  const updateProfile = useCallback(
    async (updates: Partial<Pick<CustomerProfile, 'fullName' | 'phone'>>): Promise<AuthResult> => {
      if (!supabase || !session?.user) {
        return { ok: false, message: 'Please sign in to update your profile.' };
      }

      const nextName = (updates.fullName ?? profile.fullName).trim();
      const nextPhone = (updates.phone ?? profile.phone).trim();

      // Explicitly update ONLY safe user fields; role is never touched by client.
      const { error } = await supabase
        .from('profiles')
        .update({
          full_name: nextName,
          phone: nextPhone,
        })
        .eq('id', session.user.id);

      if (error) {
        return { ok: false, message: error.message };
      }

      setProfile((prev) => ({ ...prev, fullName: nextName, phone: nextPhone }));
      return { ok: true, message: 'Profile saved.' };
    },
    [session, profile.fullName, profile.phone],
  );

  const refreshOrders = useCallback(async () => {
    if (session?.user) {
      await loadUserData(session.user, true);
    }
  }, [session, loadUserData]);

  const addAddress = useCallback((address: Omit<SavedAddress, 'id'>) => {
    const newId = `addr-${Date.now()}`;
    setAddresses((prev) => {
      const normalized = address.isDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev;
      return [{ ...address, id: newId }, ...normalized];
    });
  }, []);

  const updateAddress = useCallback((id: string, address: Omit<SavedAddress, 'id'>) => {
    setAddresses((prev) =>
      prev.map((item) => {
        if (item.id === id) return { ...address, id };
        if (address.isDefault) return { ...item, isDefault: false };
        return item;
      }),
    );
  }, []);

  const deleteAddress = useCallback((id: string) => {
    setAddresses((prev) => {
      const remaining = prev.filter((item) => item.id !== id);
      if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
        remaining[0] = { ...remaining[0], isDefault: true };
      }
      return remaining;
    });
  }, []);

  const setDefaultAddress = useCallback((id: string) => {
    setAddresses((prev) => prev.map((item) => ({ ...item, isDefault: item.id === id })));
  }, []);

  const subscribeNewsletter = useCallback((email: string) => {
    setNewsletterEmail(email.trim());
  }, []);

  const user = session?.user ?? null;
  const isSignedIn = Boolean(user);
  const isAdmin = isSignedIn && role === 'admin';

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      authLoading,
      isSignedIn,
      isAdmin,
      user,
      profile,
      addresses,
      orders,
      newsletterEmail,
      signIn,
      signUp,
      signOut,
      updateProfile,
      refreshOrders,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
      subscribeNewsletter,
    }),
    [
      authLoading,
      isSignedIn,
      isAdmin,
      user,
      profile,
      addresses,
      orders,
      newsletterEmail,
      signIn,
      signUp,
      signOut,
      updateProfile,
      refreshOrders,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
      subscribeNewsletter,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
