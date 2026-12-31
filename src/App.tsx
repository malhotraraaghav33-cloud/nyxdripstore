import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { AccountPage } from './components/AccountPage';
import { CartDrawer } from './components/CartDrawer';
import { CartPage } from './components/CartPage';
import { CataloguePage } from './components/CataloguePage';
import { CheckoutPage } from './components/CheckoutPage';
import { HomePage } from './components/HomePage';
import { AboutPage, ContactPage, PoliciesPage } from './components/InfoPages';
import { InnerAnnouncementBar } from './components/InnerAnnouncementBar';
import { LoadingScreen } from './components/LoadingScreen';
import { Navbar } from './components/Navbar';
import { ProductDetailPage } from './components/ProductDetailPage';
import { SearchOverlay } from './components/SearchOverlay';
import { AuthProvider } from './context/AuthContext';
import { CartProvider, useCart } from './context/CartContext';
import { ProductsProvider, useProducts } from './context/ProductsContext';
import type {
  AccessoryCategoryId,
  AccountTab,
  AppView,
  CollectionFilter,
  PolicyTab,
  Product,
} from './types/store';

const LazyAdminApp = lazy(() =>
  import('./components/admin/AdminApp').then((mod) => ({ default: mod.AdminApp })),
);

function isAdminPathname(pathname: string): boolean {
  return pathname === '/admin' || pathname.startsWith('/admin/');
}

