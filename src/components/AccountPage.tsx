import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  User,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useProducts } from '../context/ProductsContext';
import { formatPrice } from '../data/inventory';
import type {
  AccessoryCategoryId,
  AccountTab,
  AdminProductRow,
  PolicyTab,
  SavedAddress,
} from '../types/store';
import { Footer } from './Footer';
import { SafeImage } from './SafeImage';
import { TiltCard3D } from './TiltCard3D';

interface AccountPageProps {
  activeTab: AccountTab;
  initialAuthMode?: 'login' | 'register';
  onTabChange: (tab: AccountTab) => void;
  onGoHome: () => void;
  onGoCatalogue: (category?: AccessoryCategoryId) => void;
  onGoCart: () => void;
  onGoAbout: () => void;
  onGoContact: () => void;
  onGoPolicies: (tab?: PolicyTab) => void;
}

const ACCOUNT_TABS: { id: AccountTab; label: string; icon: typeof User }[] = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'addresses', label: 'Addresses', icon: MapPin },
  { id: 'orders', label: 'Orders', icon: Package },
];

const EMPTY_ADDR: Omit<SavedAddress, 'id'> = {
  label: 'Home',
  fullName: '',
  phone: '',
  address: '',
  city: '',
  postalCode: '',
  country: 'India',
  isDefault: false,
};

