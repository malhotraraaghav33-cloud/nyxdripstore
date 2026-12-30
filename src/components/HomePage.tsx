import { AnimatePresence, motion, useScroll } from 'framer-motion';
import { ArrowRight, Check, ChevronLeft, ChevronRight, ShoppingBag } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '../context/CartContext';
import { useDemoCustomer } from '../context/DemoCustomerContext';
import { OFFICIAL_CONTACT } from '../data/contact';
import { formatPrice, getCategoryLabel, SAMPLE_PRODUCTS } from '../data/inventory';
import type {
  AccessoryCategoryId,
  AccountTab,
  CollectionFilter,
  PolicyTab,
  Product,
} from '../types/store';
import { Footer } from './Footer';
import { GothicVideoSection } from './GothicVideoSection';
import { ProductWheel3D } from './ProductWheel3D';
import { SafeImage } from './SafeImage';
import { HeroEmblem3D } from './three/HeroEmblem3D';

interface HomePageProps {
  ready: boolean;
  onEnterCatalogue: (
    category?: AccessoryCategoryId,
    viaZoom?: boolean,
    collection?: CollectionFilter,
  ) => void;
  onSelectProduct: (product: Product) => void;
  onGoCart: () => void;
  onGoAccount: (tab?: AccountTab) => void;
  onGoAbout: () => void;
  onGoContact: () => void;
  onGoPolicies: (tab?: PolicyTab) => void;
}

const BEST_SELLERS = SAMPLE_PRODUCTS.filter((p) => p.isBestSeller ?? p.isFeatured);

const VISUAL_CATEGORIES: {
  id: Exclude<AccessoryCategoryId, 'all'>;
  label: string;
  index: string;
  image: string;
  objectPosition: string;
  subtitle: string;
  colSpanClass: string;
  aspectClass: string;
}[] = [
  {
    id: 'necklaces',
    label: 'Necklaces',
    index: '01',
    image: '/src/assets/images/product_chain_necklace_1798354044323.jpg',
    objectPosition: '50% 48%',
    subtitle: 'Chains & link silhouettes',
    colSpanClass: 'lg:col-span-4',
    aspectClass: 'aspect-[3/4] lg:aspect-[4/5]',
  },
  {
    id: 'cross-pendants',
    label: 'Pendants',
    index: '02',
    image: '/src/assets/images/acc_cross_pendant_1798355253603.jpg',
    objectPosition: '50% 46%',
    subtitle: 'Sculpted pendant silhouettes',
    colSpanClass: 'lg:col-span-4',
    aspectClass: 'aspect-[3/4] lg:aspect-[4/5]',
  },
  {
    id: 'wallets',
    label: 'Wallets',
    index: '03',
    image: '/src/assets/images/acc_wallet_1798355254431.jpg',
    objectPosition: '50% 52%',
    subtitle: 'Structured everyday carry',
    colSpanClass: 'lg:col-span-4',
    aspectClass: 'aspect-[3/4] lg:aspect-[4/5]',
  },
  {
    id: 'bracelets',
    label: 'Bracelets',
    index: '04',
    image: '/src/assets/images/acc_bracelet_1798355255309.jpg',
    objectPosition: '50% 52%',
    subtitle: 'Link & clasp silhouettes',
    colSpanClass: 'lg:col-span-3',
    aspectClass: 'aspect-[3/4]',
  },
  {
    id: 'earrings',
    label: 'Studs & Earrings',
    index: '05',
    image: '/src/assets/images/acc_earrings_1798355255807.jpg',
    objectPosition: '50% 45%',
    subtitle: 'Hoop & stud silhouettes',
    colSpanClass: 'lg:col-span-3',
    aspectClass: 'aspect-[3/4]',
  },
  {
    id: 'caps',
    label: 'Caps',
    index: '06',
    image: '/src/assets/images/cat_caps_editorial_1798544520654.jpg',
    objectPosition: '50% 50%',
    subtitle: 'Headwear collection',
    colSpanClass: 'lg:col-span-3',
    aspectClass: 'aspect-[3/4]',
  },
  {
    id: 'other-accessories',
    label: 'Accessories',
    index: '07',
    image: '/src/assets/images/product_sling_bag_1798354047569.jpg',
    objectPosition: '50% 50%',
    subtitle: 'Bags & everyday pieces',
    colSpanClass: 'lg:col-span-3',
    aspectClass: 'aspect-[3/4]',
  },
];

function getCategoryCount(catId: Exclude<AccessoryCategoryId, 'all'>): number {
  return SAMPLE_PRODUCTS.filter((p) => p.category === catId).length;
}

