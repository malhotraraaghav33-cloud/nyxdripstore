import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Product } from '../types/store';
import { SafeImage } from './SafeImage';

interface ProductCardCarouselProps {
  product: Product;
  /** Subtle stagger index so cards in a grid don't flip on the exact same tick */
  staggerIndex?: number;
  inStock: boolean;
  onOpenProduct: (product: Product) => void;
}

const AUTO_ADVANCE_MS = 3500;
const MANUAL_PAUSE_MS = 5500;
const SWIPE_THRESHOLD_PX = 32;

/**
 * Independent auto-advancing product image carousel for collection cards.
 * - Multi-image products auto-transition every 3.5s when visible (paused on hover/interaction/reduced-motion).
 * - Supports mobile direction-locked horizontal swipe and subtle desktop arrows/indicators.
 * - Single-image products render statically with zero carousel controls or timers.
 * - Uses lightweight thumbnails for fast scrolling and object-contain with balanced padding so full products stay visible.
 */
export const ProductCardCarousel = memo(function ProductCardCarousel({
  product,
  staggerIndex = 0,
  inStock,
  onOpenProduct,
}: ProductCardCarouselProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number; locked: 'none' | 'h' | 'v' } | null>(null);
  const suppressClickRef = useRef(false);
  const resumeTimerRef = useRef<number | null>(null);
  const preloadedRef = useRef<Set<string>>(new Set());

  // Strictly deduplicate slides belonging exclusively to this product
  const slides = useMemo(() => {
    const seen = new Set<string>();
    const unique = product.gallery.filter((view) => {
      const key = view.fullImage || view.image;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (unique.length > 0) return unique;
    return [
      {
        id: 'default',
        label: product.name,
        image: product.image,
        thumbnail: product.thumbnail,
        fullImage: product.image,
        surface: 'dark' as const,
        fit: 'contain' as const,
        objectPosition: product.imagePosition,
      },
    ];
  }, [product]);

  const count = slides.length;
  const hasMultiple = count > 1;

  const [activeIdx, setActiveIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isHovered, setIsHovered] = useState(false);
  const [isInView, setIsInView] = useState(true);
  const [isManuallyPaused, setIsManuallyPaused] = useState(false);

  // Reset cleanly if product changes
  useEffect(() => {
    setActiveIdx(0);
    setDirection(1);
  }, [product.id]);

  // Clear resume timer on unmount
  useEffect(() => {
    return () => {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current);
      }
    };
  }, []);

  // Track viewport visibility so off-screen cards don't burn timers/GPU
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !hasMultiple || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        setIsInView(entries.some((entry) => entry.isIntersecting));
      },
      { rootMargin: '80px 0px', threshold: 0.08 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMultiple]);

  // Preload only the upcoming slide during idle time when the card is visible
  useEffect(() => {
    if (!hasMultiple || !isInView) return;
    const nextSlide = slides[(activeIdx + 1) % count];
    const src = nextSlide?.thumbnail || nextSlide?.image;
    if (!src || preloadedRef.current.has(src)) return;

    const preload = () => {
      if (preloadedRef.current.has(src)) return;
      preloadedRef.current.add(src);
      const img = new Image();
      img.decoding = 'async';
      img.src = src;
    };

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(preload, { timeout: 1200 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(preload, 280);
    return () => window.clearTimeout(timer);
  }, [activeIdx, count, hasMultiple, isInView, slides]);

  const pauseTemporarily = useCallback(() => {
    setIsManuallyPaused(true);
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = window.setTimeout(() => {
      setIsManuallyPaused(false);
      resumeTimerRef.current = null;
    }, MANUAL_PAUSE_MS);
  }, []);

  const goToIndex = useCallback(
    (nextIndex: number, dir: number, userInitiated = false) => {
      if (!hasMultiple) return;
      const norm = ((nextIndex % count) + count) % count;
      setDirection(dir);
      setActiveIdx(norm);
      if (userInitiated) {
        pauseTemporarily();
      }
    },
    [count, hasMultiple, pauseTemporarily],
  );

  // Independent automatic slide timer (staggered gently across grid cards)
  useEffect(() => {
    if (!hasMultiple || !isInView || isHovered || isManuallyPaused || prefersReduced) {
      return;
    }

    let intervalId: number | null = null;
    const startDelay = (staggerIndex % 4) * 520;
    const startTimer = window.setTimeout(() => {
      intervalId = window.setInterval(() => {
        if (document.hidden) return;
        setDirection(1);
        setActiveIdx((prev) => (prev + 1) % count);
      }, AUTO_ADVANCE_MS);
    }, startDelay);

    return () => {
      window.clearTimeout(startTimer);
      if (intervalId !== null) window.clearInterval(intervalId);
    };
  }, [count, hasMultiple, isHovered, isInView, isManuallyPaused, prefersReduced, staggerIndex]);

  // Direction-locked mobile swipe handlers
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple) return;
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = { x: touch.clientX, y: touch.clientY, locked: 'none' };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple || !touchStartRef.current) return;
    const touch = e.touches[0];
    if (!touch) return;
    const dx = Math.abs(touch.clientX - touchStartRef.current.x);
    const dy = Math.abs(touch.clientY - touchStartRef.current.y);

    if (touchStartRef.current.locked === 'none') {
      if (dy > 8 && dy > dx * 1.15) {
        touchStartRef.current.locked = 'v';
      } else if (dx > 8 && dx > dy * 1.15) {
        touchStartRef.current.locked = 'h';
        pauseTemporarily();
      }
    }
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple || !touchStartRef.current) return;
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (start.locked === 'v') return;

    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - start.x;
    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 280);
      if (dx < 0) goToIndex(activeIdx + 1, 1, true);
      else goToIndex(activeIdx - 1, -1, true);
    }
  };

  const handleCardClick = () => {
    if (suppressClickRef.current) return;
    onOpenProduct(product);
  };

  const currentSlide = slides[activeIdx] || slides[0];
  const isLightSurface = currentSlide.surface === 'light';
  const currentSrc = currentSlide.thumbnail || currentSlide.image;

  // Individualized balanced padding so studio items stay fully visible & never feel oversized
  const fitAndPaddingClass = 'object-contain p-2.5 sm:p-3.5';

  return (
    <div
      ref={containerRef}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      className={`relative aspect-[4/3] w-full overflow-hidden border border-[#B8C4DA]/20 transition-colors duration-250 group-hover:border-[#D4DCEF]/60 touch-pan-y ${
        isLightSurface ? 'bg-white' : 'bg-[#030304]'
      }`}
    >
      {/* Clickable full image area */}
      <button
        type="button"
        onClick={handleCardClick}
        aria-label={`View ${product.name}`}
        className="relative block h-full w-full cursor-pointer overflow-hidden focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C8CDD6]"
      >
        {hasMultiple ? (
          <AnimatePresence initial={false} mode="sync" custom={direction}>
            <motion.div
              key={`${product.id}-${currentSlide.id}-${activeIdx}`}
              custom={direction}
              initial={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction > 0 ? '6%' : '-6%' }
              }
              animate={{ opacity: 1, x: '0%' }}
              exit={
                prefersReduced
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction > 0 ? '-6%' : '6%' }
              }
              transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
              className={`absolute inset-0 flex items-center justify-center ${
                isLightSurface ? 'bg-white' : 'bg-[#030304]'
              }`}
            >
              <SafeImage
                src={currentSrc}
                alt={`${product.name} — ${currentSlide.label}`}
                objectPosition={currentSlide.objectPosition || product.imagePosition}
                loading={activeIdx === 0 ? 'lazy' : 'eager'}
                fallbackTitle={product.name}
                className={`h-full w-full select-none transition-transform duration-500 ease-out group-hover:scale-[1.015] ${fitAndPaddingClass} ${
                  !inStock ? 'grayscale brightness-75' : ''
                }`}
              />
            </motion.div>
          </AnimatePresence>
        ) : (
          <SafeImage
            src={currentSrc}
            alt={product.name}
            objectPosition={currentSlide.objectPosition || product.imagePosition}
            fallbackTitle={product.name}
            className={`h-full w-full select-none transition-transform duration-500 ease-out group-hover:scale-[1.015] ${fitAndPaddingClass} ${
              !inStock ? 'grayscale brightness-75' : ''
            }`}
          />
        )}
      </button>

      {/* Desktop Hover Prev / Next Controls — ONLY for multi-image products */}
      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goToIndex(activeIdx - 1, -1, true);
            }}
            aria-label={`Previous photo of ${product.name}`}
            className={`absolute top-1/2 left-2 z-10 hidden h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 sm:flex sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 ${
              isLightSurface
                ? 'border-[#14161A]/20 bg-white/90 text-[#111317] hover:bg-white'
                : 'border-[#E8EBF0]/30 bg-[#090A0D]/80 text-[#F2F5FA] hover:bg-[#090A0D]'
            }`}
          >
            <ChevronLeft size={14} strokeWidth={1.8} />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goToIndex(activeIdx + 1, 1, true);
            }}
            aria-label={`Next photo of ${product.name}`}
            className={`absolute top-1/2 right-2 z-10 hidden h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border transition-all duration-200 sm:flex sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 ${
              isLightSurface
                ? 'border-[#14161A]/20 bg-white/90 text-[#111317] hover:bg-white'
                : 'border-[#E8EBF0]/30 bg-[#090A0D]/80 text-[#F2F5FA] hover:bg-[#090A0D]'
            }`}
          >
            <ChevronRight size={14} strokeWidth={1.8} />
          </button>

          {/* Subtle Pagination Indicators — ONLY for multi-image products */}
          <div
            role="group"
            aria-label={`${product.name} photos`}
            className="pointer-events-none absolute inset-x-0 bottom-2.5 z-10 flex justify-center"
          >
            <div
              className={`pointer-events-auto flex items-center gap-1.5 rounded-full px-2 py-1 ${
                isLightSurface ? 'bg-[#111317]/65' : 'bg-[#090A0D]/72'
              }`}
            >
              {slides.map((slide, idx) => {
                const active = idx === activeIdx;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      goToIndex(idx, idx > activeIdx ? 1 : -1, true);
                    }}
                    aria-label={`View photo ${idx + 1} of ${product.name}`}
                    aria-pressed={active}
                    className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                      active ? 'w-4 bg-[#F6F8FC]' : 'w-1.5 bg-[#F6F8FC]/42 hover:bg-[#F6F8FC]/75'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
});
