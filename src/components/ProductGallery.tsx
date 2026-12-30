import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, ZoomIn } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ProductGalleryView } from '../types/store';
import { ProductZoomViewer } from './ProductZoomViewer';
import { SafeImage } from './SafeImage';

interface ProductGalleryProps {
  productName: string;
  views: ProductGalleryView[];
  fallbackPosition?: string;
}

const AUTO_ADVANCE_MS = 4200;
const MANUAL_RESUME_DELAY_MS = 6000;

/**
 * Product image gallery with:
 * - Clean single-image mode (NO carousel arrows, dots, or thumbnails) when only 1 unique photo exists.
 * - Automatic smooth fade/slide carousel when multiple unique photos exist.
 * - Auto-pause on hover, focus, drag/swipe, manual click, or open zoom viewer — resumes smoothly after.
 * - Swipe gestures on mobile, click/arrow/thumbnail navigation on desktop, and full-res zoom lightbox.
 */
export function ProductGallery({
  productName,
  views,
  fallbackPosition = '50% 50%',
}: ProductGalleryProps) {
  const prefersReduced = useReducedMotion();

  // Strictly prevent duplicate image slides
  const uniqueViews = useMemo(() => {
    const seen = new Set<string>();
    return views.filter((v) => {
      const key = v.fullImage || v.image;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [views]);

  const count = uniqueViews.length;
  const hasMultiple = count > 1;

  const [activeIdx, setActiveIdx] = useState(0);
  const [direction, setDirection] = useState(1);
  const [zoomOpen, setZoomOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [manualPauseUntil, setManualPauseUntil] = useState(0);
  const [nowTick, setNowTick] = useState(0);

  const touchStartXRef = useRef<number | null>(null);
  const didSwipeRef = useRef(false);

  // Reset slide when switching to a different product
  useEffect(() => {
    setActiveIdx(0);
    setDirection(1);
    setZoomOpen(false);
    setManualPauseUntil(0);
  }, [productName, uniqueViews]);

  const pauseTemporarily = useCallback(() => {
    const until = Date.now() + MANUAL_RESUME_DELAY_MS;
    setManualPauseUntil(until);
    window.setTimeout(() => setNowTick((t) => t + 1), MANUAL_RESUME_DELAY_MS + 60);
  }, []);

  const goToIndex = useCallback(
    (nextIdx: number, manual = true) => {
      if (!hasMultiple) return;
      const wrapped = ((nextIdx % count) + count) % count;
      setDirection(nextIdx >= activeIdx ? 1 : -1);
      setActiveIdx(wrapped);
      if (manual) pauseTemporarily();
    },
    [activeIdx, count, hasMultiple, pauseTemporarily],
  );

  const isPaused = isHovered || zoomOpen || prefersReduced || manualPauseUntil > Date.now();

  // Auto-advance timer when multiple images exist and gallery is not paused
  useEffect(() => {
    if (!hasMultiple || isPaused) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setActiveIdx((prev) => (prev + 1) % count);
    }, AUTO_ADVANCE_MS);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMultiple, isPaused, count, nowTick]);

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple || e.touches.length !== 1) return;
    touchStartXRef.current = e.touches[0].clientX;
    didSwipeRef.current = false;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!hasMultiple || touchStartXRef.current === null || e.changedTouches.length !== 1) return;
    const deltaX = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(deltaX) > 42) {
      didSwipeRef.current = true;
      goToIndex(deltaX < 0 ? activeIdx + 1 : activeIdx - 1, true);
    }
  };

  const handleImageClick = () => {
    if (didSwipeRef.current) {
      didSwipeRef.current = false;
      return;
    }
    setZoomOpen(true);
  };

  const currentView = uniqueViews[activeIdx] || uniqueViews[0];
  if (!currentView) return null;

  const isLight = currentView.surface === 'light';
  const fitClass = currentView.fit === 'contain' ? 'object-contain p-5 sm:p-8' : 'object-cover';

  return (
    <div
      className="lg:col-span-7"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Main Product Stage */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className={`group relative aspect-[4/5] max-h-[76svh] w-full overflow-hidden border transition-colors duration-400 sm:aspect-[3/4] ${
          isLight
            ? 'border-[#C8CDD6]/40 bg-white'
            : 'border-[#34363A] bg-[#030304]'
        }`}
      >
        <AnimatePresence initial={false} mode="wait" custom={direction}>
          <motion.button
            key={currentView.id + currentView.image}
            type="button"
            onClick={handleImageClick}
            aria-label={`Inspect ${productName} — ${currentView.label} in full screen zoom`}
            custom={direction}
            initial={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, x: direction > 0 ? 22 : -22, scale: 0.99 }
            }
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={
              prefersReduced
                ? { opacity: 0 }
                : { opacity: 0, x: direction > 0 ? -22 : 22, scale: 0.99 }
            }
            transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
            className="flex h-full w-full cursor-zoom-in items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#C8CDD6]"
          >
            <SafeImage
              src={currentView.image}
              alt={`${productName} — ${currentView.label}`}
              objectPosition={currentView.objectPosition || fallbackPosition}
              loading={activeIdx === 0 ? 'eager' : 'lazy'}
              fallbackTitle={productName}
              className={`h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.02] ${fitClass} ${
                currentView.filterClass || ''
              }`}
            />
          </motion.button>
        </AnimatePresence>

        {/* Subtle Zoom Trigger Badge */}
        <button
          type="button"
          onClick={() => setZoomOpen(true)}
          aria-label="Open zoom viewer"
          className={`absolute top-3.5 right-3.5 z-10 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border backdrop-blur-none transition-all duration-250 hover:scale-105 ${
            isLight
              ? 'border-[#14161A]/20 bg-[#14161A]/75 text-[#F6F8FC] hover:bg-[#14161A]'
              : 'border-[#E8EBF0]/32 bg-[#090A0D]/80 text-[#F2F5FA] hover:border-[#F2F5FA]'
          }`}
        >
          <ZoomIn size={16} strokeWidth={1.7} />
        </button>

        {/* View Caption */}
        <span
          className={`pointer-events-none absolute right-3.5 bottom-3.5 z-10 border px-3 py-1 font-mono-archive text-[10px] tracking-[0.18em] uppercase ${
            isLight
              ? 'border-[#14161A]/15 bg-[#FFFFFF]/90 text-[#262B34]'
              : 'border-[#DCE2EC]/22 bg-[#090A0D]/82 text-[#CFD4DD]'
          }`}
        >
          {currentView.label}
        </span>

        {/* Carousel Prev/Next Controls — ONLY rendered when product has multiple unique photos */}
        {hasMultiple && (
          <>
            <button
              type="button"
              onClick={() => goToIndex(activeIdx - 1, true)}
              aria-label="Previous photo"
              className={`absolute top-1/2 left-3 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg border transition-all duration-250 hover:scale-105 sm:h-11 sm:w-11 ${
                isLight
                  ? 'border-[#14161A]/22 bg-[#14161A]/72 text-[#FFFFFF] hover:bg-[#14161A]'
                  : 'border-[#E8EBF0]/30 bg-[#090A0D]/76 text-[#F4F6FA] hover:border-[#FFFFFF]'
              }`}
            >
              <ChevronLeft size={18} strokeWidth={1.7} />
            </button>
            <button
              type="button"
              onClick={() => goToIndex(activeIdx + 1, true)}
              aria-label="Next photo"
              className={`absolute top-1/2 right-3 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg border transition-all duration-250 hover:scale-105 sm:h-11 sm:w-11 ${
                isLight
                  ? 'border-[#14161A]/22 bg-[#14161A]/72 text-[#FFFFFF] hover:bg-[#14161A]'
                  : 'border-[#E8EBF0]/30 bg-[#090A0D]/76 text-[#F4F6FA] hover:border-[#FFFFFF]'
              }`}
            >
              <ChevronRight size={18} strokeWidth={1.7} />
            </button>

            {/* Subtle Pagination Indicators */}
            <div
              className="absolute bottom-4 left-4 z-10 flex items-center gap-2"
              role="tablist"
              aria-label="Product image pagination"
            >
              {uniqueViews.map((item, idx) => {
                const isActive = idx === activeIdx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`View photo ${idx + 1}: ${item.label}`}
                    onClick={() => goToIndex(idx, true)}
                    className={`relative h-[3px] cursor-pointer overflow-hidden transition-all duration-300 ${
                      isActive ? 'w-9' : 'w-4 opacity-55 hover:opacity-90'
                    } ${isLight ? 'bg-[#14161A]/22' : 'bg-[#E8EBF0]/28'}`}
                  >
                    {isActive && (
                      <motion.span
                        key={`${activeIdx}-${isPaused ? 'p' : 'r'}-${manualPauseUntil}`}
                        initial={{ scaleX: isPaused ? 1 : 0 }}
                        animate={{ scaleX: 1 }}
                        transition={{
                          duration: isPaused ? 0 : AUTO_ADVANCE_MS / 1000,
                          ease: 'linear',
                        }}
                        className={`block h-full w-full origin-left ${
                          isLight ? 'bg-[#14161A]' : 'bg-[#F5F7FB]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Thumbnail Strip — ONLY rendered when product has multiple unique photos */}
      {hasMultiple && (
        <div
          className={`mt-3.5 grid gap-3 ${
            count === 2 ? 'grid-cols-2' : count === 3 ? 'grid-cols-3' : 'grid-cols-4'
          }`}
        >
          {uniqueViews.map((item, idx) => {
            const active = idx === activeIdx;
            const thumbLight = item.surface === 'light';
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToIndex(idx, true)}
                aria-label={`Select ${item.label}`}
                aria-pressed={active}
                className={`group relative aspect-[4/3] cursor-pointer overflow-hidden border transition-all duration-250 ${
                  thumbLight ? 'bg-white' : 'bg-[#030304]'
                } ${
                  active
                    ? 'border-[#F2F5FA] opacity-100'
                    : 'border-[#34363A] opacity-72 hover:border-[#9EA5B0] hover:opacity-100'
                }`}
              >
                <SafeImage
                  src={item.thumbnail || item.image}
                  alt={item.label}
                  loading="lazy"
                  objectPosition={item.objectPosition || fallbackPosition}
                  className={`h-full w-full ${
                    item.fit === 'contain' ? 'object-contain p-2' : 'object-cover'
                  } ${item.filterClass || ''}`}
                />
                <span
                  className={`absolute inset-x-0 bottom-0 truncate px-1.5 py-1 font-mono-archive text-[9.5px] tracking-[0.14em] uppercase ${
                    thumbLight
                      ? 'bg-[#111317]/78 text-[#F5F7FB]'
                      : 'bg-[#090A0D]/82 text-[#E8EBF0]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Full-Resolution Interactive Zoom Lightbox */}
      <ProductZoomViewer
        isOpen={zoomOpen}
        productName={productName}
        views={uniqueViews}
        activeIndex={activeIdx}
        onIndexChange={(idx) => {
          setActiveIdx(idx);
          pauseTemporarily();
        }}
        onClose={() => {
          setZoomOpen(false);
          pauseTemporarily();
        }}
      />
    </div>
  );
}