export function AccountPage({
  activeTab,
  initialAuthMode = 'login',
  onTabChange,
  onGoHome,
  onGoCatalogue,
  onGoCart,
  onGoAbout,
  onGoContact,
  onGoPolicies,
}: AccountPageProps) {
  const {
    isConfigured,
    authLoading,
    isSignedIn,
    isAdmin,
    profile,
    addresses,
    orders,
    signIn,
    signUp,
    signOut,
    updateProfile,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
  } = useAuth();
  const { fetchAdminProducts, updateAdminProduct } = useProducts();

  // Auth form state
  const [authMode, setAuthMode] = useState<'login' | 'register'>(initialAuthMode);
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authAccountNotFound, setAuthAccountNotFound] = useState(false);
  const [authSuccess, setAuthSuccess] = useState('');

  useEffect(() => {
    setAuthMode(initialAuthMode);
    setAuthError('');
    setAuthAccountNotFound(false);
  }, [initialAuthMode]);

  // Profile form state
  const [editName, setEditName] = useState(profile.fullName);
  const [editPhone, setEditPhone] = useState(profile.phone);
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{ ok: boolean; text: string } | null>(null);

  // Address form state
  const [addrFormOpen, setAddrFormOpen] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [addrDraft, setAddrDraft] = useState<Omit<SavedAddress, 'id'>>(EMPTY_ADDR);
  const [addrError, setAddrError] = useState('');

  // Orders expand state
  const [expandedOrderRef, setExpandedOrderRef] = useState<string | null>(null);

  // Verified Admin inventory state (visible ONLY when DB profile role === 'admin')
  const [adminOpen, setAdminOpen] = useState(false);
  const [adminProducts, setAdminProducts] = useState<AdminProductRow[]>([]);
  const [adminDrafts, setAdminDrafts] = useState<
    Record<string, { price: string; stock_quantity: string }>
  >({});
  const [adminLoading, setAdminLoading] = useState(false);
  const [adminSavingId, setAdminSavingId] = useState<string | null>(null);
  const [adminNotice, setAdminNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setEditName(profile.fullName);
    setEditPhone(profile.phone);
  }, [profile.fullName, profile.phone]);

  useEffect(() => {
    if (orders.length > 0 && !expandedOrderRef) {
      setExpandedOrderRef(orders[0].orderRef);
    }
  }, [orders, expandedOrderRef]);

  const loadAdminInventory = useCallback(async () => {
    if (!isAdmin) return;
    setAdminLoading(true);
    setAdminNotice(null);
    const { data, error } = await fetchAdminProducts();
    setAdminLoading(false);
    if (error) {
      setAdminNotice({ ok: false, text: error });
      return;
    }
    setAdminProducts(data);
    const nextDrafts: Record<string, { price: string; stock_quantity: string }> = {};
    for (const row of data) {
      nextDrafts[row.id] = {
        price: String(row.price),
        stock_quantity: String(row.stock_quantity),
      };
    }
    setAdminDrafts(nextDrafts);
  }, [isAdmin, fetchAdminProducts]);

  useEffect(() => {
    if (isAdmin && adminOpen && adminProducts.length === 0) {
      void loadAdminInventory();
    }
  }, [isAdmin, adminOpen, adminProducts.length, loadAdminInventory]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthAccountNotFound(false);
    setAuthSuccess('');

    const trimmedEmail = authEmail.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setAuthError('Please enter a valid email address.');
      return;
    }
    if (!authPassword) {
      setAuthError('Please enter your password to continue.');
      return;
    }
    if (authMode === 'register') {
      if (authName.trim().length < 2) {
        setAuthError('Please enter your full name to create an account.');
        return;
      }
      if (authPassword.length < 8) {
        setAuthError('Password must be at least 8 characters long.');
        return;
      }
    }

    setAuthBusy(true);
    try {
      if (authMode === 'register') {
        const res = await signUp(authName, trimmedEmail, authPassword, authPhone);
        if (!res.ok) {
          setAuthError(res.message);
        } else {
          setAuthSuccess(res.message);
          setAuthEmail(trimmedEmail.toLowerCase());
          setAuthName('');
          setAuthPhone('');
          setAuthPassword('');
          setAuthMode('login');
        }
      } else {
        const res = await signIn(trimmedEmail, authPassword);
        if (!res.ok) {
          setAuthError(res.message);
          setAuthAccountNotFound(Boolean(res.accountNotFound));
        }
        setAuthPassword('');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setProfileBusy(true);
    setProfileNotice(null);
    const res = await updateProfile({ fullName: editName.trim(), phone: editPhone.trim() });
    setProfileBusy(false);
    setProfileNotice({ ok: res.ok, text: res.message });
    window.setTimeout(() => setProfileNotice(null), 3000);
  };

  const handleSaveAdminProduct = async (id: string) => {
    const draft = adminDrafts[id];
    if (!draft) return;
    const price = Number(draft.price);
    const stockQuantity = Number(draft.stock_quantity);
    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(stockQuantity) || stockQuantity < 0) {
      setAdminNotice({ ok: false, text: 'Enter valid non-negative numbers for price and stock.' });
      return;
    }
    setAdminSavingId(id);
    setAdminNotice(null);
    const res = await updateAdminProduct(id, { price, stock_quantity: stockQuantity });
    setAdminSavingId(null);
    if (!res.ok) {
      setAdminNotice({ ok: false, text: res.error || 'Unable to update product.' });
      return;
    }
    setAdminNotice({ ok: true, text: 'Product updated and synced to storefront.' });
    await loadAdminInventory();
  };

  const startNewAddress = () => {
    setEditingAddrId(null);
    setAddrDraft({ ...EMPTY_ADDR, fullName: profile.fullName, phone: profile.phone });
    setAddrError('');
    setAddrFormOpen(true);
  };

  const startEditAddress = (addr: SavedAddress) => {
    setEditingAddrId(addr.id);
    setAddrDraft({
      label: addr.label,
      fullName: addr.fullName,
      phone: addr.phone,
      address: addr.address,
      city: addr.city,
      postalCode: addr.postalCode,
      country: addr.country,
      isDefault: addr.isDefault,
    });
    setAddrError('');
    setAddrFormOpen(true);
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !addrDraft.fullName.trim() ||
      !addrDraft.address.trim() ||
      !addrDraft.city.trim() ||
      !addrDraft.postalCode.trim()
    ) {
      setAddrError('Complete name, street address, city, and postal code.');
      return;
    }
    setAddrError('');
    if (editingAddrId) {
      updateAddress(editingAddrId, addrDraft);
    } else {
      addAddress(addrDraft);
    }
    setAddrFormOpen(false);
    setEditingAddrId(null);
  };

  const footerProps = {
    onGoHome,
    onGoCatalogue,
    onGoCart,
    onGoAccount: (tab?: AccountTab) => onTabChange(tab || 'profile'),
    onGoAbout,
    onGoContact,
    onGoPolicies,
  };

  const visibleTab: AccountTab =
    activeTab === 'refer' || activeTab === 'wallet' ? 'profile' : activeTab;

  if (authLoading) {
    return (
      <main className="nyx-inner-chamber flex min-h-[70svh] items-center justify-center pt-16 text-[#ECEEF4]">
        <p className="font-mono-archive text-xs tracking-[0.22em] text-[#9EA5B0] uppercase">
          Verifying Session…
        </p>
      </main>
    );
  }

  // Signed-out Login / Register Experience
  if (!isSignedIn) {
    return (
      <main className="nyx-inner-chamber min-h-[100svh] pt-16 text-[#ECEEF4] lg:pt-[72px]">
        <section className="mx-auto grid max-w-[1440px] grid-cols-1 items-stretch px-5 py-14 sm:px-8 lg:grid-cols-12 lg:gap-14 lg:px-12 lg:py-20">
          {/* Editorial left visual with subtle 3D tilt */}
          <div className="hidden lg:col-span-6 lg:block">
            <TiltCard3D maxTilt={4.5} glareTone="wine" className="h-full">
              <div className="relative h-full overflow-hidden border border-[#B8C4DA]/20 bg-[#0D1017]">
                <SafeImage
                  src="/src/assets/images/hero_campaign_1798354042443.jpg"
                  alt="NYXDRIP editorial portrait"
                  objectPosition="50% 22%"
                  className="h-full w-full object-cover grayscale contrast-[1.08]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#09070C]/95 via-[#1C1220]/38 to-[#12203B]/25"
                />
                <div className="absolute inset-x-0 bottom-0 p-10">
                  <p className="text-[11px] tracking-[0.26em] text-[#A2B6DC] uppercase">
                    Client Portal
                  </p>
                  <h2 className="font-display mt-2.5 text-3xl font-normal tracking-[0.06em] text-[#F4F6FA]">
                    Track Orders &amp; Manage Your Account
                  </h2>
                  <p className="mt-3 max-w-md text-xs leading-relaxed text-[#A8B2C6]">
                    Sign in with your email and password to view your profile, saved addresses, and
                    order history.
                  </p>
                </div>
              </div>
            </TiltCard3D>
          </div>

          {/* Auth form right */}
          <div className="flex flex-col justify-center lg:col-span-6">
            <div className="nyx-glass-panel mx-auto w-full max-w-md p-7 sm:p-10">
              <p className="text-[11px] tracking-[0.24em] text-[#98A8C8] uppercase">
                Client Portal
              </p>
              <h1 className="font-display nyx-chrome-heading mt-2 text-3xl font-normal tracking-[0.05em]">
                {authMode === 'login' ? 'Sign In' : 'Create Account'}
              </h1>

              {!isConfigured && (
                <p
                  role="status"
                  className="mt-4 border border-[#8C6D3F]/60 bg-[#2A2112]/50 px-3.5 py-2.5 text-xs leading-relaxed text-[#E8D8B8]"
                >
                  Supabase authentication is not configured in this environment yet. Set{' '}
                  <span className="font-mono-archive">VITE_SUPABASE_URL</span> and{' '}
                  <span className="font-mono-archive">VITE_SUPABASE_PUBLISHABLE_KEY</span> to enable
                  real registration and sign in.
                </p>
              )}

              {/* Login / Register Toggle */}
              <div className="mt-6 grid grid-cols-2 border border-[#34363A] bg-[#0A0B0D]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
                    setAuthAccountNotFound(false);
                    setAuthSuccess('');
                  }}
                  className={`min-h-[40px] cursor-pointer text-xs tracking-[0.16em] uppercase transition-colors ${
                    authMode === 'login'
                      ? 'bg-[#F5F5F7] text-[#090909]'
                      : 'text-[#9EA5B0] hover:text-[#F5F5F7]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('register');
                    setAuthError('');
                    setAuthAccountNotFound(false);
                    setAuthSuccess('');
                  }}
                  className={`min-h-[40px] cursor-pointer text-xs tracking-[0.16em] uppercase transition-colors ${
                    authMode === 'register'
                      ? 'bg-[#F5F5F7] text-[#090909]'
                      : 'text-[#9EA5B0] hover:text-[#F5F5F7]'
                  }`}
                >
                  Register
                </button>
              </div>

              <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
                {authMode === 'register' && (
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                      Full Name
                    </span>
                    <input
                      type="text"
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      autoComplete="name"
                      placeholder="Your full name"
                      className="min-h-[44px] w-full border border-[#34363A] bg-[#0A0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#898B91]/60 focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>
                )}

                <label className="block">
                  <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                    Email Address
                  </span>
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    autoComplete="email"
                    placeholder="you@example.com"
                    className="min-h-[44px] w-full border border-[#34363A] bg-[#0A0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#898B91]/60 focus:border-[#C8CDD6] focus:outline-none"
                  />
                </label>

                {authMode === 'register' && (
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                      Phone Number (Optional)
                    </span>
                    <input
                      type="tel"
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                      autoComplete="tel"
                      placeholder="+91 98765 43210"
                      className="min-h-[44px] w-full border border-[#34363A] bg-[#0A0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#898B91]/60 focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>
                )}

                <label className="block">
                  <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                    Password {authMode === 'register' ? '(min. 8 characters)' : ''}
                  </span>
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                    minLength={authMode === 'register' ? 8 : undefined}
                    placeholder="••••••••"
                    className="min-h-[44px] w-full border border-[#34363A] bg-[#0A0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#898B91]/60 focus:border-[#C8CDD6] focus:outline-none"
                  />
                </label>

                {authError && (
                  <div
                    role="alert"
                    className="space-y-2 border border-[#752F42] bg-[#461C28]/35 px-3.5 py-2.5 text-xs text-[#F5F5F7]"
                  >
                    <p>{authError}</p>
                    {authAccountNotFound && authMode === 'login' && (
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('register');
                          setAuthError('');
                          setAuthAccountNotFound(false);
                          setAuthSuccess('');
                        }}
                        className="cursor-pointer border-b border-[#E8EDF8]/70 pb-0.5 text-[11px] font-medium tracking-[0.1em] text-[#E8EDF8] uppercase transition-colors hover:border-[#FFFFFF] hover:text-[#FFFFFF]"
                      >
                        Go to Register
                      </button>
                    )}
                  </div>
                )}

                {authSuccess && (
                  <p
                    role="status"
                    className="border border-[#B8C4DA]/45 bg-[#161D2A]/75 px-3.5 py-2.5 text-xs text-[#E8EDF8]"
                  >
                    {authSuccess}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={authBusy}
                  className="nyx-chrome-cta mt-2 min-h-[46px] w-full cursor-pointer text-xs font-medium tracking-[0.2em] uppercase disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {authBusy
                    ? 'Please wait…'
                    : authMode === 'login'
                      ? 'Sign In'
                      : 'Create Account'}
                </button>

                <p className="pt-2 text-center text-xs text-[#9EA5B0]">
                  {authMode === 'login' ? (
                    <>
                      New customer?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('register');
                          setAuthError('');
                          setAuthAccountNotFound(false);
                          setAuthSuccess('');
                        }}
                        className="cursor-pointer border-b border-[#C8CDD6]/50 text-[#F5F5F7] transition-colors hover:border-[#FFFFFF]"
                      >
                        Register first
                      </button>
                    </>
                  ) : (
                    <>
                      Already registered?{' '}
                      <button
                        type="button"
                        onClick={() => {
                          setAuthMode('login');
                          setAuthError('');
                          setAuthAccountNotFound(false);
                          setAuthSuccess('');
                        }}
                        className="cursor-pointer border-b border-[#C8CDD6]/50 text-[#F5F5F7] transition-colors hover:border-[#FFFFFF]"
                      >
                        Sign In
                      </button>
                    </>
                  )}
                </p>
              </form>
            </div>
          </div>
        </section>

        <Footer {...footerProps} />
      </main>
    );
  }

  return (
    <main className="nyx-inner-chamber min-h-[100svh] pt-16 text-[#ECEEF4] lg:pt-[72px]">
      <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-24 sm:px-8 lg:px-12 lg:pt-14">
        {/* Top Welcome Bar */}
        <div className="mb-8 flex flex-col gap-4 border-b border-[#B8C4DA]/16 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.22em] text-[#98A8C8] uppercase">
              {isAdmin && <ShieldCheck size={13} strokeWidth={1.6} />}
              <span>{profile.tierLabel}</span>
            </p>
            <h1 className="font-display nyx-chrome-heading mt-1.5 text-3xl font-normal tracking-[0.06em] sm:text-4xl">
              Welcome, {profile.fullName || 'Member'}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            {isAdmin && (
              <button
                type="button"
                onClick={() => setAdminOpen((prev) => !prev)}
                className={`inline-flex min-h-[40px] cursor-pointer items-center gap-2 border px-4 text-xs tracking-[0.14em] uppercase transition-colors ${
                  adminOpen
                    ? 'border-[#E8EBF0] bg-[#E8EBF0] text-[#090909]'
                    : 'border-[#8EB0E8]/55 bg-[#121926] text-[#DCE6F8] hover:border-[#DCE6F8]'
                }`}
              >
                <ShieldCheck size={13} strokeWidth={1.6} />
                <span>{adminOpen ? 'Close Inventory Manager' : 'Manage Inventory'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setAdminOpen(false);
                void signOut();
              }}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 border border-[#34363A] px-4 text-xs tracking-[0.14em] text-[#C8CDD6] uppercase transition-colors hover:border-[#C8CDD6] hover:text-[#F5F5F7]"
            >
              <LogOut size={13} strokeWidth={1.5} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Verified Admin Inventory Panel (visible ONLY when DB profiles.role === 'admin') */}
        <AnimatePresence>
          {isAdmin && adminOpen && (
            <motion.section
              key="admin-inventory-panel"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="mb-10 border border-[#8EB0E8]/35 bg-[#0D111A] p-5 sm:p-7"
            >
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#B8C4DA]/16 pb-4">
                <div>
                  <p className="text-[10.5px] tracking-[0.22em] text-[#8EB0E8] uppercase">
                    Verified Admin · Live Database
                  </p>
                  <h2 className="font-display mt-1 text-xl tracking-[0.06em] text-[#F5F5F7]">
                    Inventory &amp; Pricing Control
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => void loadAdminInventory()}
                  disabled={adminLoading}
                  className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 border border-[#34363A] px-4 text-[11px] tracking-[0.14em] text-[#DCE2EE] uppercase hover:border-[#C8CDD6] disabled:opacity-50"
                >
                  <RefreshCw size={12} className={adminLoading ? 'animate-spin' : ''} />
                  <span>Refresh</span>
                </button>
              </div>

              {adminNotice && (
                <p
                  role="status"
                  className={`mb-4 border px-3.5 py-2.5 text-xs ${
                    adminNotice.ok
                      ? 'border-[#8EB0E8]/45 bg-[#152036] text-[#E6EEFF]'
                      : 'border-[#752F42] bg-[#461C28]/40 text-[#F8D8E0]'
                  }`}
                >
                  {adminNotice.text}
                </p>
              )}

              {adminLoading && adminProducts.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#9EA5B0]">Loading database inventory…</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                    <thead>
                      <tr className="border-b border-[#34363A] text-[10.5px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                        <th className="pb-3 font-normal">Product</th>
                        <th className="pb-3 font-normal">SKU</th>
                        <th className="pb-3 font-normal">Price (INR)</th>
                        <th className="pb-3 font-normal">Stock Qty</th>
                        <th className="pb-3 font-normal">Storefront Status</th>
                        <th className="pb-3 text-right font-normal">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#34363A]/55">
                      {adminProducts.map((row) => {
                        const draft = adminDrafts[row.id] || {
                          price: String(row.price),
                          stock_quantity: String(row.stock_quantity),
                        };
                        const qtyNum = Number(draft.stock_quantity);
                        const willBeInStock = Number.isFinite(qtyNum) && qtyNum > 0;
                        return (
                          <tr key={row.id}>
                            <td className="py-3 pr-3 font-medium text-[#F5F5F7]">{row.name}</td>
                            <td className="font-mono-archive py-3 pr-3 text-[#9EA5B0]">{row.sku}</td>
                            <td className="py-3 pr-3">
                              <input
                                type="number"
                                min={0}
                                value={draft.price}
                                onChange={(e) =>
                                  setAdminDrafts((prev) => ({
                                    ...prev,
                                    [row.id]: { ...draft, price: e.target.value },
                                  }))
                                }
                                className="h-9 w-24 border border-[#34363A] bg-[#08090D] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8EB0E8] focus:outline-none"
                              />
                            </td>
                            <td className="py-3 pr-3">
                              <input
                                type="number"
                                min={0}
                                value={draft.stock_quantity}
                                onChange={(e) =>
                                  setAdminDrafts((prev) => ({
                                    ...prev,
                                    [row.id]: { ...draft, stock_quantity: e.target.value },
                                  }))
                                }
                                className="h-9 w-20 border border-[#34363A] bg-[#08090D] px-2.5 text-xs text-[#F5F5F7] focus:border-[#8EB0E8] focus:outline-none"
                              />
                            </td>
                            <td className="py-3 pr-3">
                              <span
                                className={`font-mono-archive text-[10.5px] tracking-[0.12em] uppercase ${
                                  willBeInStock ? 'text-[#B5C6E6]' : 'text-[#C48296]'
                                }`}
                              >
                                {willBeInStock ? 'IN STOCK' : 'OUT OF STOCK'}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              <button
                                type="button"
                                disabled={adminSavingId === row.id}
                                onClick={() => void handleSaveAdminProduct(row.id)}
                                className="min-h-[34px] cursor-pointer border border-[#E8EBF0] bg-[#E8EBF0] px-3.5 text-[10.5px] font-medium tracking-[0.14em] text-[#090909] uppercase hover:bg-[#1E2534] hover:text-[#FFFFFF] disabled:opacity-50"
                              >
                                {adminSavingId === row.id ? 'Saving…' : 'Save'}
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </motion.section>
          )}
        </AnimatePresence>

        {/* Account Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Account Sections"
          className="no-scrollbar mb-10 flex items-center gap-1.5 overflow-x-auto border-b border-[#34363A]/65 pb-3"
        >
          {ACCOUNT_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = visibleTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTabChange(tab.id)}
                className={`inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap border px-4 text-xs tracking-[0.12em] uppercase transition-colors ${
                  active
                    ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#090909]'
                    : 'border-[#34363A] bg-[#121316] text-[#9EA5B0] hover:border-[#C8CDD6] hover:text-[#F5F5F7]'
                }`}
              >
                <Icon size={13} strokeWidth={1.6} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {/* 1. PROFILE */}
          {visibleTab === 'profile' && (
            <motion.section
              key="tab-profile"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 gap-8 lg:grid-cols-12"
            >
              <form
                onSubmit={handleSaveProfile}
                className="space-y-5 border border-[#34363A] bg-[#111215] p-6 sm:p-8 lg:col-span-7"
              >
                <h2 className="font-display text-xl tracking-[0.08em] text-[#F5F5F7]">
                  Member Profile
                </h2>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                      Full Name
                    </span>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="min-h-[44px] w-full border border-[#34363A] bg-[#0A0B0D] px-3.5 text-sm text-[#F5F5F7] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                      Email Address
                    </span>
                    <input
                      type="email"
                      value={profile.email}
                      disabled
                      className="min-h-[44px] w-full border border-[#34363A]/60 bg-[#0D0E10] px-3.5 text-sm text-[#898B91]"
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                      Phone Number
                    </span>
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="min-h-[44px] w-full border border-[#34363A] bg-[#0A0B0D] px-3.5 text-sm text-[#F5F5F7] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="submit"
                    disabled={profileBusy}
                    className="min-h-[44px] cursor-pointer border border-[#E8EBF0] bg-[#E8EBF0] px-7 text-xs font-medium tracking-[0.18em] text-[#090909] uppercase hover:bg-[#24262C] hover:text-[#F6F7F9] disabled:opacity-50"
                  >
                    {profileBusy ? 'Saving…' : 'Save Profile'}
                  </button>
                  {profileNotice && (
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs ${
                        profileNotice.ok ? 'text-[#C8CDD6]' : 'text-[#D18B9E]'
                      }`}
                    >
                      {profileNotice.ok && <Check size={14} />}
                      {profileNotice.text}
                    </span>
                  )}
                </div>
              </form>

              <aside className="space-y-4 border border-[#34363A] bg-[#111215] p-6 sm:p-8 lg:col-span-5">
                <h3 className="font-display text-lg tracking-[0.08em] text-[#F5F5F7]">
                  Account Overview
                </h3>
                <dl className="divide-y divide-[#34363A]/60 text-sm">
                  <div className="flex justify-between py-3">
                    <dt className="text-[#9EA5B0]">Account Type</dt>
                    <dd className="text-[#F5F5F7]">{profile.tierLabel}</dd>
                  </div>
                  {profile.memberSince && (
                    <div className="flex justify-between py-3">
                      <dt className="text-[#9EA5B0]">Member Since</dt>
                      <dd className="text-[#F5F5F7]">{profile.memberSince}</dd>
                    </div>
                  )}
                  <div className="flex justify-between py-3">
                    <dt className="text-[#9EA5B0]">Orders</dt>
                    <dd className="font-mono-archive text-[#F5F5F7] tabular-nums">
                      {orders.length}
                    </dd>
                  </div>
                  <div className="flex justify-between py-3">
                    <dt className="text-[#9EA5B0]">Saved Addresses</dt>
                    <dd className="font-mono-archive text-[#F5F5F7] tabular-nums">
                      {addresses.length}
                    </dd>
                  </div>
                </dl>
              </aside>
            </motion.section>
          )}

          {/* 2. SAVED ADDRESSES */}
          {visibleTab === 'addresses' && (
            <motion.section
              key="tab-addresses"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
            >
              <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-xl tracking-[0.08em] text-[#F5F5F7]">
                    Saved Addresses
                  </h2>
                  <p className="mt-1 text-xs text-[#9EA5B0]">
                    Save your delivery addresses for faster checkout.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={startNewAddress}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 border border-[#E8EBF0] bg-[#E8EBF0] px-5 text-xs font-medium tracking-[0.16em] text-[#090909] uppercase hover:bg-[#24262C] hover:text-[#F6F7F9]"
                >
                  <Plus size={14} />
                  <span>Add Address</span>
                </button>
              </div>

              {addrFormOpen && (
                <form
                  onSubmit={handleSaveAddress}
                  className="mb-8 space-y-4 border border-[#C8CDD6]/50 bg-[#121316] p-6 sm:p-7"
                >
                  <h3 className="font-display text-base tracking-[0.08em] text-[#F5F5F7]">
                    {editingAddrId ? 'Edit Address' : 'New Delivery Address'}
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <label className="block">
                      <span className="mb-1 block text-[11px] tracking-[0.14em] text-[#9EA5B0] uppercase">
                        Label
                      </span>
                      <input
                        type="text"
                        value={addrDraft.label}
                        onChange={(e) => setAddrDraft({ ...addrDraft, label: e.target.value })}
                        placeholder="Home"
                        className="min-h-[42px] w-full border border-[#34363A] bg-[#0A0B0D] px-3 text-sm text-[#F5F5F7] focus:border-[#C8CDD6] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[11px] tracking-[0.14em] text-[#9EA5B0] uppercase">
                        Full Name *
                      </span>
                      <input
                        type="text"
                        value={addrDraft.fullName}
                        onChange={(e) => setAddrDraft({ ...addrDraft, fullName: e.target.value })}
                        className="min-h-[42px] w-full border border-[#34363A] bg-[#0A0B0D] px-3 text-sm text-[#F5F5F7] focus:border-[#C8CDD6] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[11px] tracking-[0.14em] text-[#9EA5B0] uppercase">
                        Phone
                      </span>
                      <input
                        type="tel"
                        value={addrDraft.phone}
                        onChange={(e) => setAddrDraft({ ...addrDraft, phone: e.target.value })}
                        className="min-h-[42px] w-full border border-[#34363A] bg-[#0A0B0D] px-3 text-sm text-[#F5F5F7] focus:border-[#C8CDD6] focus:outline-none"
                      />
                    </label>
                    <label className="block sm:col-span-2 lg:col-span-2">
                      <span className="mb-1 block text-[11px] tracking-[0.14em] text-[#9EA5B0] uppercase">
                        Street Address *
                      </span>
                      <input
                        type="text"
                        value={addrDraft.address}
                        onChange={(e) => setAddrDraft({ ...addrDraft, address: e.target.value })}
                        className="min-h-[42px] w-full border border-[#34363A] bg-[#0A0B0D] px-3 text-sm text-[#F5F5F7] focus:border-[#C8CDD6] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[11px] tracking-[0.14em] text-[#9EA5B0] uppercase">
                        City *
                      </span>
                      <input
                        type="text"
                        value={addrDraft.city}
                        onChange={(e) => setAddrDraft({ ...addrDraft, city: e.target.value })}
                        className="min-h-[42px] w-full border border-[#34363A] bg-[#0A0B0D] px-3 text-sm text-[#F5F5F7] focus:border-[#C8CDD6] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[11px] tracking-[0.14em] text-[#9EA5B0] uppercase">
                        Postal Code *
                      </span>
                      <input
                        type="text"
                        value={addrDraft.postalCode}
                        onChange={(e) => setAddrDraft({ ...addrDraft, postalCode: e.target.value })}
                        className="min-h-[42px] w-full border border-[#34363A] bg-[#0A0B0D] px-3 text-sm text-[#F5F5F7] focus:border-[#C8CDD6] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="mb-1 block text-[11px] tracking-[0.14em] text-[#9EA5B0] uppercase">
                        Country
                      </span>
                      <input
                        type="text"
                        value={addrDraft.country}
                        onChange={(e) => setAddrDraft({ ...addrDraft, country: e.target.value })}
                        className="min-h-[42px] w-full border border-[#34363A] bg-[#0A0B0D] px-3 text-sm text-[#F5F5F7] focus:border-[#C8CDD6] focus:outline-none"
                      />
                    </label>
                    <label className="flex cursor-pointer items-center gap-2.5 self-end pb-2.5 text-xs text-[#C8CDD6]">
                      <input
                        type="checkbox"
                        checked={addrDraft.isDefault}
                        onChange={(e) =>
                          setAddrDraft({ ...addrDraft, isDefault: e.target.checked })
                        }
                        className="accent-[#E8EBF0]"
                      />
                      <span>Set as default address</span>
                    </label>
                  </div>

                  {addrError && <p className="text-xs text-[#D18B9E]">{addrError}</p>}

                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="submit"
                      className="min-h-[42px] cursor-pointer border border-[#E8EBF0] bg-[#E8EBF0] px-6 text-xs font-medium tracking-[0.16em] text-[#090909] uppercase"
                    >
                      Save Address
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddrFormOpen(false)}
                      className="min-h-[42px] cursor-pointer border border-[#34363A] px-6 text-xs tracking-[0.16em] text-[#C8CDD6] uppercase hover:border-[#C8CDD6]"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}

              {addresses.length === 0 ? (
                <div className="border border-[#34363A] bg-[#111215] px-6 py-12 text-center">
                  <p className="text-sm text-[#9EA5B0]">No saved addresses yet.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {addresses.map((addr) => (
                    <article
                      key={addr.id}
                      className={`flex flex-col justify-between border p-6 ${
                        addr.isDefault
                          ? 'border-[#C8CDD6]/75 bg-[#15171C]'
                          : 'border-[#34363A] bg-[#111215]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-display tracking-[0.08em] text-[#F5F5F7]">
                            {addr.label}
                          </span>
                          {addr.isDefault && (
                            <span className="text-[11px] tracking-[0.16em] text-[#C8CDD6] uppercase">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="mt-3 text-sm text-[#E8E4DC]">{addr.fullName}</p>
                        <p className="mt-1 text-sm text-[#9EA5B0]">{addr.address}</p>
                        <p className="text-sm text-[#9EA5B0]">
                          {addr.city}, {addr.postalCode}
                        </p>
                        <p className="text-sm text-[#9EA5B0]">{addr.country}</p>
                        {addr.phone && <p className="mt-1 text-xs text-[#898B91]">{addr.phone}</p>}
                      </div>

                      <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-[#34363A]/60 pt-4 text-xs">
                        {!addr.isDefault && (
                          <button
                            type="button"
                            onClick={() => setDefaultAddress(addr.id)}
                            className="cursor-pointer tracking-[0.12em] text-[#C8CDD6] uppercase hover:text-[#F5F5F7]"
                          >
                            Make Default
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => startEditAddress(addr)}
                          className="inline-flex cursor-pointer items-center gap-1.5 text-[#9EA5B0] hover:text-[#F5F5F7]"
                        >
                          <Pencil size={12} />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteAddress(addr.id)}
                          className="inline-flex cursor-pointer items-center gap-1.5 text-[#9EA5B0] hover:text-[#D18B9E]"
                        >
                          <Trash2 size={12} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </motion.section>
          )}

          {/* 3. REAL ORDER HISTORY */}
          {visibleTab === 'orders' && (
            <motion.section
              key="tab-orders"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="space-y-6"
            >
              <div>
                <h2 className="font-display text-xl tracking-[0.08em] text-[#F5F5F7]">
                  Order History
                </h2>
                <p className="mt-1 text-xs text-[#9EA5B0]">
                  Confirmed orders linked to your account will appear here.
                </p>
              </div>

              {orders.length === 0 ? (
                <div className="border border-[#34363A] bg-[#111215] px-6 py-14 text-center">
                  <p className="font-display text-lg text-[#F5F5F7]">No orders yet</p>
                  <p className="mt-2 text-xs text-[#9EA5B0]">
                    Once online payments are live and you place an order, it will appear here with
                    tracking updates.
                  </p>
                </div>
              ) : (
                orders.map((order) => {
                  const expanded = expandedOrderRef === order.orderRef;
                  return (
                    <article
                      key={order.orderRef}
                      className="border border-[#34363A] bg-[#111215]"
                    >
                      <div className="flex flex-col gap-4 p-6 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#9EA5B0]">
                            <span className="font-mono-archive text-[#F5F5F7]">
                              #{order.orderRef}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{order.placedAt}</span>
                            <span aria-hidden="true">·</span>
                            <span className="text-[#C8CDD6]">{order.status}</span>
                          </div>
                          <p className="mt-1.5 text-xs text-[#898B91]">
                            Tracking:{' '}
                            <span className="font-mono-archive">{order.trackingNumber}</span> ·{' '}
                            {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
                          </p>
                        </div>

                        <div className="flex items-center gap-5">
                          <span className="font-mono-archive text-base text-[#F5F5F7] tabular-nums">
                            {formatPrice(order.total)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setExpandedOrderRef(expanded ? null : order.orderRef)}
                            className="min-h-[38px] cursor-pointer border border-[#34363A] px-4 text-[11px] tracking-[0.14em] text-[#E8E4DC] uppercase transition-colors hover:border-[#C8CDD6]"
                          >
                            {expanded ? 'Hide Details' : 'View Details'}
                          </button>
                        </div>
                      </div>

                      {expanded && (
                        <div className="border-t border-[#34363A]/65 bg-[#0D0E11] px-6 py-7">
                          <div className="grid grid-cols-1 gap-6 md:grid-cols-12">
                            <ul className="space-y-3 md:col-span-7">
                              {order.items.map((item) => (
                                <li
                                  key={`${order.orderRef}-${item.productId}-${item.sku}`}
                                  className="flex items-center gap-3.5 text-sm"
                                >
                                  <div className="h-14 w-11 shrink-0 overflow-hidden border border-[#34363A] bg-[#141518]">
                                    <SafeImage
                                      src={item.image}
                                      alt={item.name}
                                      className="h-full w-full object-cover"
                                    />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="font-display truncate text-xs text-[#F5F5F7]">
                                      {item.name}
                                    </p>
                                    <p className="text-[11px] text-[#898B91]">Qty {item.quantity}</p>
                                  </div>
                                  <span className="font-mono-archive text-xs text-[#E8E4DC] tabular-nums">
                                    {formatPrice(item.lineTotal)}
                                  </span>
                                </li>
                              ))}
                            </ul>

                            <div className="space-y-1.5 text-xs md:col-span-5">
                              <p className="mb-2 text-[11px] tracking-[0.16em] text-[#898B91] uppercase">
                                Delivery Summary
                              </p>
                              <p className="text-[#E8E4DC]">{order.address}</p>
                              <p className="text-[#9EA5B0]">
                                {order.city}, {order.postalCode}, {order.country}
                              </p>
                            </div>
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      <Footer {...footerProps} />
    </main>
  );
}
