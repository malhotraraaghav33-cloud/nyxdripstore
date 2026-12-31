import {
  BarChart3,
  Bell,
  Boxes,
  CreditCard,
  ExternalLink,
  Gift,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  RefreshCw,
  ScrollText,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import type { AdminModuleTier, AdminRouteId } from '../../types/admin';

interface NavEntry {
  id: AdminRouteId;
  label: string;
  path: string;
  icon: typeof LayoutDashboard;
  tier: AdminModuleTier;
}

const NAV_GROUPS: { title: string; items: NavEntry[] }[] = [
  {
    title: 'Core',
    items: [
      { id: 'dashboard', label: 'Dashboard', path: '/admin', icon: LayoutDashboard, tier: 'live' },
      { id: 'products', label: 'Products', path: '/admin/products', icon: Package, tier: 'live' },
      { id: 'inventory', label: 'Inventory', path: '/admin/inventory', icon: Boxes, tier: 'live' },
      { id: 'orders', label: 'Orders', path: '/admin/orders', icon: ShoppingBag, tier: 'live' },
      { id: 'customers', label: 'Customers', path: '/admin/customers', icon: Users, tier: 'partial' },
    ],
  },
  {
    title: 'Growth & Loyalty',
    items: [
      { id: 'coupons', label: 'Coupons', path: '/admin/coupons', icon: Tag, tier: 'live' },
      { id: 'refer-earn', label: 'Refer & Earn', path: '/admin/refer-earn', icon: Gift, tier: 'awaiting-schema' },
      { id: 'reward-wallet', label: 'Reward Wallet', path: '/admin/reward-wallet', icon: Wallet, tier: 'awaiting-schema' },
    ],
  },
  {
    title: 'Storefront & Money',
    items: [
      { id: 'shipping', label: 'Shipping', path: '/admin/shipping', icon: Truck, tier: 'partial' },
      { id: 'homepage', label: 'Homepage Management', path: '/admin/homepage', icon: Home, tier: 'partial' },
      { id: 'payments', label: 'Payments', path: '/admin/payments', icon: CreditCard, tier: 'awaiting-schema' },
    ],
  },
  {
    title: 'Insights & System',
    items: [
      { id: 'reports', label: 'Reports', path: '/admin/reports', icon: BarChart3, tier: 'live' },
      { id: 'notifications', label: 'Notifications', path: '/admin/notifications', icon: Bell, tier: 'awaiting-schema' },
      { id: 'settings', label: 'Settings', path: '/admin/settings', icon: Settings, tier: 'partial' },
      { id: 'audit-logs', label: 'Audit Logs', path: '/admin/audit-logs', icon: ScrollText, tier: 'awaiting-schema' },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((group) => group.items);

interface AdminLayoutProps {
  activeRoute: AdminRouteId;
  onNavigate: (route: AdminRouteId, path: string) => void;
  onRefresh?: () => void;
  refreshing?: boolean;
  children: ReactNode;
}

export function AdminLayout({
  activeRoute,
  onNavigate,
  onRefresh,
  refreshing = false,
  children,
}: AdminLayoutProps) {
  const { admin, signOutAdmin } = useAdminAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileMenuOpen]);

  const handleLogout = async () => {
    setSigningOut(true);
    try {
      await signOutAdmin();
    } finally {
      setSigningOut(false);
    }
  };

  const renderTierDot = (tier: AdminModuleTier) => {
    if (tier === 'live') {
      return <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#E8EBF0]" aria-label="Live" />;
    }
    if (tier === 'partial') {
      return <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#9BA4B8]" aria-label="Partial DB" />;
    }
    return <span className="h-1.5 w-1.5 shrink-0 rounded-full border border-[#5D6678]" aria-label="Awaiting DB setup" />;
  };

  const renderNavContent = (closeAfterClick = false) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#B8C4DA]/14 px-5 py-5">
        <div>
          <p className="font-display text-xl tracking-[0.14em] text-[#F5F7FA] uppercase">
            NYXDRIP
          </p>
          <p className="mt-0.5 font-mono-archive text-[9.5px] tracking-[0.22em] text-[#9BA4B8] uppercase">
            Control Center
          </p>
        </div>
        {closeAfterClick && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#343844] text-[#C8CDD6] hover:border-[#FFFFFF]"
          >
            <X size={16} strokeWidth={1.6} />
          </button>
        )}
      </div>

      <nav aria-label="Admin Navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => (
          <div key={group.title}>
            <p className="mb-1.5 px-2.5 font-mono-archive text-[9.5px] tracking-[0.2em] text-[#6F788A] uppercase">
              {group.title}
            </p>
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeRoute === item.id;
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate(item.id, item.path);
                        if (closeAfterClick) setMobileMenuOpen(false);
                      }}
                      aria-current={active ? 'page' : undefined}
                      className={`flex min-h-[38px] w-full cursor-pointer items-center justify-between gap-2 border px-2.5 text-left text-xs tracking-[0.03em] transition-colors ${
                        active
                          ? 'border-[#C8CDD6]/55 bg-[#E8EBF0]/10 font-medium text-[#FFFFFF]'
                          : 'border-transparent text-[#9BA4B8] hover:border-[#2C313E] hover:bg-[#12151E] hover:text-[#ECEEF4]'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2.5">
                        <Icon
                          size={14}
                          strokeWidth={1.55}
                          className={active ? 'shrink-0 text-[#E8EBF0]' : 'shrink-0 text-[#6F788A]'}
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {renderTierDot(item.tier)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Subtle status legend + Verified Admin footer */}
      <div className="border-t border-[#B8C4DA]/14 p-4">
        <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-archive text-[9px] tracking-[0.1em] text-[#7E8799] uppercase">
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E8EBF0]" />
            Live
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#9BA4B8]" />
            Partial
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full border border-[#5D6678]" />
            Schema
          </span>
        </div>

        <div className="mb-3 border border-[#2C3240] bg-[#07090D] px-3 py-2.5">
          <p className="inline-flex items-center gap-1.5 font-mono-archive text-[9.5px] tracking-[0.18em] text-[#C8CDD6] uppercase">
            <ShieldCheck size={11} strokeWidth={1.7} />
            <span>Verified Admin</span>
          </p>
          <p className="mt-1 truncate text-xs font-medium text-[#F5F7FA]">
            {admin?.fullName || 'Administrator'}
          </p>
          <p className="truncate font-mono-archive text-[10px] text-[#8B94A6]">
            {admin?.email || ''}
          </p>
        </div>

        <div className="flex flex-col gap-2">
          <a
            href="/"
            className="flex min-h-[36px] items-center justify-center gap-2 border border-[#343844] px-3 text-[10.5px] tracking-[0.16em] text-[#C8CDD6] uppercase transition-colors hover:border-[#C8CDD6] hover:text-[#FFFFFF]"
          >
            <ExternalLink size={12} strokeWidth={1.6} />
            <span>Storefront</span>
          </a>
          <button
            type="button"
            disabled={signingOut}
            onClick={() => void handleLogout()}
            className="flex min-h-[36px] cursor-pointer items-center justify-center gap-2 border border-[#752F42]/70 bg-[#461C28]/25 px-3 text-[10.5px] tracking-[0.16em] text-[#F2DCE2] uppercase transition-colors hover:border-[#9E465E] hover:bg-[#461C28]/55 disabled:opacity-50"
          >
            <LogOut size={12} strokeWidth={1.6} />
            <span>{signingOut ? 'Signing Out…' : 'Sign Out'}</span>
          </button>
        </div>
      </div>
    </div>
  );

  const activeTitle = ALL_NAV_ITEMS.find((item) => item.id === activeRoute)?.label || 'Dashboard';

  return (
    <div className="flex min-h-[100svh] bg-[#07080B] text-[#ECEEF4]">
      <aside className="hidden w-[258px] shrink-0 border-r border-[#B8C4DA]/14 bg-[#0A0C10] lg:block">
        <div className="sticky top-0 h-[100svh]">{renderNavContent(false)}</div>
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation backdrop"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/75"
          />
          <aside className="relative z-10 h-full w-[min(84vw,280px)] border-r border-[#B8C4DA]/18 bg-[#0A0C10] shadow-2xl">
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex min-h-[62px] items-center justify-between gap-3 border-b border-[#B8C4DA]/14 bg-[#08090D]/95 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin navigation"
              className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-[#343844] text-[#ECEEF4] hover:border-[#C8CDD6] lg:hidden"
            >
              <Menu size={17} strokeWidth={1.6} />
            </button>
            <div className="min-w-0">
              <p className="truncate font-mono-archive text-[9.5px] tracking-[0.2em] text-[#7E8799] uppercase">
                NYXDRIPSTORE Admin
              </p>
              <p className="truncate font-display text-lg leading-tight tracking-[0.06em] text-[#F5F7FA]">
                {activeTitle}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            {onRefresh && (activeRoute === 'dashboard' || activeRoute === 'reports') && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={refreshing}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 border border-[#343844] px-3 text-[10.5px] tracking-[0.14em] text-[#DCE2EE] uppercase transition-colors hover:border-[#C8CDD6] disabled:opacity-50"
              >
                <RefreshCw size={12} strokeWidth={1.7} className={refreshing ? 'animate-spin' : ''} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            )}
            <button
              type="button"
              disabled={signingOut}
              onClick={() => void handleLogout()}
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 border border-[#343844] px-3 text-[10.5px] tracking-[0.14em] text-[#C8CDD6] uppercase hover:border-[#9E465E] hover:text-[#F5DCE2] disabled:opacity-50 lg:hidden"
            >
              <LogOut size={12} strokeWidth={1.6} />
              <span className="sr-only sm:not-sr-only">Logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 lg:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}