export function HomePage({
  ready,
  onEnterCatalogue,
  onSelectProduct,
  onGoCart,
  onGoAccount,
  onGoAbout,
  onGoContact,
  onGoPolicies,
}: HomePageProps) {
  const heroRef = useRef<HTMLElement | null>(null);
  const catCardsRef = useRef<HTMLDivElement | null>(null);
  const scrollProgressRef = useRef(0);
  const zoomTimerRef = useRef<number | null>(null);
  const addedTimerRef = useRef<number | null>(null);

  const [zooming, setZooming] = useState(false);
  const [recentlyAddedId, setRecentlyAddedId] = useState<string | null>(null);
  const [newsletterInput, setNewsletterInput] = useState('');
  const [newsletterError, setNewsletterError] = useState('');
  const [catScrollLeft, setCatScrollLeft] = useState(false);
  const [catScrollRight, setCatScrollRight] = useState(true);

  const { addItem } = useCart();
  const { newsletterEmail, subscribeNewsletter } = useDemoCustomer();

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });


  useEffect(() => {
    return scrollYProgress.on('change', (v) => {
      scrollProgressRef.current = v;
    });
  }, [scrollYProgress]);

  useEffect(() => {
    return () => {
      if (zoomTimerRef.current !== null) window.clearTimeout(zoomTimerRef.current);
      if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    };
  }, []);

  const syncCatRailHints = () => {
    const el = catCardsRef.current;
    if (!el) return;
    setCatScrollLeft(el.scrollLeft > 6);
    setCatScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 6);
  };

  useEffect(() => {
    syncCatRailHints();
    window.addEventListener('resize', syncCatRailHints);
    return () => window.removeEventListener('resize', syncCatRailHints);
  }, []);

  const slideCategories = (dir: -1 | 1) => {
    const el = catCardsRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 280, behavior: 'smooth' });
  };

  const handleShopNow = () => {
    if (zooming) return;
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      onEnterCatalogue('all', true);
      return;
    }
    setZooming(true);
    zoomTimerRef.current = window.setTimeout(() => {
      onEnterCatalogue('all', true);
    }, 760);
  };

  const handleQuickAdd = (product: Product) => {
    if (product.sampleStock <= 0) return;
    addItem(product.id, product.variants[0] || 'One Size', 1, false);
    setRecentlyAddedId(product.id);
    if (addedTimerRef.current !== null) window.clearTimeout(addedTimerRef.current);
    addedTimerRef.current = window.setTimeout(() => {
      setRecentlyAddedId(null);
    }, 1400);
  };

  const handleNewsletterSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterInput.trim() || !newsletterInput.includes('@')) {
      setNewsletterError('Enter a valid email address.');
      return;
    }
    setNewsletterError('');
    subscribeNewsletter(newsletterInput.trim());
    setNewsletterInput('');
  };


  return (
    <main className="overflow-x-clip bg-[#16171A] text-[#E8E4DC]">
      {/* SECTION 1: Immersive Liquid Chrome 3D Eye Emblem Hero (UNTOUCHED) */}
      <section
        ref={heroRef}
        className="relative flex min-h-[100svh] w-full flex-col justify-end overflow-hidden bg-[#16171A] pt-24 pb-16 sm:pb-20 lg:pb-24"
      >
        <motion.div
          initial={{ scale: 1.09, opacity: 0.72 }}
          animate={
            zooming
              ? { scale: 1.24, opacity: 1 }
              : ready
                ? { scale: 1, opacity: 1 }
                : { scale: 1.05, opacity: 0.9 }
          }
          transition={{ duration: zooming ? 0.72 : 1.0, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none absolute inset-0 z-[2]"
        >
          <HeroEmblem3D zooming={zooming} scrollProgressRef={scrollProgressRef} />
        </motion.div>

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[3] bg-[radial-gradient(ellipse_74%_68%_at_50%_46%,transparent_42%,rgba(14,15,18,0.52)_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-[3] h-32 bg-gradient-to-b from-[#0E0F12]/70 via-[#141518]/26 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-40 bg-gradient-to-t from-[#dde1e7]/35 via-[#121316]/32 to-transparent"
        />

        {/* Lower Center Identity Stack */}
        <div className="relative z-10 flex w-full flex-col items-center justify-center px-6 pb-[clamp(0.75rem,4.5vh,2.4rem)]">
          <motion.span
            aria-hidden="true"
            initial={{ scaleY: 0, opacity: 0 }}
            animate={
              zooming
                ? { scaleY: 0, opacity: 0 }
                : ready
                  ? { scaleY: 1, opacity: 1 }
                  : { scaleY: 0, opacity: 0 }
            }
            transition={{
              duration: zooming ? 0.18 : 0.78,
              delay: zooming ? 0 : 0.04,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="mb-3 block h-6 w-[1px] origin-top bg-gradient-to-b from-[#E8EBF0]/60 via-[#B8BEC8]/30 to-transparent sm:mb-3.5 sm:h-7"
          />

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={
              zooming
                ? { opacity: 0, y: 10, scale: 0.96 }
                : ready
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 12, scale: 1 }
            }
            transition={{
              duration: zooming ? 0.24 : 0.88,
              delay: zooming ? 0 : 0.12,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="flex flex-col items-center"
          >
            <h1 className="font-display nyx-luxury-wordmark pl-[0.46em] text-center text-[clamp(1.65rem,2.95vw,2.55rem)] leading-none font-medium tracking-[0.46em] uppercase select-none sm:pl-[0.52em] sm:tracking-[0.52em]">
              NYXDRIP
            </h1>

            <span
              aria-hidden="true"
              className="font-display pointer-events-none mt-0.5 pl-[0.46em] text-center text-[clamp(1.65rem,2.95vw,2.55rem)] leading-none font-medium tracking-[0.46em] text-[#C8CDD6] uppercase opacity-[0.14] blur-[1.6px] select-none scale-y-[-0.58] [mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.65),transparent_85%)] sm:pl-[0.52em] sm:tracking-[0.52em]"
            >
              NYXDRIP
            </span>
          </motion.div>

          <motion.button
            type="button"
            onClick={handleShopNow}
            aria-label="Shop now and enter the collection"
            initial={{ opacity: 0, y: 12, scale: 0.96 }}
            animate={
              zooming
                ? { opacity: 0, y: 10, scale: 0.95 }
                : ready
                  ? { opacity: 1, y: 0, scale: 1 }
                  : { opacity: 0, y: 12, scale: 0.96 }
            }
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={{
              duration: zooming ? 0.2 : 0.72,
              delay: zooming ? 0 : 0.24,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="nyx-shop-cta group relative mt-2.5 inline-flex min-h-[46px] cursor-pointer items-center gap-3.5 overflow-hidden rounded-[2px] px-7 py-3 text-[#F6F8FC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F5FA] sm:mt-3 sm:min-h-[48px] sm:gap-4 sm:px-8"
          >
            <span
              aria-hidden="true"
              className="nyx-shop-cta-sheen pointer-events-none absolute inset-y-0 left-0 w-1/3"
            />

            <span
              aria-hidden="true"
              className="relative z-[1] inline-flex items-center -space-x-[5px] text-[#E6EBF3]"
            >
              <ChevronRight size={15} strokeWidth={2.05} className="nyx-arrow-1" />
              <ChevronRight size={15} strokeWidth={2.05} className="nyx-arrow-2" />
              <ChevronRight size={15} strokeWidth={2.05} className="nyx-arrow-3" />
            </span>

            <span className="relative z-[1] font-sans text-[12px] font-semibold tracking-[0.32em] uppercase transition-all duration-300 group-hover:tracking-[0.37em] group-focus-visible:tracking-[0.37em] sm:text-[12.5px]">
              Shop Now
            </span>

            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] origin-left scale-x-0 bg-gradient-to-r from-[#C8CDD6]/40 via-[#FFFFFF] to-[#C8CDD6]/40 transition-transform duration-400 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
            />
          </motion.button>
        </div>

        <AnimatePresence>
          {zooming && (
            <motion.div
              key="eye-zoom-flash"
              initial={{ opacity: 0, scale: 0.2 }}
              animate={{ opacity: [0, 0.35, 0.96, 1], scale: [0.2, 1.35, 2.6, 3.2] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.74, times: [0, 0.38, 0.84, 1], ease: [0.64, 0, 0.78, 0] }}
              aria-hidden="true"
              className="pointer-events-none fixed inset-0 z-50 bg-[radial-gradient(circle_at_50%_46%,#F5F5F5_0%,#E8E8E8_24%,#C0C0C0_52%,rgba(36,36,36,0.92)_82%,#141518_100%)]"
            />
          )}
        </AnimatePresence>
      </section>

      {/* SECTION 2: BEST SELLERS — LUMINOUS PEARL & LIQUID CHROME (LIGHT) */}
      <ProductWheel3D
        products={BEST_SELLERS}
        categoryLabel="Best Sellers"
        eyebrow="Signature Archive"
        title="Best Sellers"
        variant="chrome"
        autoRotate
        autoRotateSpeed={8.5}
        openOnCardClick
        onSelectProduct={onSelectProduct}
        onViewAll={() => onEnterCatalogue('all', false, 'best-sellers')}
      />

      {/* SECTION 3: CATEGORIES — SCULPTED GRAPHITE & FROSTED GLASS (DARK) */}
      <section
        id="categories"
        aria-label="Shop by Category"
        className="surface-brushed-vault relative overflow-hidden border-b border-[#C8CDD6]/14 py-16 sm:py-22 lg:py-28"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E8EBF0]/38 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 -right-24 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(220,226,238,0.12)_0%,transparent_70%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
          <motion.div
            initial={{ opacity: 0, x: -42 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
            className="mb-7 flex flex-col gap-4 sm:mb-9 sm:flex-row sm:items-end sm:justify-between"
          >
            <div>
              <p className="text-[10.5px] tracking-[0.28em] text-[#A8B0BC] uppercase sm:text-[11px]">
                Curated Disciplines
              </p>
              <h2 className="font-display nyx-luxury-wordmark mt-2 text-[clamp(1.75rem,3.6vw,2.75rem)] leading-tight font-normal tracking-[0.12em] uppercase">
                Shop By Category
              </h2>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <button
                type="button"
                onClick={() => onEnterCatalogue('all')}
                className="group inline-flex min-h-[38px] cursor-pointer items-center gap-2 border-b border-[#C8CCD4]/42 pb-1 text-[10.5px] tracking-[0.22em] text-[#DCE0E8] uppercase transition-colors hover:border-[#FFFFFF] hover:text-[#FFFFFF] sm:text-[11px]"
              >
                <span>View All</span>
                <ArrowRight
                  size={13}
                  strokeWidth={1.5}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </button>

              {/* Mobile quick arrows hinting horizontal swipe */}
              <div className="flex items-center gap-1.5 lg:hidden">
                <button
                  type="button"
                  onClick={() => slideCategories(-1)}
                  disabled={!catScrollLeft}
                  aria-label="Scroll categories left"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#C8CDD6]/25 bg-[#FFFFFF]/[0.05] text-[#F2F4F8] transition-opacity disabled:cursor-default disabled:opacity-30"
                >
                  <ChevronLeft size={15} strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  onClick={() => slideCategories(1)}
                  disabled={!catScrollRight}
                  aria-label="Scroll categories right"
                  className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#C8CDD6]/25 bg-[#FFFFFF]/[0.05] text-[#F2F4F8] transition-opacity disabled:cursor-default disabled:opacity-30"
                >
                  <ChevronRight size={15} strokeWidth={1.5} />
                </button>
              </div>
            </div>
          </motion.div>

          {/* Horizontally swipeable quick category strip (accessible on both mobile & desktop) */}
          <div className="relative mb-7 sm:mb-9">
            <div className="nyx-hscroll flex snap-x snap-proximity items-center gap-2 overflow-x-auto pb-1 pr-6">
              {VISUAL_CATEGORIES.map((cat) => (
                <button
                  key={`chip-${cat.id}`}
                  type="button"
                  onClick={() => onEnterCatalogue(cat.id)}
                  className="min-h-[40px] shrink-0 snap-start cursor-pointer whitespace-nowrap border border-[#C8CDD6]/22 bg-[#FFFFFF]/[0.05] px-4 text-[10.5px] tracking-[0.18em] text-[#E4E8EE] uppercase transition-colors duration-200 hover:border-[#FFFFFF]/70 hover:bg-[#FFFFFF]/12"
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#1a1e26] to-transparent lg:hidden"
            />
          </div>

          {/* Mobile: Horizontal Snap-Scroll Gallery | Desktop: 12-Col Editorial Grid */}
          <div className="relative -mx-4 px-4 sm:mx-0 sm:px-0">
            <div
              ref={catCardsRef}
              onScroll={syncCatRailHints}
              className="nyx-hscroll flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 pr-6 lg:grid lg:grid-cols-12 lg:gap-6 lg:overflow-visible lg:pr-0"
            >
              {VISUAL_CATEGORIES.map((cat, idx) => {
                const count = getCategoryCount(cat.id);
                return (
                  <motion.button
                    key={cat.id}
                    type="button"
                    onClick={() => onEnterCatalogue(cat.id)}
                    initial={{ opacity: 0, x: 34, scale: 0.97 }}
                    whileInView={{ opacity: 1, x: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.05 }}
                    transition={{
                      duration: 0.68,
                      delay: Math.min(idx * 0.07, 0.36),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    aria-label={`Explore ${cat.label}`}
                    className={`group relative flex w-[68vw] max-w-[260px] shrink-0 snap-start cursor-pointer flex-col overflow-hidden border border-[#C8CCD4]/22 bg-[#101216] text-left transition-all duration-400 hover:-translate-y-0.5 hover:border-[#E8EBF0]/70 hover:shadow-[0_24px_54px_rgba(0,0,0,0.62)] sm:w-[260px] lg:w-auto lg:max-w-none ${cat.colSpanClass}`}
                  >
                    <div className={`relative w-full overflow-hidden ${cat.aspectClass}`}>
                      <SafeImage
                        src={cat.image}
                        alt={`${cat.label} — NYXDRIP`}
                        objectPosition={cat.objectPosition}
                        className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#090A0D]/92 via-[#090A0D]/26 to-transparent transition-opacity duration-400 group-hover:from-[#090A0D]/96"
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 bg-[linear-gradient(125deg,transparent_32%,rgba(236,240,248,0.16)_50%,transparent_68%)] opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                      />

                      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 sm:p-5">
                        <div className="min-w-0">
                          <p className="font-mono-archive text-[10px] tracking-[0.2em] text-[#A8B0BC] uppercase">
                            {cat.index} · {count > 0 ? `${count} ${count === 1 ? 'Piece' : 'Pieces'}` : 'Archive'}
                          </p>
                          <h3 className="font-display mt-1 truncate text-base font-normal tracking-[0.08em] text-[#F5F5F7] uppercase sm:text-lg">
                            {cat.label}
                          </h3>
                          <p className="mt-0.5 hidden truncate text-[11px] text-[#C4CAD4]/82 sm:block">
                            {cat.subtitle}
                          </p>
                        </div>
                        <ArrowRight
                          size={15}
                          strokeWidth={1.5}
                          className="shrink-0 text-[#CFD4DD] transition-transform duration-300 group-hover:translate-x-1 group-hover:text-[#FFFFFF]"
                        />
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
            {catScrollRight && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-[#181c23] to-transparent lg:hidden"
              />
            )}
          </div>

          <p className="mt-3 text-[10px] tracking-[0.22em] text-[#9EA5B0] uppercase lg:hidden">
            Swipe to explore all 7 categories →
          </p>
        </div>
      </section>

      {/* SECTION 4: ALL PRODUCTS — SOFT ALABASTER & PEARL STUDIO GALLERY (LIGHT) */}
      <section
        id="all-products"
        aria-label="All Products"
        className="surface-obsidian-gallery relative overflow-hidden border-b border-[#14161A]/12 py-16 text-[#14161A] sm:py-22 lg:py-28"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 left-1/4 h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.65)_0%,transparent_70%)]"
        />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
          <motion.div
            initial={{ opacity: 0, x: 42 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.78, ease: [0.16, 1, 0.3, 1] }}
            className="mb-10 flex flex-col gap-4 sm:mb-12 sm:flex-row sm:items-end sm:justify-between"
          >
            <div>
              <p className="text-[10.5px] tracking-[0.28em] text-[#555C69] uppercase sm:text-[11px]">
                Complete Collection · {SAMPLE_PRODUCTS.length} Pieces
              </p>
              <h2 className="font-display nyx-wordmark-dark mt-2 text-[clamp(1.75rem,3.6vw,2.75rem)] leading-tight font-normal tracking-[0.12em] uppercase">
                All Products
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-5 sm:gap-6">
              <button
                type="button"
                onClick={() => onEnterCatalogue('all')}
                className="group inline-flex min-h-[38px] cursor-pointer items-center gap-2 border-b border-[#111317]/60 pb-1 text-[10.5px] tracking-[0.22em] text-[#111317] uppercase transition-colors hover:border-[#111317] sm:text-[11px]"
              >
                <span>Filter &amp; Sort</span>
                <ArrowRight
                  size={13}
                  strokeWidth={1.5}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </button>
            </div>
          </motion.div>

          <div className="grid grid-cols-2 gap-x-3.5 gap-y-8 sm:gap-x-6 sm:gap-y-11 lg:grid-cols-3 lg:gap-x-8 lg:gap-y-14">
            {SAMPLE_PRODUCTS.map((product, idx) => {
              const inStock = product.sampleStock > 0;
              const justAdded = recentlyAddedId === product.id;
              const hasDiscount = Boolean(
                product.originalPrice && product.originalPrice > product.price,
              );
              const discountPct = hasDiscount
                ? Math.round(
                    ((product.originalPrice! - product.price) / product.originalPrice!) * 100,
                  )
                : 0;

              return (
                <motion.article
                  key={product.id}
                  initial={{ opacity: 0, y: 38, scale: 0.965 }}
                  whileInView={{ opacity: 1, y: 0, scale: 1 }}
                  viewport={{ once: true, amount: 0.05 }}
                  transition={{
                    duration: 0.68,
                    delay: Math.min((idx % 3) * 0.085, 0.22),
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  className="group flex flex-col border-b border-[#14161A]/15 pb-4 transition-colors duration-300 hover:border-[#14161A]/45 sm:pb-5"
                >
                  <button
                    type="button"
                    onClick={() => onSelectProduct(product)}
                    aria-label={`Inspect ${product.name}`}
                    className="relative aspect-[3/4] w-full cursor-pointer overflow-hidden border border-[#14161A]/12 bg-[#121418] shadow-[0_10px_28px_rgba(14,17,24,0.1)] transition-all duration-400 group-hover:-translate-y-0.5 group-hover:border-[#14161A]/38 group-hover:shadow-[0_22px_44px_rgba(14,17,24,0.22)]"
                  >
                    <SafeImage
                      src={product.image}
                      alt={product.name}
                      objectPosition={product.imagePosition}
                      fallbackTitle={product.name}
                      className={`h-full w-full object-cover transition-transform duration-600 ease-out group-hover:scale-[1.045] ${
                        !inStock ? 'grayscale brightness-75' : ''
                      }`}
                    />
                    {!inStock && (
                      <span className="absolute top-2.5 left-2.5 border border-white/30 bg-[#111317]/88 px-2 py-1 font-mono-archive text-[9px] tracking-[0.14em] text-[#F2F4F8] uppercase sm:top-3 sm:left-3 sm:px-2.5 sm:text-[10px]">
                        Out of Stock
                      </span>
                    )}
                    {inStock && hasDiscount && (
                      <span className="absolute top-2.5 left-2.5 border border-white/35 bg-[#111317]/88 px-2 py-1 font-mono-archive text-[9px] tracking-[0.14em] text-[#FFFFFF] uppercase sm:top-3 sm:left-3 sm:px-2.5 sm:text-[10px]">
                        -{discountPct}%
                      </span>
                    )}
                  </button>

                  <div className="mt-3 flex items-center justify-between gap-2 text-[9.5px] tracking-[0.14em] uppercase sm:mt-3.5 sm:text-[10.5px]">
                    <span className="truncate text-[#5B6270]">
                      {getCategoryLabel(product.category)}
                    </span>
                    <span
                      className={`font-mono-archive shrink-0 ${
                        inStock ? 'text-[#2D313A]' : 'text-[#8C3B50]'
                      }`}
                    >
                      {inStock ? 'In Stock' : 'Out of Stock'}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-col gap-0.5 sm:mt-1.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3">
                    <button
                      type="button"
                      onClick={() => onSelectProduct(product)}
                      className="font-display cursor-pointer truncate text-left text-[13px] font-medium tracking-[0.04em] text-[#111317] transition-colors hover:text-[#4B525E] sm:text-base"
                    >
                      {product.name}
                    </button>
                    <div className="flex shrink-0 items-baseline gap-1.5">
                      <span className="font-mono-archive text-xs font-medium text-[#111317] tabular-nums sm:text-sm">
                        {formatPrice(product.price)}
                      </span>
                      {hasDiscount && (
                        <span className="font-mono-archive text-[10px] text-[#6B7280] line-through tabular-nums sm:text-xs">
                          {formatPrice(product.originalPrice!)}
                        </span>
                      )}
                    </div>
                  </div>

                  {product.subtitle && (
                    <p className="mt-1 hidden truncate text-xs text-[#5B6270] sm:block">
                      {product.subtitle}
                    </p>
                  )}

                  <button
                    type="button"
                    disabled={!inStock}
                    onClick={() => handleQuickAdd(product)}
                    className={`mt-3.5 inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 border px-2 text-[10.5px] font-medium tracking-[0.16em] uppercase transition-all duration-250 sm:mt-4 sm:text-[11px] ${
                      justAdded
                        ? 'border-[#111317] bg-[#111317] text-[#FFFFFF]'
                        : inStock
                          ? 'border-[#111317]/28 bg-white/70 text-[#111317] hover:border-[#111317] hover:bg-[#111317] hover:text-[#FFFFFF]'
                          : 'cursor-not-allowed border-[#14161A]/12 bg-transparent text-[#6E7582]'
                    }`}
                  >
                    {justAdded ? (
                      <>
                        <Check size={13} strokeWidth={2} />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag size={13} strokeWidth={1.55} />
                        <span>{inStock ? 'Add to Bag' : 'Out of Stock'}</span>
                      </>
                    )}
                  </button>
                </motion.article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 5: GOTHIC CINEMATIC MANIFESTO ("NOT MADE TO BLEND IN.") WITH LIVE-ACTION MP4 */}
      <GothicVideoSection onExplore={() => onEnterCatalogue('all')} />

      {/* SECTION 6: ABOUT US — DISTINCTIVE EDITORIAL TYPOGRAPHY MANIFESTO */}
      <section
        id="about-nyxdrip"
        aria-label="About NYXDRIP"
        className="nyx-about-surface relative overflow-hidden border-b border-[#14161A]/18 py-20 text-[#111317] sm:py-28 lg:py-36"
      >
        {/* Subtle engraved architectural vertical lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12"
        >
          <div className="grid h-full grid-cols-12">
            <div className="col-span-4 border-l border-[#14161A]/[0.06]" />
            <div className="col-span-4 border-l border-[#14161A]/[0.06]" />
            <div className="col-span-4 border-x border-[#14161A]/[0.06]" />
          </div>
        </div>

        {/* Oversized tonal background NYXDRIP typography integrated into composition */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden px-2"
        >
          <p className="font-display select-none whitespace-nowrap text-center text-[clamp(5.2rem,24vw,22rem)] leading-none font-normal tracking-[0.06em] text-[#111317]/[0.045] uppercase">
            NYXDRIP
          </p>
        </div>

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
          {/* Top Eyebrow Strip */}
          <div className="flex items-center justify-between border-b border-[#14161A]/18 pb-4 font-mono-archive text-[10px] tracking-[0.26em] text-[#4E5562] uppercase sm:text-[10.5px]">
            <span>00 · Brand Manifesto</span>
            <span>About NYXDRIP</span>
          </div>

          {/* Asymmetric Monumental Typography Layout */}
          <div className="mt-10 grid grid-cols-1 gap-10 lg:mt-14 lg:grid-cols-12 lg:items-end lg:gap-8">
            <div className="lg:col-span-8">
              <h2 className="font-display text-[clamp(2.65rem,8.4vw,7.2rem)] leading-[0.92] font-normal tracking-[-0.015em]">
                <span className="block overflow-hidden">
                  <motion.span
                    initial={{ y: '100%', opacity: 0 }}
                    whileInView={{ y: '0%', opacity: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
                    className="nyx-wordmark-dark block uppercase"
                  >
                    Built For
                  </motion.span>
                </span>
                <span className="block overflow-hidden pl-[clamp(0.5rem,6vw,5.5rem)]">
                  <motion.span
                    initial={{ y: '100%', opacity: 0 }}
                    whileInView={{ y: '0%', opacity: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.72, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                    className="font-editorial-italic nyx-wordmark-dark block tracking-[0.01em]"
                  >
                    The Unfiltered
                  </motion.span>
                </span>
                <span className="block overflow-hidden">
                  <motion.span
                    initial={{ y: '100%', opacity: 0 }}
                    whileInView={{ y: '0%', opacity: 1 }}
                    viewport={{ once: true, amount: 0.15 }}
                    transition={{ duration: 0.72, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="block uppercase text-[#5C6472]"
                  >
                    Silhouette.
                  </motion.span>
                </span>
              </h2>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 22 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.7, delay: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-4 lg:pb-2"
            >
              <p className="text-sm leading-[1.85] text-[#262B34] sm:text-[15px]">
                NYXDRIP pairs dark streetwear styling with statement accessories inside a stark
                monochrome storefront.
              </p>
              <p className="mt-3.5 text-sm leading-[1.82] text-[#525A68]">
                No noise. No excess. Just direct silhouettes across necklaces, pendants, wallets,
                bracelets, earrings, caps, and everyday pieces.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-6 text-[11px] tracking-[0.22em] uppercase">
                <button
                  type="button"
                  onClick={onGoAbout}
                  className="group inline-flex min-h-[42px] cursor-pointer items-center gap-2 border-b border-[#111317] pb-1 text-[#111317] transition-opacity hover:opacity-70"
                >
                  <span>Read Manifesto</span>
                  <ArrowRight
                    size={13}
                    strokeWidth={1.5}
                    className="transition-transform duration-200 group-hover:translate-x-1"
                  />
                </button>
                <button
                  type="button"
                  onClick={onGoContact}
                  className="min-h-[42px] cursor-pointer border-b border-[#14161A]/25 pb-1 text-[#4E5562] transition-colors hover:border-[#111317] hover:text-[#111317]"
                >
                  Contact
                </button>
              </div>
            </motion.div>
          </div>

          {/* Minimal Chrome-Ruled Editorial Index Strip */}
          <div className="mt-16 grid grid-cols-1 gap-8 border-t border-[#14161A]/18 pt-9 sm:grid-cols-3 sm:gap-6 lg:mt-22">
            {[
              {
                index: '01',
                title: 'Form',
                text: 'Clean silhouettes designed to stand out in contrast and proportion.',
              },
              {
                index: '02',
                title: 'Presence',
                text: 'Accessories framed as focal points rather than afterthoughts.',
              },
              {
                index: '03',
                title: 'Monochrome',
                text: 'A restrained visual language built around shadow, pearl, and silver.',
              },
            ].map((item, idx) => (
              <motion.div
                key={item.index}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.6, delay: idx * 0.08, ease: [0.16, 1, 0.3, 1] }}
                className="flex flex-col border-l border-[#14161A]/16 pl-5"
              >
                <span className="font-mono-archive text-[10px] tracking-[0.22em] text-[#5B6372]">
                  {item.index}
                </span>
                <h3 className="font-display mt-2 text-lg font-normal tracking-[0.14em] text-[#111317] uppercase sm:text-xl">
                  {item.title}
                </h3>
                <p className="mt-2 max-w-xs text-xs leading-[1.78] text-[#4E5562] sm:text-[13px]">
                  {item.text}
                </p>
              </motion.div>
            ))}
          </div>

          {/* Official Business Contact Strip */}
          <div className="mt-14 grid grid-cols-1 gap-6 border-t border-[#14161A]/18 pt-8 text-xs sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="font-mono-archive text-[10px] tracking-[0.22em] text-[#5B6372] uppercase">
                Brand
              </p>
              <p className="mt-1.5 font-medium tracking-[0.06em] text-[#111317]">
                {OFFICIAL_CONTACT.brand}
              </p>
            </div>
            <div>
              <p className="font-mono-archive text-[10px] tracking-[0.22em] text-[#5B6372] uppercase">
                Owner
              </p>
              <p className="mt-1.5 text-[#262B34]">{OFFICIAL_CONTACT.owner}</p>
            </div>
            <div>
              <p className="font-mono-archive text-[10px] tracking-[0.22em] text-[#5B6372] uppercase">
                Email
              </p>
              <a
                href={OFFICIAL_CONTACT.emailHref}
                className="mt-1.5 inline-block break-all text-[#111317] underline decoration-[#14161A]/30 underline-offset-4 transition-colors hover:decoration-[#111317]"
              >
                {OFFICIAL_CONTACT.email}
              </a>
            </div>
            <div>
              <p className="font-mono-archive text-[10px] tracking-[0.22em] text-[#5B6372] uppercase">
                Business Address
              </p>
              <address className="mt-1.5 not-italic leading-[1.65] text-[#262B34]">
                {OFFICIAL_CONTACT.addressLine1}
                <br />
                {OFFICIAL_CONTACT.addressLine2}
              </address>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 8: NEWSLETTER — ELEVATED BRUSHED-GRAPHITE LIQUID DISPATCH (DARK) */}
      <section
        id="newsletter"
        aria-label="Newsletter Subscription"
        className="surface-chrome-dispatch relative overflow-hidden border-t border-[#C8CDD6]/18 py-16 sm:py-20 lg:py-24"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-[#E8EBF0]/38 to-transparent"
        />

        <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
            <motion.div
              initial={{ opacity: 0, x: -34 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{ duration: 0.74, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <p className="text-[10.5px] tracking-[0.28em] text-[#A8B0BC] uppercase sm:text-[11px]">
                Newsletter
              </p>
              <h2 className="font-display nyx-luxury-wordmark mt-2 text-2xl font-normal tracking-[0.1em] uppercase sm:text-4xl">
                Store Updates
              </h2>
              <p className="mt-3 max-w-md text-xs leading-relaxed text-[#A8B0BC] sm:text-sm">
                Enter your email for future store updates.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 34 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{ duration: 0.74, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 lg:flex lg:justify-end"
            >
              {newsletterEmail ? (
                <div className="flex w-full max-w-lg items-center gap-3 border border-[#C8CDD6]/45 bg-[#101216]/85 px-5 py-4 text-xs tracking-[0.06em] text-[#F5F5F7]">
                  <Check size={15} strokeWidth={1.8} />
                  <span>Saved: {newsletterEmail}.</span>
                </div>
              ) : (
                <form onSubmit={handleNewsletterSubmit} className="w-full max-w-lg">
                  <div className="flex flex-col gap-3 sm:flex-row">
                    <input
                      type="email"
                      value={newsletterInput}
                      onChange={(e) => setNewsletterInput(e.target.value)}
                      placeholder="Enter your email address"
                      aria-label="Email address for store updates"
                      className="min-h-[48px] flex-1 border border-[#4B525E] bg-[#0B0C10]/85 px-4 text-xs tracking-[0.04em] text-[#F5F5F7] placeholder:text-[#8F959F] focus:border-[#E8EBF0] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[48px] shrink-0 cursor-pointer border border-[#F2F4F8] bg-[#F2F4F8] px-8 text-xs font-medium tracking-[0.2em] text-[#111317] uppercase transition-colors hover:bg-transparent hover:text-[#FFFFFF]"
                    >
                      Subscribe
                    </button>
                  </div>
                  {newsletterError && (
                    <p className="mt-2 text-[11px] text-[#E6BAC6]">{newsletterError}</p>
                  )}
                </form>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* SECTION 9: FOOTER */}
      <Footer
        hideNewsletter
        onGoHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        onGoCatalogue={(cat) => onEnterCatalogue(cat || 'all')}
        onGoCart={onGoCart}
        onGoAccount={onGoAccount}
        onGoAbout={onGoAbout}
        onGoContact={onGoContact}
        onGoPolicies={onGoPolicies}
      />
    </main>
  );
}
