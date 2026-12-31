import { useCallback, useEffect, useState } from 'react';
import { AdminAuthProvider, useAdminAuth } from '../../context/AdminAuthContext';
import { ADMIN_MODULE_CATALOG, fetchAdminDashboardSnapshot } from '../../lib/adminService';
import type { AdminDashboardSnapshot, AdminRouteId } from '../../types/admin';
import { AdminCouponsPage } from './AdminCouponsPage';
import { AdminCustomersPage } from './AdminCustomersPage';
import { AdminDashboardOverview } from './AdminDashboardOverview';
import { AdminInventoryPage } from './AdminInventoryPage';
import { AdminLayout } from './AdminLayout';
import { AdminLoginPage } from './AdminLoginPage';
import { AdminOrdersPage } from './AdminOrdersPage';
import { AdminPlannedModulePage } from './AdminPlannedModulePage';
import { AdminProductsPage } from './AdminProductsPage';
import { AdminReportsPage } from './AdminReportsPage';

function normalizeAdminPath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, '');
  return clean || '/';
}

function parseAdminRoute(pathname: string): { isLogin: boolean; route: AdminRouteId } {
  const normalized = normalizeAdminPath(pathname);
  if (normalized === '/admin/login') {
    return { isLogin: true, route: 'dashboard' };
  }
  const match = ADMIN_MODULE_CATALOG.find((m) => m.path === normalized);
  if (match) {
    return { isLogin: false, route: match.id };
  }
  return { isLogin: false, route: 'dashboard' };
}

function AdminRouter() {
  const { checking, isAuthorizedAdmin, admin } = useAdminAuth();
  const [pathname, setPathname] = useState<string>(() => normalizeAdminPath(window.location.pathname));
  const [snapshot, setSnapshot] = useState<AdminDashboardSnapshot | null>(null);
  const [loadingSnapshot, setLoadingSnapshot] = useState(false);

  const parsed = parseAdminRoute(pathname);

  const replacePath = useCallback((nextPath: string) => {
    const clean = normalizeAdminPath(nextPath);
    if (normalizeAdminPath(window.location.pathname) !== clean) {
      window.history.replaceState({}, '', clean);
    }
    setPathname(clean);
  }, []);

  const pushPath = useCallback((nextPath: string) => {
    const clean = normalizeAdminPath(nextPath);
    if (normalizeAdminPath(window.location.pathname) !== clean) {
      window.history.pushState({}, '', clean);
    }
    setPathname(clean);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setPathname(normalizeAdminPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  // Strict fail-closed guard: unauthenticated/non-admin users always redirect to /admin/login
  useEffect(() => {
    if (checking) return;
    if (!isAuthorizedAdmin && !parsed.isLogin) {
      setSnapshot(null);
      replacePath('/admin/login');
    } else if (isAuthorizedAdmin && parsed.isLogin) {
      replacePath('/admin');
    }
  }, [checking, isAuthorizedAdmin, parsed.isLogin, replacePath]);

  const loadDashboard = useCallback(async () => {
    if (!isAuthorizedAdmin) return;
    setLoadingSnapshot(true);
    try {
      const next = await fetchAdminDashboardSnapshot();
      setSnapshot(next);
    } finally {
      setLoadingSnapshot(false);
    }
  }, [isAuthorizedAdmin]);

  useEffect(() => {
    if (checking || !isAuthorizedAdmin || parsed.isLogin) return;
    if (
      parsed.route === 'dashboard' ||
      parsed.route === 'reports' ||
      parsed.route === 'payments'
    ) {
      void loadDashboard();
    }
  }, [checking, isAuthorizedAdmin, parsed.isLogin, parsed.route, loadDashboard]);

  if (checking) {
    return (
      <div className="flex min-h-[100svh] items-center justify-center bg-[#07080B] px-5 text-[#ECEEF4]">
        <p className="font-mono-archive text-xs tracking-[0.22em] text-[#9BA4B8] uppercase">
          Verifying Administrator Session…
        </p>
      </div>
    );
  }

  if (!isAuthorizedAdmin) {
    return (
      <AdminLoginPage
        onLoginSuccess={() => {
          replacePath('/admin');
        }}
      />
    );
  }

  const activeModule =
    parsed.route !== 'dashboard'
      ? ADMIN_MODULE_CATALOG.find((m) => m.id === parsed.route) || null
      : null;

  const renderContent = () => {
    switch (parsed.route) {
      case 'dashboard':
        return (
          <AdminDashboardOverview
            snapshot={snapshot}
            loading={loadingSnapshot}
            onNavigateModule={(_route, path) => pushPath(path)}
            verifiedRpc={Boolean(admin?.rpcVerified)}
          />
        );
      case 'products':
        return <AdminProductsPage />;
      case 'inventory':
        return <AdminInventoryPage />;
      case 'orders':
        return <AdminOrdersPage />;
      case 'customers':
        return <AdminCustomersPage />;
      case 'coupons':
        return <AdminCouponsPage />;
      case 'reports':
        return (
          <AdminReportsPage
            snapshot={snapshot}
            loading={loadingSnapshot}
            onRefresh={() => void loadDashboard()}
          />
        );
      default:
        return activeModule ? (
          <AdminPlannedModulePage
            module={activeModule}
            snapshot={snapshot}
            onNavigate={(_route, path) => pushPath(path)}
          />
        ) : (
          <AdminDashboardOverview
            snapshot={snapshot}
            loading={loadingSnapshot}
            onNavigateModule={(_route, path) => pushPath(path)}
            verifiedRpc={Boolean(admin?.rpcVerified)}
          />
        );
    }
  };

  return (
    <AdminLayout
      activeRoute={parsed.route}
      onNavigate={(_route, path) => pushPath(path)}
      onRefresh={() => void loadDashboard()}
      refreshing={loadingSnapshot}
    >
      {renderContent()}
    </AdminLayout>
  );
}

export function AdminApp() {
  return (
    <AdminAuthProvider>
      <AdminRouter />
    </AdminAuthProvider>
  );
}
