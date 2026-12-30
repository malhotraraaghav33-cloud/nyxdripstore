import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  Gift,
  LogOut,
  MapPin,
  Package,
  Pencil,
  Plus,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { AdminDashboard } from './AdminDashboard';
import { useDemoCustomer } from '../context/DemoCustomerContext';
import { formatPrice } from '../data/inventory';
import type { AccessoryCategoryId, AccountTab, PolicyTab, SavedAddress } from '../types/store';
import { Footer } from './Footer';
import { SafeImage } from './SafeImage';
import { TiltCard3D } from './TiltCard3D';

interface AccountPageProps {
  activeTab: AccountTab;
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
  { id: 'orders', label: 'Orders & Tracking', icon: Package },
  { id: 'refer', label: 'Refer & Earn', icon: Gift },
  { id: 'wallet', label: 'Reward Wallet', icon: Wallet },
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
  onTabChange,
  onGoHome,
  onGoCatalogue,
  onGoCart,
  onGoAbout,
  onGoContact,
  onGoPolicies,
}: AccountPageProps) {
  const {
    isSignedIn,
    isLoading,
    isAdmin,
    profile,
    addresses,
    orders,
    rewardBalance,
    rewardLedger,
    referralCount,
    signInDemo,
    registerDemo,
    signOutDemo,
    updateProfile,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    redeemSampleReward,
  } = useDemoCustomer();

  // Auth form state
  const [showAdminPanel, setShowAdminPanel] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Profile form state
  const [editName, setEditName] = useState(profile.fullName);
  const [editPhone, setEditPhone] = useState(profile.phone);
  const [profileSaved, setProfileSaved] = useState(false);

  // Address form state
  const [addrFormOpen, setAddrFormOpen] = useState(false);
  const [editingAddrId, setEditingAddrId] = useState<string | null>(null);
  const [addrDraft, setAddrDraft] = useState<Omit<SavedAddress, 'id'>>(EMPTY_ADDR);
  const [addrError, setAddrError] = useState('');

  // Orders expand state
  const [expandedOrderRef, setExpandedOrderRef] = useState<string | null>(orders[0]?.orderRef || null);

  // Refer & Earn state
  const [copiedKey, setCopiedKey] = useState<'code' | 'link' | null>(null);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteMessage, setInviteMessage] = useState('');

  // Reward wallet state
  const [walletNotice, setWalletNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const shareUrl = profile.referralCode ? `https://nyxdrip.store/ref/${profile.referralCode}` : ''; 

  useEffect(() => { setEditName(profile.fullName); setEditPhone(profile.phone); }, [profile.fullName, profile.phone]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthError('Please enter your email address and password to continue.');
      return;
    }
    if (authMode === 'register' && !authName.trim()) {
      setAuthError('Please enter your full name to create an account.');
      return;
    }
    setAuthError('');
    try {
      if (authMode === 'register') {
        await registerDemo(authName, authEmail, authPhone, authPassword);
        setEditName(authName.trim());
        setEditPhone(authPhone.trim());
      } else {
        await signInDemo(authEmail, authPassword);
      }
      setAuthPassword('');
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Unable to authenticate. Please try again.');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    try {
      await updateProfile({ fullName: editName.trim(), phone: editPhone.trim() });
      setProfileSaved(true);
      window.setTimeout(() => setProfileSaved(false), 2400);
    } catch (error) {
      setAuthError(error instanceof Error ? error.message : 'Could not save profile.');
    }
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

  const handleSaveAddress = async (e: React.FormEvent) => {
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
    try {
      if (editingAddrId) await updateAddress(editingAddrId, addrDraft);
      else await addAddress(addrDraft);
      setAddrFormOpen(false);
      setEditingAddrId(null);
    } catch (error) {
      setAddrError(error instanceof Error ? error.message : 'Could not save address.');
    }
  };

  const handleCopy = (value: string, kind: 'code' | 'link') => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedKey(kind);
    window.setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !inviteEmail.includes('@')) {
      setInviteMessage('Enter a valid email address to send a referral invite.');
      return;
    }
    setInviteMessage(`Invite prepared for ${inviteEmail.trim()}.`);
    setInviteEmail('');
  };

  const handleRedeem = (amount: number, label: string) => {
    const res = redeemSampleReward(amount, label);
    setWalletNotice({ ok: res.ok, text: res.message });
    window.setTimeout(() => setWalletNotice(null), 4000);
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

  // Wait for the persisted Supabase session to resolve before showing the login screen.
  if (isLoading) return <main className="nyx-inner-chamber min-h-[70vh] grid place-items-center text-[#ECEEF4]">Loading account…</main>;

  if (isSignedIn && showAdminPanel) return <AdminDashboard onBack={() => setShowAdminPanel(false)} />;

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
                    Track Orders, Addresses &amp; Member Rewards
                  </h2>
                  <p className="mt-3 max-w-md text-xs leading-relaxed text-[#A8B2C6]">
                    Sign in with your email to manage orders, saved addresses, and rewards.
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

              {/* Login / Register Toggle */}
              <div className="mt-6 grid grid-cols-2 border border-[#34363A] bg-[#0A0B0D]">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setAuthError('');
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

              <p className="mt-3 text-xs leading-relaxed text-[#9EA5B0]">{authMode === 'login' ? 'New to NYXDRIP? Register first to create your account.' : 'Already registered? Switch to Sign In.'}</p>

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
                      placeholder="+1 212 555 0184"
                      className="min-h-[44px] w-full border border-[#34363A] bg-[#0A0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#898B91]/60 focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>
                )}

                <label className="block">
                  <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                    Password
                  </span>
                  <input
                    type="password"
                    value={authPassword}
                    onChange={(e) => setAuthPassword(e.target.value)}
                    placeholder="••••••••"
                    className="min-h-[44px] w-full border border-[#34363A] bg-[#0A0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#898B91]/60 focus:border-[#C8CDD6] focus:outline-none"
                  />
                </label>

                {authError && (
                  <p role="alert" className="border border-[#752F42] bg-[#461C28]/35 px-3.5 py-2.5 text-xs text-[#F5F5F7]">
                    {authError}
                  </p>
                )}

                <button
                  type="submit"
                  className="nyx-chrome-cta mt-2 min-h-[46px] w-full cursor-pointer text-xs font-medium tracking-[0.2em] uppercase"
                >
                  {authMode === 'login' ? 'Sign In' : 'Create Account'}
                </button>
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
            <p className="text-[11px] tracking-[0.22em] text-[#98A8C8] uppercase">
              {isAdmin ? 'Administrator' : profile.tierLabel}
            </p>
            <h1 className="font-display nyx-chrome-heading mt-1.5 text-3xl font-normal tracking-[0.06em] sm:text-4xl">
              Welcome, {profile.fullName}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && <button type="button" onClick={() => setShowAdminPanel(true)} className="min-h-[40px] border border-[#C8CDD6]/60 px-4 text-xs tracking-[0.14em] text-[#E8E4DC] uppercase hover:border-[#F5F5F7]">Store Admin</button>}
            <button
              type="button"
              onClick={() => { void signOutDemo().catch((error) => setAuthError(error instanceof Error ? error.message : 'Sign out failed.')); }}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 self-start border border-[#34363A] px-4 text-xs tracking-[0.14em] text-[#C8CDD6] uppercase transition-colors hover:border-[#C8CDD6] hover:text-[#F5F5F7] sm:self-auto"
            >
              <LogOut size={13} strokeWidth={1.5} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* Account Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Account Sections"
          className="no-scrollbar mb-10 flex items-center gap-1.5 overflow-x-auto border-b border-[#34363A]/65 pb-3"
        >
          {ACCOUNT_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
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
          {activeTab === 'profile' && (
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
                      placeholder="+1 212 555 0184"
                      className="min-h-[44px] w-full border border-[#34363A] bg-[#0A0B0D] px-3.5 text-sm text-[#F5F5F7] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    type="submit"
                    className="min-h-[44px] cursor-pointer border border-[#E8EBF0] bg-[#E8EBF0] px-7 text-xs font-medium tracking-[0.18em] text-[#090909] uppercase hover:bg-[#24262C] hover:text-[#F6F7F9]"
                  >
                    Save Profile
                  </button>
                  {profileSaved && (
                    <span className="inline-flex items-center gap-1.5 text-xs text-[#C8CDD6]">
                      <Check size={14} /> Updated in current browser session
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
                    <dt className="text-[#9EA5B0]">Member Since</dt>
                    <dd className="text-[#F5F5F7]">{profile.memberSince}</dd>
                  </div>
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
                  <div className="flex justify-between py-3">
                    <dt className="text-[#9EA5B0]">Reward Wallet (Demo)</dt>
                    <dd className="font-mono-archive text-[#F5F5F7] tabular-nums">
                      {formatPrice(rewardBalance)}
                    </dd>
                  </div>
                </dl>
                <p className="pt-2 text-[11px] leading-relaxed text-[#898B91]">
                  Changes apply to your current session.
                </p>
              </aside>
            </motion.section>
          )}

          {/* 2. SAVED ADDRESSES */}
          {activeTab === 'addresses' && (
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
                    Available for quick selection during demo checkout (session-only state).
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
                        placeholder="Home Studio"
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
                          onClick={() => { void setDefaultAddress(addr.id).catch((error) => setAddrError(error instanceof Error ? error.message : 'Could not update default address.')); }}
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
                        onClick={() => { void deleteAddress(addr.id).catch((error) => setAddrError(error instanceof Error ? error.message : 'Could not remove address.')); }}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-[#9EA5B0] hover:text-[#D18B9E]"
                      >
                        <Trash2 size={12} />
                        <span>Remove</span>
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            </motion.section>
          )}

          {/* 3. ORDER HISTORY & TRACKING */}
          {activeTab === 'orders' && (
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
                  Order History &amp; Shipment Tracking
                </h2>
                <p className="mt-1 text-xs text-[#9EA5B0]">
                  Includes sample demo orders and any order simulated during this session.
                </p>
              </div>

              {orders.map((order) => {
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
                          Tracking: <span className="font-mono-archive">{order.trackingNumber}</span>{' '}
                          · {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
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
                          {expanded ? 'Hide Tracking' : 'Track Order'}
                        </button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="border-t border-[#34363A]/65 bg-[#0D0E11] px-6 py-7">
                        {/* Step-by-step tracking timeline */}
                        <div className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-5">
                          {order.trackingSteps.map((step, i) => (
                            <div
                              key={step.label}
                              className="flex items-start gap-3 md:flex-col md:gap-2"
                            >
                              <div className="flex items-center gap-2 md:w-full">
                                <span
                                  className={`flex h-6 w-6 shrink-0 items-center justify-center border text-[10px] ${
                                    step.completed
                                      ? 'border-[#E8EBF0] bg-[#E8EBF0] text-[#090909]'
                                      : step.current
                                        ? 'border-[#C8CDD6] bg-[#1E2026] text-[#F5F5F7]'
                                        : 'border-[#34363A] text-[#898B91]'
                                  }`}
                                >
                                  {step.completed ? <Check size={12} strokeWidth={2.2} /> : i + 1}
                                </span>
                                {i < order.trackingSteps.length - 1 && (
                                  <span
                                    aria-hidden="true"
                                    className={`hidden h-[1px] flex-1 md:block ${
                                      step.completed ? 'bg-[#C8CDD6]' : 'bg-[#34363A]'
                                    }`}
                                  />
                                )}
                              </div>
                              <div>
                                <p
                                  className={`text-xs ${
                                    step.completed || step.current
                                      ? 'text-[#F5F5F7]'
                                      : 'text-[#898B91]'
                                  }`}
                                >
                                  {step.label}
                                </p>
                                <p className="mt-0.5 text-[11px] text-[#898B91]">{step.date}</p>
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="grid grid-cols-1 gap-6 border-t border-[#34363A]/55 pt-6 md:grid-cols-12">
                          <ul className="space-y-3 md:col-span-7">
                            {order.items.map((item) => (
                              <li
                                key={`${order.orderRef}-${item.productId}-${item.variant}`}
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
                                  <p className="text-[11px] text-[#898B91]">
                                    Qty {item.quantity}
                                  </p>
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
                            {order.couponDiscount > 0 && (
                              <p className="pt-2 text-[#C8CDD6]">
                                Coupon {order.couponCode}: -{formatPrice(order.couponDiscount)}
                              </p>
                            )}
                            {order.referralDiscount > 0 && (
                              <p className="text-[#C8CDD6]">
                                Referral credit: -{formatPrice(order.referralDiscount)}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}
            </motion.section>
          )}

          {/* 4. REFER & EARN */}
          {activeTab === 'refer' && (
            <motion.section
              key="tab-refer"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 gap-8 lg:grid-cols-12"
            >
              <div className="space-y-6 border border-[#34363A] bg-[#111215] p-6 sm:p-8 lg:col-span-7">
                <div>
                  <p className="text-[11px] tracking-[0.22em] text-[#9EA5B0] uppercase">
                    Refer &amp; Earn · Demo Program
                  </p>
                  <h2 className="font-display mt-2 text-2xl font-normal tracking-[0.05em] text-[#F5F5F7]">
                    Give $25, Earn $25 Wallet Credit
                  </h2>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#9EA5B0]">
                    Share your referral code with friends. Apply{' '}
                    <span className="font-mono-archive text-[#F5F5F7]">{profile.referralCode}</span>{' '}
                    inside the Shopping Bag to apply the referral credit.
                  </p>
                </div>

                {/* Referral Code & Link Copy */}
                <div className="space-y-3 border-y border-[#34363A]/65 py-6">
                  <div>
                    <p className="mb-1.5 text-[11px] tracking-[0.16em] text-[#898B91] uppercase">
                      Your Referral Code
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="font-mono-archive inline-flex min-h-[44px] flex-1 items-center border border-[#34363A] bg-[#0A0B0D] px-4 text-sm tracking-[0.14em] text-[#F5F5F7]">
                        {profile.referralCode}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(profile.referralCode, 'code')}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[#E8EBF0] bg-[#E8EBF0] px-5 text-xs font-medium tracking-[0.14em] text-[#090909] uppercase"
                      >
                        {copiedKey === 'code' ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copiedKey === 'code' ? 'Copied' : 'Copy'}</span>
                      </button>
                    </div>
                  </div>

                  <div>
                    <p className="mb-1.5 text-[11px] tracking-[0.16em] text-[#898B91] uppercase">
                      Shareable Invite Link
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <span className="font-mono-archive inline-flex min-h-[44px] flex-1 items-center truncate border border-[#34363A] bg-[#0A0B0D] px-4 text-xs text-[#9EA5B0]">
                        {shareUrl}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(shareUrl, 'link')}
                        className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 border border-[#34363A] px-5 text-xs tracking-[0.14em] text-[#E8E4DC] uppercase hover:border-[#C8CDD6]"
                      >
                        {copiedKey === 'link' ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copiedKey === 'link' ? 'Copied' : 'Copy Link'}</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Email Invite Form */}
                <form onSubmit={handleInviteSubmit} className="space-y-3">
                  <label className="block text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                    Invite by Email
                  </label>
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      type="email"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      placeholder="friend@example.com"
                      className="min-h-[44px] flex-1 border border-[#34363A] bg-[#0A0B0D] px-3.5 text-sm text-[#F5F5F7] placeholder:text-[#898B91]/60 focus:border-[#C8CDD6] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] cursor-pointer border border-[#34363A] bg-[#1C1E23] px-6 text-xs tracking-[0.16em] text-[#F5F5F7] uppercase hover:border-[#C8CDD6]"
                    >
                      Send Invite
                    </button>
                  </div>
                  {inviteMessage && <p className="text-xs text-[#C8CDD6]">{inviteMessage}</p>}
                </form>
              </div>

              <aside className="space-y-5 border border-[#34363A] bg-[#111215] p-6 sm:p-8 lg:col-span-5">
                <h3 className="font-display text-lg tracking-[0.08em] text-[#F5F5F7]">
                  Referral Summary (Demo)
                </h3>
                <dl className="divide-y divide-[#34363A]/60 text-sm">
                  <div className="flex justify-between py-3.5">
                    <dt className="text-[#9EA5B0]">Friends Invited (Sample)</dt>
                    <dd className="font-mono-archive text-[#F5F5F7] tabular-nums">
                      {referralCount}
                    </dd>
                  </div>
                  <div className="flex justify-between py-3.5">
                    <dt className="text-[#9EA5B0]">Credits Earned</dt>
                    <dd className="font-mono-archive text-[#F5F5F7] tabular-nums">
                      {formatPrice(referralCount * 25)}
                    </dd>
                  </div>
                  <div className="flex justify-between py-3.5">
                    <dt className="text-[#9EA5B0]">Active Status</dt>
                    <dd className="text-[#C8CDD6]">Simulated UI Only</dd>
                  </div>
                </dl>
                <p className="text-[11px] leading-relaxed text-[#898B91]">
                  Referral stats and payouts are placeholder demonstration figures and are not
                  connected to a live rewards database.
                </p>
              </aside>
            </motion.section>
          )}

          {/* 5. REWARD WALLET */}
          {activeTab === 'wallet' && (
            <motion.section
              key="tab-wallet"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22 }}
              className="grid grid-cols-1 gap-8 lg:grid-cols-12"
            >
              <div className="space-y-6 lg:col-span-5">
                <div className="border border-[#34363A] bg-[#111215] p-7">
                  <p className="text-[11px] tracking-[0.22em] text-[#9EA5B0] uppercase">
                    Demo Wallet Balance
                  </p>
                  <p className="font-mono-archive mt-3 text-4xl text-[#F5F5F7] tabular-nums">
                    {formatPrice(rewardBalance)}
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-[#898B91]">
                    Sample balance for UI evaluation only — rewards are not actually saved or
                    redeemable for real currency.
                  </p>

                  <div className="mt-7 space-y-2.5 border-t border-[#34363A]/65 pt-5">
                    <p className="text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                      Voucher Redemption
                    </p>
                    <button
                      type="button"
                      onClick={() => handleRedeem(25, '$25 Archive Voucher')}
                      className="flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-[#34363A] bg-[#0A0B0D] px-4 text-xs text-[#E8E4DC] transition-colors hover:border-[#C8CDD6]"
                    >
                      <span>Redeem $25 Voucher</span>
                      <span className="font-mono-archive text-[#9EA5B0]">-$25</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRedeem(50, '$50 Archive Voucher')}
                      className="flex min-h-[44px] w-full cursor-pointer items-center justify-between border border-[#34363A] bg-[#0A0B0D] px-4 text-xs text-[#E8E4DC] transition-colors hover:border-[#C8CDD6]"
                    >
                      <span>Redeem $50 Voucher</span>
                      <span className="font-mono-archive text-[#9EA5B0]">-$50</span>
                    </button>
                  </div>

                  {walletNotice && (
                    <p
                      className={`mt-4 border px-3.5 py-2.5 text-xs ${
                        walletNotice.ok
                          ? 'border-[#C8CDD6]/50 bg-[#1B1D22] text-[#F5F5F7]'
                          : 'border-[#752F42] bg-[#461C28]/35 text-[#F5F5F7]'
                      }`}
                    >
                      {walletNotice.text}
                    </p>
                  )}
                </div>
              </div>

              <div className="border border-[#34363A] bg-[#111215] p-6 sm:p-8 lg:col-span-7">
                <h2 className="font-display mb-5 text-lg tracking-[0.08em] text-[#F5F5F7]">
                  Reward Ledger (Sample)
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[420px] border-collapse text-left text-sm">
                    <thead>
                      <tr className="border-b border-[#34363A]/75 text-[11px] tracking-[0.16em] text-[#898B91] uppercase">
                        <th className="pb-3 font-normal">Entry</th>
                        <th className="pb-3 font-normal">Date</th>
                        <th className="pb-3 text-right font-normal">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#34363A]/55">
                      {rewardLedger.map((entry) => (
                        <tr key={entry.id}>
                          <td className="py-4 pr-4 text-[#E8E4DC]">{entry.title}</td>
                          <td className="py-4 pr-4 text-xs text-[#9EA5B0]">{entry.date}</td>
                          <td
                            className={`font-mono-archive py-4 text-right tabular-nums ${
                              entry.type === 'credit' ? 'text-[#E8EBF0]' : 'text-[#9EA5B0]'
                            }`}
                          >
                            {entry.amount > 0 ? `+${formatPrice(entry.amount)}` : `-${formatPrice(Math.abs(entry.amount))}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      <Footer {...footerProps} />
    </main>
  );
}
