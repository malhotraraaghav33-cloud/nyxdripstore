import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ACCESSORY_CATEGORIES, formatPrice, getCategoryLabel } from '../data/inventory';
import type { AccessoryCategoryId, Product } from '../types/store';
import { SafeImage } from './SafeImage';

interface SearchOverlayProps {
  open: boolean;
  products: Product[];
  onClose: () => void;
  onSelectProduct: (product: Product) => void;
  onSelectCategory: (category: AccessoryCategoryId) => void;
}

export function SearchOverlay({
  open,
  products,
  onClose,
  onSelectProduct,
  onSelectCategory,
}: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 60);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products.slice(0, 6);
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.subtitle.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q),
    );
  }, [products, query]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search NYXDRIP Archive"
          className="fixed inset-0 z-50 flex flex-col"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#050507]/86"
          />

          <motion.div
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full border-b border-[#34363A] bg-[#0B0C0E] text-[#E8E4DC]"
          >
            <div className="mx-auto max-w-[1440px] px-5 pt-6 pb-8 sm:px-8 lg:px-12">
              <div className="flex items-center gap-4 border-b border-[#34363A] pb-4">
                <Search size={18} strokeWidth={1.5} className="shrink-0 text-[#9EA5B0]" />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search rings, chains, pendants, wallets, SKU..."
                  aria-label="Search products"
                  className="w-full bg-transparent text-base text-[#F5F5F7] placeholder:text-[#898B91] focus:outline-none sm:text-lg"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    className="shrink-0 cursor-pointer whitespace-nowrap text-xs tracking-[0.14em] text-[#9EA5B0] uppercase transition-colors hover:text-[#F5F5F7]"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close search"
                  className="flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center text-[#9EA5B0] transition-colors hover:text-[#F5F5F7]"
                >
                  <X size={20} strokeWidth={1.4} />
                </button>
              </div>

              {/* Quick Category Shortcuts */}
              <div className="no-scrollbar mt-5 flex items-center gap-2 overflow-x-auto pb-1">
                <span className="shrink-0 pr-2 text-[11px] tracking-[0.18em] text-[#898B91] uppercase">
                  Categories
                </span>
                {ACCESSORY_CATEGORIES.filter((c) => c.id !== 'all').map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      onSelectCategory(cat.id);
                      onClose();
                    }}
                    className="min-h-[34px] shrink-0 cursor-pointer whitespace-nowrap border border-[#34363A] px-3 text-[11px] tracking-[0.12em] text-[#C8CDD6] transition-colors hover:border-[#E8EBF0] hover:text-[#F5F5F7]"
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Results */}
              <div className="mt-7 max-h-[58vh] overflow-y-auto pr-1">
                <div className="mb-4 flex items-center justify-between text-xs text-[#898B91]">
                  <span>
                    {query.trim()
                      ? `${results.length} matching ${results.length === 1 ? 'piece' : 'pieces'}`
                      : 'Suggested Pieces'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCategory('all');
                      onClose();
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-[#C8CDD6] transition-colors hover:text-[#F5F5F7]"
                  >
                    <span>Browse Full Catalogue</span>
                    <ArrowRight size={13} />
                  </button>
                </div>

                {results.length === 0 ? (
                  <div className="border border-[#34363A]/80 bg-[#121316] px-6 py-14 text-center">
                    <p className="font-display text-lg text-[#F5F5F7]">No matching pieces found</p>
                    <p className="mt-2 text-xs text-[#9EA5B0]">
                      Try searching by piece name, category, or SKU code.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
                    {results.map((product) => (
                      <button
                        key={product.id}
                        type="button"
                        onClick={() => {
                          onSelectProduct(product);
                          onClose();
                        }}
                        className="group flex cursor-pointer flex-col text-left"
                      >
                        <div className="aspect-[4/3] w-full overflow-hidden border border-[#34363A] bg-[#030304] transition-colors group-hover:border-[#C8CDD6]">
                          <SafeImage
                            src={product.image}
                            alt={product.name}
                            objectPosition={product.imagePosition}
                            fallbackTitle={product.name}
                            className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-[1.04]"
                          />
                        </div>
                        <span className="mt-2.5 text-[10px] tracking-[0.14em] text-[#898B91] uppercase">
                          {getCategoryLabel(product.category)}
                        </span>
                        <span className="font-display mt-0.5 truncate text-xs text-[#E8E4DC] group-hover:text-[#F5F5F7]">
                          {product.name}
                        </span>
                        <span className="font-mono-archive mt-0.5 text-xs text-[#9EA5B0] tabular-nums">
                          {formatPrice(product.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