function CartToast() {
  const { notice, dismissNotice, openDrawer } = useCart();

  return (
    <AnimatePresence>
      {notice && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed right-4 bottom-4 left-4 z-50 mx-auto flex max-w-sm items-center justify-between gap-4 border border-[#34363A] bg-[#19191B] px-4 py-3 text-xs text-[#E8E4DC] shadow-[0_18px_48px_rgba(0,0,0,0.85)] sm:right-6 sm:bottom-6 sm:left-auto"
          role="status"
          aria-live="polite"
        >
          <span className="truncate">{notice}</span>
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => {
                dismissNotice();
                openDrawer();
              }}
              className="cursor-pointer border-b border-[#C8CDD6] pb-0.5 text-[11px] tracking-[0.14em] text-[#E8E4DC] transition-colors hover:border-[#F5F5F7]"
            >
              View Bag
            </button>
            <button
              type="button"
              onClick={dismissNotice}
              aria-label="Dismiss notification"
              className="cursor-pointer text-[#898B91] transition-colors hover:text-[#E8E4DC]"
            >
              ×
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

const VALID_CATEGORIES = new Set<AccessoryCategoryId>([
  'all',
  'necklaces',
  'cross-pendants',
  'bracelets',
  'rings',
  'earrings',
  'glasses',
  'wallets',
  'caps',
  'other-accessories',
]);

const VALID_COLLECTIONS = new Set<CollectionFilter>([
  'all',
  'featured',
  'best-sellers',
  'new-arrivals',
]);

const VALID_POLICY_TABS = new Set<PolicyTab>(['shipping', 'returns', 'privacy', 'terms']);

function parseHashRoute(catalog: Product[]): {
  view: AppView;
  product: Product | null;
  category: AccessoryCategoryId;
  collection: CollectionFilter;
  accountTab: AccountTab;
  policyTab: PolicyTab;
} {
  const hash = window.location.hash;
  if (hash.startsWith('#product/')) {
    const slug = hash.replace('#product/', '');
    const found = catalog.find((p) => p.slug === slug) || null;
    if (found) {
      return {
        view: 'product',
        product: found,
        category: found.category,
        collection: 'all',
        accountTab: 'profile',
        policyTab: 'shipping',
      };
    }
  }
  if (hash === '#cart') {
    return { view: 'cart', product: null, category: 'all', collection: 'all', accountTab: 'profile', policyTab: 'shipping' };
  }
  if (hash === '#checkout') {
    return { view: 'checkout', product: null, category: 'all', collection: 'all', accountTab: 'profile', policyTab: 'shipping' };
  }
  if (hash === '#about') {
    return { view: 'about', product: null, category: 'all', collection: 'all', accountTab: 'profile', policyTab: 'shipping' };
  }
  if (hash === '#contact') {
    return { view: 'contact', product: null, category: 'all', collection: 'all', accountTab: 'profile', policyTab: 'shipping' };
  }
  if (hash.startsWith('#policies')) {
    const sub = hash.replace('#policies/', '').replace('#policies', '') as PolicyTab;
    return {
      view: 'policies',
      product: null,
      category: 'all',
      collection: 'all',
      accountTab: 'profile',
      policyTab: VALID_POLICY_TABS.has(sub) ? sub : 'shipping',
    };
  }
  if (
    hash === '#account' ||
    hash === '#login' ||
    hash === '#register' ||
    hash === '#addresses' ||
    hash === '#orders' ||
    hash === '#refer' ||
    hash === '#wallet'
  ) {
    const tabMap: Record<string, AccountTab> = {
      '#addresses': 'addresses',
      '#orders': 'orders',
      '#refer': 'refer',
      '#wallet': 'wallet',
    };
    return {
      view: 'account',
      product: null,
      category: 'all',
      collection: 'all',
      accountTab: tabMap[hash] || 'profile',
      policyTab: 'shipping',
    };
  }
  if (hash.startsWith('#catalogue/')) {
    const segment = hash.replace('#catalogue/', '');
    if (VALID_COLLECTIONS.has(segment as CollectionFilter)) {
      return {
        view: 'catalogue',
        product: null,
        category: 'all',
        collection: segment as CollectionFilter,
        accountTab: 'profile',
        policyTab: 'shipping',
      };
    }
    const category = VALID_CATEGORIES.has(segment as AccessoryCategoryId)
      ? (segment as AccessoryCategoryId)
      : 'all';
    return {
      view: 'catalogue',
      product: null,
      category,
      collection: 'all',
      accountTab: 'profile',
      policyTab: 'shipping',
    };
  }
  if (hash === '#catalogue' || hash === '#accessories') {
    return { view: 'catalogue', product: null, category: 'all', collection: 'all', accountTab: 'profile', policyTab: 'shipping' };
  }
  return { view: 'home', product: null, category: 'all', collection: 'all', accountTab: 'profile', policyTab: 'shipping' };
}

function Storefront() {
  const { products } = useProducts();
  const [loaded, setLoaded] = useState(false);
  const initialRoute = parseHashRoute(products);
  const [route, setRoute] = useState<{ view: AppView; product: Product | null }>({
    view: initialRoute.view,
    product: initialRoute.product,
  });
  const [activeCategory, setActiveCategory] = useState<AccessoryCategoryId>(initialRoute.category);
  const [activeCollection, setActiveCollection] = useState<CollectionFilter>(initialRoute.collection);
  const [accountTab, setAccountTab] = useState<AccountTab>(initialRoute.accountTab);
  const [accountAuthMode, setAccountAuthMode] = useState<'login' | 'register'>(() =>
    window.location.hash === '#register' ? 'register' : 'login',
  );
  const [policyTab, setPolicyTab] = useState<PolicyTab>(initialRoute.policyTab);
  const [searchOpen, setSearchOpen] = useState(false);
  const [portalFlash, setPortalFlash] = useState(false);

  // Keep active product view synchronized if live DB updates price or availability
  useEffect(() => {
    setRoute((prev) => {
      if (prev.view !== 'product' || !prev.product) return prev;
      const latest = products.find(
        (p) => p.id === prev.product!.id || p.slug === prev.product!.slug,
      );
      if (!latest || latest === prev.product) return prev;
      return { ...prev, product: latest };
    });
  }, [products]);

  const handleLoadComplete = useCallback(() => {
    setLoaded(true);
  }, []);

  useEffect(() => {
    const onHistoryChange = () => {
      const parsed = parseHashRoute(products);
      setRoute({ view: parsed.view, product: parsed.product });
      setActiveCategory(parsed.category);
      setActiveCollection(parsed.collection);
      setAccountTab(parsed.accountTab);
      setAccountAuthMode(window.location.hash === '#register' ? 'register' : 'login');
      setPolicyTab(parsed.policyTab);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };

    window.addEventListener('popstate', onHistoryChange);
    window.addEventListener('hashchange', onHistoryChange);
    return () => {
      window.removeEventListener('popstate', onHistoryChange);
      window.removeEventListener('hashchange', onHistoryChange);
    };
  }, [products]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!portalFlash) return;
    const t = window.setTimeout(() => setPortalFlash(false), 680);
    return () => window.clearTimeout(t);
  }, [portalFlash]);

  const navigate = useCallback((view: AppView, hash: string, product: Product | null = null) => {
    setRoute({ view, product });
    if (hash) {
      if (window.location.hash !== hash) {
        window.history.pushState({ view }, '', hash);
      }
    } else if (window.location.hash) {
      window.history.pushState({ view }, '', window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleGoHome = useCallback(() => navigate('home', ''), [navigate]);

  const handleGoCatalogue = useCallback(
    (category: AccessoryCategoryId = 'all', viaZoom = false, collection: CollectionFilter = 'all') => {
      setActiveCategory(category);
      setActiveCollection(collection);
      if (viaZoom) {
        setPortalFlash(true);
      }
      const hash =
        collection !== 'all'
          ? `#catalogue/${collection}`
          : category === 'all'
            ? '#catalogue'
            : `#catalogue/${category}`;
      navigate('catalogue', hash);
    },
    [navigate],
  );

  const handleCategoryChange = useCallback((category: AccessoryCategoryId) => {
    setActiveCategory(category);
    setActiveCollection('all');
    const nextHash = category === 'all' ? '#catalogue' : `#catalogue/${category}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState({ view: 'catalogue' }, '', nextHash);
    }
  }, []);

  const handleCollectionChange = useCallback((collection: CollectionFilter) => {
    setActiveCollection(collection);
    const nextHash = collection === 'all' ? '#catalogue' : `#catalogue/${collection}`;
    if (window.location.hash !== nextHash) {
      window.history.replaceState({ view: 'catalogue' }, '', nextHash);
    }
  }, []);

  const handleSelectProduct = useCallback(
    (product: Product) => {
      navigate('product', `#product/${product.slug}`, product);
    },
    [navigate],
  );

  const handleGoCart = useCallback(() => navigate('cart', '#cart'), [navigate]);
  const handleGoCheckout = useCallback(() => navigate('checkout', '#checkout'), [navigate]);
  const handleGoAbout = useCallback(() => navigate('about', '#about'), [navigate]);
  const handleGoContact = useCallback(() => navigate('contact', '#contact'), [navigate]);

  const handleGoAccount = useCallback(
    (tab: AccountTab = 'profile') => {
      setAccountTab(tab);
      const hash = tab === 'profile' ? '#account' : `#${tab}`;
      navigate('account', hash);
    },
    [navigate],
  );

  const handleGoPolicies = useCallback(
    (tab: PolicyTab = 'shipping') => {
      setPolicyTab(tab);
      navigate('policies', `#policies/${tab}`);
    },
    [navigate],
  );

  return (
    <div
      className={`min-h-[100svh] text-[#E8E4DC] ${
        route.view === 'home' ? 'bg-[#16171A]' : 'bg-[#090909]'
      }`}
    >
      {!loaded && <LoadingScreen onComplete={handleLoadComplete} />}

      <Navbar
        view={route.view}
        onGoHome={handleGoHome}
        onGoCatalogue={() => handleGoCatalogue('all')}
        onGoAccount={handleGoAccount}
        onGoAbout={handleGoAbout}
        onGoContact={handleGoContact}
        onGoCart={handleGoCart}
        onOpenSearch={() => setSearchOpen(true)}
      />

      {/* Seamless chrome light dissolve completing the zoom-in straight into #catalogue */}
      <AnimatePresence>
        {portalFlash && (
          <motion.div
            key="chrome-portal-dissolve"
            initial={{ opacity: 0.96, scale: 1.06 }}
            animate={{ opacity: 0, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.62, ease: [0.16, 1, 0.3, 1] }}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-50 bg-[radial-gradient(circle_at_50%_46%,#F5F5F5_0%,#E8E8E8_26%,#C0C0C0_54%,#242424_86%,#000000_100%)]"
          />
        )}
      </AnimatePresence>

      {route.view === 'home' ? (
        <AnimatePresence mode="wait">
          <motion.div
            key="view-home"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          >
            <HomePage
              ready={loaded}
              onEnterCatalogue={handleGoCatalogue}
              onSelectProduct={handleSelectProduct}
              onGoCart={handleGoCart}
              onGoAccount={handleGoAccount}
              onGoAbout={handleGoAbout}
              onGoContact={handleGoContact}
              onGoPolicies={handleGoPolicies}
            />
          </motion.div>
        </AnimatePresence>
      ) : (
        <div className="nyx-inner-shell pt-16 lg:pt-[72px]">
          <InnerAnnouncementBar />
          <AnimatePresence mode="wait">

        {route.view === 'catalogue' && (
          <motion.div
            key="view-catalogue"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <CataloguePage
              products={products}
              activeCategory={activeCategory}
              activeCollection={activeCollection}
              onCategoryChange={handleCategoryChange}
              onCollectionChange={handleCollectionChange}
              onSelectProduct={handleSelectProduct}
              onGoHome={handleGoHome}
              onGoCart={handleGoCart}
              onGoAccount={handleGoAccount}
              onGoAbout={handleGoAbout}
              onGoContact={handleGoContact}
              onGoPolicies={handleGoPolicies}
            />
          </motion.div>
        )}

        {route.view === 'account' && (
          <motion.div
            key="view-account"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <AccountPage
              activeTab={accountTab}
              initialAuthMode={accountAuthMode}
              onTabChange={handleGoAccount}
              onGoHome={handleGoHome}
              onGoCatalogue={(cat) => handleGoCatalogue(cat || 'all')}
              onGoCart={handleGoCart}
              onGoAbout={handleGoAbout}
              onGoContact={handleGoContact}
              onGoPolicies={handleGoPolicies}
            />
          </motion.div>
        )}

        {route.view === 'about' && (
          <motion.div
            key="view-about"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <AboutPage
              onGoHome={handleGoHome}
              onGoCatalogue={(cat) => handleGoCatalogue(cat || 'all')}
              onGoCart={handleGoCart}
              onGoAccount={handleGoAccount}
              onGoAbout={handleGoAbout}
              onGoContact={handleGoContact}
              onGoPolicies={handleGoPolicies}
            />
          </motion.div>
        )}

        {route.view === 'contact' && (
          <motion.div
            key="view-contact"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <ContactPage
              onGoHome={handleGoHome}
              onGoCatalogue={(cat) => handleGoCatalogue(cat || 'all')}
              onGoCart={handleGoCart}
              onGoAccount={handleGoAccount}
              onGoAbout={handleGoAbout}
              onGoContact={handleGoContact}
              onGoPolicies={handleGoPolicies}
            />
          </motion.div>
        )}

        {route.view === 'policies' && (
          <motion.div
            key="view-policies"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <PoliciesPage
              activeTab={policyTab}
              onTabChange={handleGoPolicies}
              onGoHome={handleGoHome}
              onGoCatalogue={(cat) => handleGoCatalogue(cat || 'all')}
              onGoCart={handleGoCart}
              onGoAccount={handleGoAccount}
              onGoAbout={handleGoAbout}
              onGoContact={handleGoContact}
              onGoPolicies={handleGoPolicies}
            />
          </motion.div>
        )}

        {route.view === 'product' && route.product && (
          <motion.div
            key={`view-product-${route.product.id}`}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <ProductDetailPage
              product={route.product}
              onBackCatalogue={(cat) => handleGoCatalogue(cat || 'all')}
              onSelectProduct={handleSelectProduct}
              onGoHome={handleGoHome}
              onGoCart={handleGoCart}
            />
          </motion.div>
        )}

        {route.view === 'cart' && (
          <motion.div
            key="view-cart"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <CartPage
              onGoHome={handleGoHome}
              onGoCatalogue={(cat) => handleGoCatalogue(cat || 'all')}
              onGoCheckout={handleGoCheckout}
              onSelectProduct={handleSelectProduct}
              onGoAccount={handleGoAccount}
              onGoAbout={handleGoAbout}
              onGoContact={handleGoContact}
              onGoPolicies={handleGoPolicies}
            />
          </motion.div>
        )}

        {route.view === 'checkout' && (
          <motion.div
            key="view-checkout"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <CheckoutPage
              onGoHome={handleGoHome}
              onGoCatalogue={(cat) => handleGoCatalogue(cat || 'all')}
              onGoCart={handleGoCart}
              onGoAccount={handleGoAccount}
              onGoAbout={handleGoAbout}
              onGoContact={handleGoContact}
              onGoPolicies={handleGoPolicies}
            />
          </motion.div>
        )}
          </AnimatePresence>
        </div>
      )}

      <SearchOverlay
        open={searchOpen}
        products={products}
        onClose={() => setSearchOpen(false)}
        onSelectProduct={handleSelectProduct}
        onSelectCategory={(cat) => handleGoCatalogue(cat)}
      />
      <CartDrawer onGoCartPage={handleGoCart} onGoCheckout={handleGoCheckout} />
      <CartToast />
    </div>
  );
}

export default function App() {
  const [adminMode, setAdminMode] = useState<boolean>(() =>
    typeof window !== 'undefined' ? isAdminPathname(window.location.pathname) : false,
  );

  useEffect(() => {
    const syncAdminMode = () => {
      setAdminMode(isAdminPathname(window.location.pathname));
    };
    window.addEventListener('popstate', syncAdminMode);
    return () => window.removeEventListener('popstate', syncAdminMode);
  }, []);

  if (adminMode) {
    return (
      <MotionConfig reducedMotion="user">
        <Suspense
          fallback={
            <div className="flex min-h-[100svh] items-center justify-center bg-[#07080B] text-[#ECEEF4]">
              <p className="font-mono-archive text-xs tracking-[0.22em] text-[#9BA4B8] uppercase">
                Loading Admin Portal…
              </p>
            </div>
          }
        >
          <LazyAdminApp />
        </Suspense>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <AuthProvider>
        <ProductsProvider>
          <CartProvider>
            <Storefront />
          </CartProvider>
        </ProductsProvider>
      </AuthProvider>
    </MotionConfig>
  );
}
