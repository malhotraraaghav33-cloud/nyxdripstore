import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Search, ShoppingBag, SlidersHorizontal, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useCart } from '../context/CartContext';
import { isProductInStock } from '../context/ProductsContext';
import {
  ACCESSORY_CATEGORIES,
  filterAndSortProducts,
  formatPrice,
  getCategoryLabel,
  SORT_OPTIONS,
  STOCK_FILTER_OPTIONS,
} from '../data/inventory';
import { selectCuratedBestSellers } from '../lib/bestSellers';
import type {
  AccessoryCategoryId,
  AccountTab,
  CollectionFilter,
  PolicyTab,
  Product,
  SortOption,
  StockFilter,
} from '../types/store';
import { Footer } from './Footer';
import { ProductCardCarousel } from './ProductCardCarousel';
import { ProductWheel3D } from './ProductWheel3D';
import { TiltCard3D } from './TiltCard3D';

interface CataloguePageProps {
  products: Product[];
  activeCategory: AccessoryCategoryId;
  activeCollection: CollectionFilter;
  onCategoryChange: (cat: AccessoryCategoryId) => void;
  onCollectionChange: (col: CollectionFilter) => void;
  onSelectProduct: (product: Product) => void;
  onGoHome: () => void;
  onGoCart: () => void;
  onGoAccount?: (tab?: AccountTab) => void;
  onGoAbout?: () => void;
  onGoContact?: () => void;
  onGoPolicies?: (tab?: PolicyTab) => void;
}

const COLLECTION_TABS: { id: CollectionFilter; label: string }[] = [
  { id: 'all', label: 'All Collections' },
  { id: 'featured', label: 'Featured' },
  { id: 'best-sellers', label: 'Best Sellers' },
  { id: 'new-arrivals', label: 'New Arrivals' },
];

const PRICE_RANGES: { id: string; label: string; min: number; max: number }[] = [
  { id: 'all', label: 'All Prices', min: 0, max: 2000 },
  { id: 'under-200', label: 'Under ₹200', min: 0, max: 199 },
  { id: '200-450', label: '₹200 – ₹450', min: 200, max: 450 },
  { id: '450-plus', label: '₹450+', min: 451, max: 2000 },
];

export function CataloguePage({
  products,
  activeCategory,
  activeCollection,
  onCategoryChange,
  onCollectionChange,
  onSelectProduct,
  onGoHome,
  onGoCart,
  onGoAccount,
  onGoAbout,
  onGoContact,
  onGoPolicies,
}: CataloguePageProps) {
  const { addItem } = useCart();
  const [searchQuery, setSearchQuery] = useState('');
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [priceRangeId, setPriceRangeId] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  const catRailRef = useRef<HTMLDivElement | null>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const updateCatScrollHints = () => {
    const el = catRailRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  };

  useEffect(() => {
    updateCatScrollHints();
    window.addEventListener('resize', updateCatScrollHints);
    return () => window.removeEventListener('resize', updateCatScrollHints);
  }, []);

  useEffect(() => {
    const el = catRailRef.current;
    if (!el) return;
    const activeBtn = el.querySelector<HTMLButtonElement>(`[data-cat-id="${activeCategory}"]`);
    if (activeBtn) {
      activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    const timer = window.setTimeout(updateCatScrollHints, 320);
    return () => window.clearTimeout(timer);
  }, [activeCategory]);

  const scrollCatRail = (dir: -1 | 1) => {
    const el = catRailRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * 240, behavior: 'smooth' });
  };

  const visibleProducts = useMemo(() => {
    const base = filterAndSortProducts(products, activeCategory, stockFilter, searchQuery, sortBy);
    const range = PRICE_RANGES.find((r) => r.id === priceRangeId) || PRICE_RANGES[0];

    const filtered = base.filter((p) => {
      if (p.price < range.min || p.price > range.max) return false;
      if (activeCollection === 'featured') {
        return p.isFeatured;
      }
      if (activeCollection === 'best-sellers') {
        return p.isBestSeller ?? p.isFeatured;
      }
      if (activeCollection === 'new-arrivals') {
        return p.isNewArrival ?? p.releaseOrder >= 5;
      }
      return true;
    });

    if (activeCollection === 'new-arrivals' && sortBy === 'featured') {
      return [...filtered].sort((a, b) => b.releaseOrder - a.releaseOrder);
    }
    return filtered;
  }, [products, activeCategory, activeCollection, stockFilter, priceRangeId, searchQuery, sortBy]);

  const curatedBestSellers = useMemo(
    () => selectCuratedBestSellers(products, 7),
    [products],
  );

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = { all: products.length };
    for (const p of products) {
      map[p.category] = (map[p.category] || 0) + 1;
    }
    return map;
  }, [products]);

  const activeFilterCount =
    (stockFilter !== 'all' ? 1 : 0) +
    (priceRangeId !== 'all' ? 1 : 0) +
    (activeCollection !== 'all' ? 1 : 0) +
    (sortBy !== 'featured' ? 1 : 0);

  const resetAllFilters = () => {
    onCategoryChange('all');
    onCollectionChange('all');
    setStockFilter('all');
    setPriceRangeId('all');
    setSortBy('featured');
    setSearchQuery('');
  };

  return (
    <main className="nyx-inner-chamber min-h-[100svh] pt-16 text-[#ECEEF4] lg:pt-[72px]">
      {/* Page Title & Smoothly Scrollable Category Ribbon */}
      <div className="nyx-inner-header border-b border-[#B8C4DA]/16">
        <div className="mx-auto max-w-[1440px] px-4 pt-8 pb-5 sm:px-8 lg:px-12">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[11px] tracking-[0.26em] text-[#98A8C8] uppercase">
                The Collection
              </p>
              <h1 className="font-display nyx-chrome-heading mt-1.5 text-3xl font-normal tracking-[0.06em] sm:text-4xl">
                {getCategoryLabel(activeCategory)}
              </h1>
            </div>
            <p className="font-mono-archive text-xs text-[#898B91] tabular-nums">
              {visibleProducts.length} {visibleProducts.length === 1 ? 'piece' : 'pieces'}
            </p>
          </div>

          {/* Horizontal swipe + desktop chevron category navigation with dynamic edge fade hints */}
          <div className="relative mt-6 flex items-center gap-2">
            {canScrollLeft && (
              <button
                type="button"
                onClick={() => scrollCatRail(-1)}
                aria-label="Scroll categories left"
                className="hidden h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-[#34363A] bg-[#14161B] text-[#E8EBF0] transition-colors hover:border-[#E8EBF0] md:flex"
              >
                <ChevronLeft size={16} strokeWidth={1.5} />
              </button>
            )}

            <div className="relative min-w-0 flex-1">
              {canScrollLeft && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-gradient-to-r from-[#0C0C0E] to-transparent"
                />
              )}
              {canScrollRight && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 right-0 z-10 w-12 bg-gradient-to-l from-[#0C0C0E] to-transparent"
                />
              )}

              <div
                ref={catRailRef}
                onScroll={updateCatScrollHints}
                role="tablist"
                aria-label="Product Categories"
                className="nyx-hscroll flex snap-x snap-proximity items-center gap-2 overflow-x-auto pb-1 pr-6"
              >
                {ACCESSORY_CATEGORIES.map((cat) => {
                  const active = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      data-cat-id={cat.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => onCategoryChange(cat.id)}
                      className={`relative min-h-[44px] shrink-0 snap-start cursor-pointer whitespace-nowrap border px-4 text-[11px] tracking-[0.14em] uppercase transition-colors duration-250 sm:min-h-[40px] ${
                        active
                          ? 'border-[#F5F5F7] bg-[#F5F5F7] text-[#090909]'
                          : 'border-[#34363A] bg-[#141518]/85 text-[#B4BAC4] hover:border-[#C8CCD4]/60 hover:text-[#F5F5F7]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="catalogue-active-cat"
                          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-x-0 -bottom-[1px] h-[2px] bg-[#E8EBF0]"
                        />
                      )}
                      <span className="relative z-10">{cat.label}</span>
                      <span
                        className={`font-mono-archive relative z-10 ml-1.5 tabular-nums ${
                          active ? 'text-[#24262B]' : 'text-[#8F959F]'
                        }`}
                      >
                        {categoryCounts[cat.id] || 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {canScrollRight && (
              <button
                type="button"
                onClick={() => scrollCatRail(1)}
                aria-label="Scroll categories right"
                className="hidden h-10 w-10 shrink-0 cursor-pointer items-center justify-center border border-[#34363A] bg-[#14161B] text-[#E8EBF0] transition-colors hover:border-[#E8EBF0] md:flex"
              >
                <ChevronRight size={16} strokeWidth={1.5} />
              </button>
            )}
          </div>

          {canScrollRight && (
            <p className="mt-2 text-[10px] tracking-[0.2em] text-[#8F959F] uppercase md:hidden">
              Swipe categories for more →
            </p>
          )}
        </div>
      </div>

      {/* Curated 5–7 Best Sellers 3D Rotating Wheel */}
      <ProductWheel3D
        products={curatedBestSellers}
        categoryLabel="Best Sellers"
        title="Best Sellers"
        minimalHeader
        autoRotate
        autoRotateSpeed={8.5}
        openOnCardClick
        onSelectProduct={onSelectProduct}
      />

      {/* Collection Listing & Filter Controls */}
      <section className="nyx-inner-stone relative py-14 sm:py-16">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-8 lg:px-12">
          {/* Collection Filter Tabs */}
          <div className="no-scrollbar mb-6 flex items-center gap-5 overflow-x-auto border-b border-[#B8C4DA]/14 pb-3">
            {COLLECTION_TABS.map((col) => {
              const active = activeCollection === col.id;
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => onCollectionChange(col.id)}
                  className={`relative shrink-0 cursor-pointer whitespace-nowrap pb-1.5 text-xs tracking-[0.16em] uppercase transition-colors ${
                    active ? 'text-[#F5F5F7]' : 'text-[#898B91] hover:text-[#C8CDD6]'
                  }`}
                >
                  {col.label}
                  {active && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 -bottom-[13px] h-[1px] bg-[#F5F5F7]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          {/* Search, Price, Availability & Sort Toolbar */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3 border-b border-[#34363A]/65 pb-5">
            <div className="relative flex-1 sm:max-w-xs">
              <Search
                size={14}
                strokeWidth={1.6}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#898B91]"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, category, SKU..."
                aria-label="Search accessories"
                className="min-h-[42px] w-full border border-[#34363A] bg-[#090909] pr-9 pl-10 text-xs text-[#E8E4DC] placeholder:text-[#898B91]/70 focus:border-[#BFC2C7] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 cursor-pointer p-1 text-[#898B91] hover:text-[#E8E4DC]"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Desktop filters */}
            <div className="hidden flex-wrap items-center gap-2.5 md:flex">
              <label className="sr-only" htmlFor="catalogue-price">
                Filter by price
              </label>
              <select
                id="catalogue-price"
                value={priceRangeId}
                onChange={(e) => setPriceRangeId(e.target.value)}
                className="min-h-[42px] cursor-pointer border border-[#34363A] bg-[#090909] px-3.5 text-xs tracking-[0.06em] text-[#E8E4DC] focus:border-[#BFC2C7] focus:outline-none"
              >
                {PRICE_RANGES.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-[#19191B] text-[#E8E4DC]">
                    {opt.label}
                  </option>
                ))}
              </select>

              <div className="flex items-center border border-[#34363A] bg-[#090909]">
                {STOCK_FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setStockFilter(opt.id)}
                    className={`min-h-[40px] cursor-pointer whitespace-nowrap px-3.5 text-[11px] tracking-[0.12em] transition-colors ${
                      stockFilter === opt.id
                        ? 'bg-[#252830] text-[#F5F5F7]'
                        : 'text-[#898B91] hover:text-[#E8E4DC]'
                    }`}
                  >
                    {opt.label.replace('All Availability', 'All')}
                  </button>
                ))}
              </div>

              <label className="sr-only" htmlFor="catalogue-sort">
                Sort accessories
              </label>
              <select
                id="catalogue-sort"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="min-h-[42px] cursor-pointer border border-[#34363A] bg-[#090909] px-3.5 text-xs tracking-[0.06em] text-[#E8E4DC] focus:border-[#BFC2C7] focus:outline-none"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-[#19191B] text-[#E8E4DC]">
                    {opt.label}
                  </option>
                ))}
              </select>

              {(activeCategory !== 'all' ||
                activeCollection !== 'all' ||
                priceRangeId !== 'all' ||
                stockFilter !== 'all' ||
                searchQuery ||
                sortBy !== 'featured') && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="cursor-pointer border-b border-[#898B91] pb-0.5 text-xs text-[#898B91] transition-colors hover:border-[#E8E4DC] hover:text-[#E8E4DC]"
                >
                  Reset
                </button>
              )}
            </div>

            {/* Mobile bottom-sheet filter button */}
            <button
              type="button"
              onClick={() => setMobileFilterOpen(true)}
              className="inline-flex min-h-[42px] shrink-0 cursor-pointer items-center gap-2 border border-[#34363A] bg-[#090909] px-4 text-xs tracking-[0.12em] text-[#E8E4DC] md:hidden"
            >
              <SlidersHorizontal size={14} strokeWidth={1.5} />
              <span>Filter</span>
              {activeFilterCount > 0 && (
                <span className="font-mono-archive text-[#BFC2C7]">({activeFilterCount})</span>
              )}
            </button>
          </div>

          {/* Product Grid with smooth category switch transition */}
          <AnimatePresence mode="wait">
            {visibleProducts.length === 0 ? (
              <motion.div
                key={`empty-${activeCategory}-${activeCollection}-${priceRangeId}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
                className="border border-[#34363A] bg-[#090909]/80 px-6 py-24 text-center"
              >
                <p className="text-[11px] tracking-[0.26em] text-[#8F959F] uppercase">
                  {getCategoryLabel(activeCategory)}
                </p>
                <p className="font-display mt-3 text-xl tracking-[0.08em] text-[#F5F5F7]">
                  {activeCategory === 'caps'
                    ? 'No Caps In Current Archive'
                    : 'No pieces matched this filter'}
                </p>
                <p className="mx-auto mt-2.5 max-w-md text-xs leading-relaxed text-[#9EA5B0]">
                  {activeCategory === 'caps'
                    ? 'Only verified existing inventory is displayed here. Explore our active categories to view available pieces.'
                    : 'Try clearing your search, widening the price filter, or selecting another category.'}
                </p>
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="mt-7 min-h-[42px] cursor-pointer border border-[#E8EBF0] bg-[#E8EBF0] px-7 text-xs font-medium tracking-[0.18em] text-[#090909] uppercase transition-colors hover:border-[#F6F7F9] hover:bg-[#24262C] hover:text-[#F6F7F9]"
                >
                  Show All Accessories
                </button>
              </motion.div>
            ) : (
              <motion.div
                key={`grid-${activeCategory}-${activeCollection}-${priceRangeId}-${stockFilter}-${sortBy}`}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                className="grid grid-cols-2 gap-x-3.5 gap-y-9 sm:gap-x-6 sm:gap-y-12 xl:grid-cols-3"
              >
                {visibleProducts.map((product, cardIdx) => {
                  const inStock = isProductInStock(product);
                  const glareTone = (['chrome', 'ice', 'wine'] as const)[cardIdx % 3];
                  return (
                    <article
                      key={product.id}
                      className="group flex flex-col border-b border-[#B8C4DA]/16 pb-4 transition-colors duration-250 hover:border-[#D4DCEF]/45 sm:pb-5"
                    >
                      <TiltCard3D maxTilt={6.5} glareTone={glareTone}>
                        <ProductCardCarousel
                          product={product}
                          staggerIndex={cardIdx}
                          inStock={inStock}
                          onOpenProduct={onSelectProduct}
                        />
                      </TiltCard3D>

                      <div className="mt-3 flex items-center justify-between gap-2 text-[10px] tracking-[0.12em] text-[#8F99AC] sm:text-[11px]">
                        <span className="font-mono-archive truncate">{product.sku}</span>
                        <span
                          className={`shrink-0 uppercase ${
                            inStock ? 'text-[#B5C6E6]' : 'text-[#C48296]'
                          }`}
                        >
                          {inStock ? 'In Stock' : 'Out of Stock'}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="font-display cursor-pointer break-words text-left text-[13px] leading-snug font-normal tracking-[0.04em] text-[#ECEEF4] transition-colors hover:text-[#FFFFFF] sm:text-[15px]"
                        >
                          {product.name}
                        </button>
                        <div className="flex shrink-0 items-baseline gap-1.5">
                          <span className="font-mono-archive text-xs text-[#F4F6FA] tabular-nums sm:text-sm">
                            {formatPrice(product.price)}
                          </span>
                          {product.originalPrice && product.originalPrice > product.price && (
                            <span className="font-mono-archive text-[10px] text-[#8F99AC] line-through tabular-nums sm:text-xs">
                              {formatPrice(product.originalPrice)}
                            </span>
                          )}
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!inStock}
                        onClick={() => addItem(product.id, product.variants[0], 1, false)}
                        className="mt-3.5 inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-2 border border-[#B8C4DA]/20 bg-[#0A0C12] px-2 text-[11px] tracking-[0.16em] text-[#ECEEF4] uppercase transition-all duration-200 hover:border-[#D4DCEF]/60 hover:bg-gradient-to-r hover:from-[#4A1525]/70 hover:via-[#1C2232]/90 hover:to-[#1E345A]/70 hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:border-[#34363A]/50 disabled:bg-transparent disabled:text-[#898B91]/50 sm:min-h-[42px]"
                      >
                        <ShoppingBag size={12} strokeWidth={1.6} />
                        <span>{inStock ? 'Add to Bag' : 'Out of Stock'}</span>
                      </button>
                    </article>
                  );
                })}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      <Footer
        onGoHome={onGoHome}
        onGoCatalogue={(cat) => onCategoryChange(cat || 'all')}
        onGoCart={onGoCart}
        onGoAccount={onGoAccount}
        onGoAbout={onGoAbout}
        onGoContact={onGoContact}
        onGoPolicies={onGoPolicies}
      />

      {/* Mobile Filters Bottom Sheet */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end md:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Filter and Sort"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setMobileFilterOpen(false)}
              className="absolute inset-0 bg-[#000000]/80"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 max-h-[85vh] w-full overflow-y-auto border-t border-[#34363A] bg-[#090909] px-5 pt-5 pb-8"
            >
              <div className="mb-5 flex items-center justify-between border-b border-[#34363A]/75 pb-3.5">
                <h2 className="font-display text-sm tracking-[0.2em] text-[#E8E4DC]">
                  Filter &amp; Sort
                </h2>
                <button
                  type="button"
                  onClick={() => setMobileFilterOpen(false)}
                  aria-label="Close filters"
                  className="p-1 text-[#898B91]"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="space-y-6">
                <div>
                  <p className="mb-2.5 text-[11px] tracking-[0.18em] text-[#898B91]">Price Range</p>
                  <div className="grid grid-cols-2 gap-2">
                    {PRICE_RANGES.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setPriceRangeId(opt.id)}
                        className={`min-h-[40px] border px-2 text-[11px] tracking-[0.06em] ${
                          priceRangeId === opt.id
                            ? 'border-[#E8E4DC] bg-[#E8E4DC] text-[#090909]'
                            : 'border-[#34363A] text-[#898B91]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2.5 text-[11px] tracking-[0.18em] text-[#898B91]">
                    Availability
                  </p>
                  <div className="grid grid-cols-3 gap-2">
                    {STOCK_FILTER_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setStockFilter(opt.id)}
                        className={`min-h-[40px] border px-2 text-[11px] tracking-[0.06em] ${
                          stockFilter === opt.id
                            ? 'border-[#E8E4DC] bg-[#E8E4DC] text-[#090909]'
                            : 'border-[#34363A] text-[#898B91]'
                        }`}
                      >
                        {opt.label.replace('All Availability', 'All')}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <p className="mb-2.5 text-[11px] tracking-[0.18em] text-[#898B91]">Sort By</p>
                  <div className="flex flex-col divide-y divide-[#34363A]/60 border-y border-[#34363A]/60">
                    {SORT_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSortBy(opt.id)}
                        className={`flex min-h-[44px] items-center justify-between text-xs ${
                          sortBy === opt.id ? 'text-[#E8E4DC]' : 'text-[#898B91]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {sortBy === opt.id && (
                          <span className="h-[1px] w-5 bg-[#E8EBF0]" aria-hidden="true" />
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetAllFilters();
                      setMobileFilterOpen(false);
                    }}
                    className="min-h-[46px] flex-1 border border-[#34363A] text-xs tracking-[0.16em] text-[#E8E4DC]"
                  >
                    Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileFilterOpen(false)}
                    className="min-h-[46px] flex-1 border border-[#E8E4DC] bg-[#E8E4DC] text-xs font-medium tracking-[0.16em] text-[#090909]"
                  >
                    Apply ({visibleProducts.length})
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </main>
  );
}
