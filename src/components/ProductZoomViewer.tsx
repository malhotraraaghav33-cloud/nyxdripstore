import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Minus, Plus, RotateCcw, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ProductGalleryView } from '../types/store';

interface ProductZoomViewerProps {
  isOpen: boolean;
  productName: string;
  views: ProductGalleryView[];
  activeIndex: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.5;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function getTouchDistance(touches: React.TouchList): number {
  const dx = touches[0].clientX - touches[1].clientX;
  const dy = touches[0].clientY - touches[1].clientY;
  return Math.hypot(dx, dy);
}

/**
 * Interactive full-screen image zoom viewer matching NYXDRIP's chrome/obsidian aesthetic.
 * Supports mouse-wheel zoom, button controls, double-click/tap zoom, pinch-to-zoom on
 * mobile, drag/pan while zoomed, and swipe/keyboard navigation across multiple photos.
 */
export function ProductZoomViewer({
  isOpen,
  productName,
  views,
  activeIndex,
  onIndexChange,
  onClose,
}: ProductZoomViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; origX: number; origY: number } | null>(null);
  const pinchStartRef = useRef<{ distance: number; startZoom: number } | null>(null);
  const swipeStartXRef = useRef<number | null>(null);
  const lastTapRef = useRef<number>(0);

  const total = views.length;
  const currentView = views[activeIndex] || views[0];

  const clampOffset = useCallback((x: number, y: number, targetZoom: number) => {
    if (targetZoom <= 1.01) return { x: 0, y: 0 };
    const stage = stageRef.current;
    const maxX = stage ? (stage.clientWidth * (targetZoom - 1)) / 2 : 360 * (targetZoom - 1);
    const maxY = stage ? (stage.clientHeight * (targetZoom - 1)) / 2 : 360 * (targetZoom - 1);
    return {
      x: clamp(x, -maxX, maxX),
      y: clamp(y, -maxY, maxY),
    };
  }, []);

  const resetZoom = useCallback(() => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, []);

  const applyZoom = useCallback(
    (nextZoom: number) => {
      const clamped = clamp(Number(nextZoom.toFixed(2)), MIN_ZOOM, MAX_ZOOM);
      setZoom(clamped);
      setOffset((prev) => clampOffset(prev.x, prev.y, clamped));
    },
    [clampOffset],
  );

  const handlePrev = useCallback(() => {
    if (total <= 1) return;
    resetZoom();
    onIndexChange((activeIndex - 1 + total) % total);
  }, [activeIndex, onIndexChange, resetZoom, total]);

  const handleNext = useCallback(() => {
    if (total <= 1) return;
    resetZoom();
    onIndexChange((activeIndex + 1) % total);
  }, [activeIndex, onIndexChange, resetZoom, total]);

  // Reset zoom whenever viewer opens or active slide changes
  useEffect(() => {
    if (isOpen) {
      resetZoom();
    }
  }, [isOpen, activeIndex, resetZoom]);

  // Lock body scroll and wire keyboard shortcuts while open
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === 'ArrowRight') handleNext();
      else if (e.key === '+' || e.key === '=') applyZoom(zoom + ZOOM_STEP);
      else if (e.key === '-') applyZoom(zoom - ZOOM_STEP);
      else if (e.key === '0') resetZoom();
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose, handlePrev, handleNext, applyZoom, zoom, resetZoom]);

  // Native non-passive wheel listener for smooth mouse-wheel zoom on desktop
  useEffect(() => {
    if (!isOpen) return;
    const stage = stageRef.current;
    if (!stage) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.3 : -0.3;
      setZoom((prevZoom) => {
        const nextZoom = clamp(Number((prevZoom + delta).toFixed(2)), MIN_ZOOM, MAX_ZOOM);
        setOffset((prevOffset) => clampOffset(prevOffset.x, prevOffset.y, nextZoom));
        return nextZoom;
      });
    };
    stage.addEventListener('wheel', onWheel, { passive: false });
    return () => stage.removeEventListener('wheel', onWheel);
  }, [isOpen, clampOffset]);

  // Mouse pan (desktop)
  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: offset.x,
      origY: offset.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setOffset(clampOffset(dragStartRef.current.origX + dx, dragStartRef.current.origY + dy, zoom));
  };

  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    setIsDragging(false);
    dragStartRef.current = null;
  };

  // Touch pinch-to-zoom, pan when zoomed, swipe when 1x, and double-tap zoom
  const onTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2) {
      swipeStartXRef.current = null;
      dragStartRef.current = null;
      pinchStartRef.current = {
        distance: getTouchDistance(e.touches),
        startZoom: zoom,
      };
      return;
    }

    if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        if (zoom > 1.05) resetZoom();
        else applyZoom(2.4);
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;

      if (zoom > 1.02) {
        dragStartRef.current = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          origX: offset.x,
          origY: offset.y,
        };
      } else if (total > 1) {
        swipeStartXRef.current = e.touches[0].clientX;
      }
    }
  };

  const onTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 2 && pinchStartRef.current) {
      const dist = getTouchDistance(e.touches);
      const scaleFactor = dist / Math.max(pinchStartRef.current.distance, 1);
      const nextZoom = clamp(
        Number((pinchStartRef.current.startZoom * scaleFactor).toFixed(2)),
        MIN_ZOOM,
        MAX_ZOOM,
      );
      setZoom(nextZoom);
      setOffset((prev) => clampOffset(prev.x, prev.y, nextZoom));
      return;
    }

    if (e.touches.length === 1 && dragStartRef.current && zoom > 1.02) {
      const dx = e.touches[0].clientX - dragStartRef.current.x;
      const dy = e.touches[0].clientY - dragStartRef.current.y;
      setOffset(clampOffset(dragStartRef.current.origX + dx, dragStartRef.current.origY + dy, zoom));
    }
  };

  const onTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length < 2) pinchStartRef.current = null;

    if (swipeStartXRef.current !== null && e.changedTouches.length === 1 && zoom <= 1.02) {
      const deltaX = e.changedTouches[0].clientX - swipeStartXRef.current;
      if (Math.abs(deltaX) > 48) {
        if (deltaX < 0) handleNext();
        else handlePrev();
      }
    }
    swipeStartXRef.current = null;
    dragStartRef.current = null;
  };

  const isLightBackdrop = currentView?.surface === 'light';

  return (
    <AnimatePresence>
      {isOpen && currentView && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} image zoom viewer`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-50 flex flex-col bg-[#07080B]/96 text-[#F4F6FA]"
        >
          {/* Top Chrome Header Bar */}
          <div className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#DCE2EC]/14 px-4 sm:px-6 lg:px-8">
            <div className="min-w-0">
              <p className="font-mono-archive text-[10px] tracking-[0.24em] text-[#9EA5B0] uppercase">
                {total > 1
                  ? `${String(activeIndex + 1).padStart(2, '0')} / ${String(total).padStart(2, '0')} · `
                  : ''}
                {currentView.label}
              </p>
              <p className="font-display truncate text-lg tracking-[0.04em] text-[#F5F7FB] sm:text-xl">
                {productName}
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close image viewer"
              className="nyx-social-tile flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-xl text-[#F5F7FB]"
            >
              <X size={19} strokeWidth={1.7} />
            </button>
          </div>

          {/* Interactive Zoom Stage */}
          <div
            ref={stageRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            onTouchStart={onTouchStart}
            onTouchMove={onTouchMove}
            onTouchEnd={onTouchEnd}
            onDoubleClick={() => (zoom > 1.05 ? resetZoom() : applyZoom(2.4))}
            className={`relative flex flex-1 touch-none items-center justify-center overflow-hidden p-4 select-none sm:p-8 ${
              zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
            }`}
          >
            <div
              className={`relative flex max-h-full max-w-full items-center justify-center overflow-hidden transition-colors duration-300 ${
                isLightBackdrop
                  ? 'rounded-sm border border-[#E8EBF0]/25 bg-[#F5F6F8] p-2 sm:p-4'
                  : 'border border-[#DCE2EC]/16 bg-[#0C0E12]'
              }`}
              style={{
                transform: `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${zoom})`,
                transition:
                  isDragging || pinchStartRef.current
                    ? 'none'
                    : 'transform 0.24s cubic-bezier(0.16, 1, 0.3, 1)',
                willChange: 'transform',
              }}
            >
              <img
                src={currentView.fullImage || currentView.image}
                alt={`${productName} — ${currentView.label}`}
                draggable={false}
                decoding="async"
                className="max-h-[72svh] max-w-[90vw] object-contain sm:max-h-[74svh] sm:max-w-[82vw]"
              />
            </div>

            {/* Subtle Side Navigation Arrows (only when multiple unique images exist) */}
            {total > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePrev();
                  }}
                  aria-label="Previous product photo"
                  className="nyx-social-tile absolute top-1/2 left-3 z-10 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-[#F5F7FB] sm:left-6 sm:h-12 sm:w-12"
                >
                  <ChevronLeft size={20} strokeWidth={1.6} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleNext();
                  }}
                  aria-label="Next product photo"
                  className="nyx-social-tile absolute top-1/2 right-3 z-10 flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-xl text-[#F5F7FB] sm:right-6 sm:h-12 sm:w-12"
                >
                  <ChevronRight size={20} strokeWidth={1.6} />
                </button>
              </>
            )}
          </div>

          {/* Bottom Silver/Chrome Zoom Controls & Hints */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-[#DCE2EC]/14 px-4 py-3.5 sm:px-6 lg:px-8">
            <p className="hidden text-[11px] tracking-[0.14em] text-[#969EAE] uppercase sm:block">
              Scroll or double-click to zoom · Drag to pan{total > 1 ? ' · ← / → to switch' : ''}
            </p>
            <p className="text-[10.5px] tracking-[0.14em] text-[#969EAE] uppercase sm:hidden">
              Pinch or double-tap to zoom
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => applyZoom(zoom - ZOOM_STEP)}
                disabled={zoom <= MIN_ZOOM}
                aria-label="Zoom out"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#DCE2EC]/28 bg-[#14171D] text-[#F2F5FA] transition-colors hover:border-[#F2F5FA] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Minus size={15} strokeWidth={1.8} />
              </button>
              <span className="font-mono-archive w-14 text-center text-xs tracking-[0.08em] text-[#E6EBF3] tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => applyZoom(zoom + ZOOM_STEP)}
                disabled={zoom >= MAX_ZOOM}
                aria-label="Zoom in"
                className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#DCE2EC]/28 bg-[#14171D] text-[#F2F5FA] transition-colors hover:border-[#F2F5FA] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <Plus size={15} strokeWidth={1.8} />
              </button>
              <button
                type="button"
                onClick={resetZoom}
                disabled={zoom <= MIN_ZOOM && offset.x === 0 && offset.y === 0}
                aria-label="Reset zoom"
                className="ml-1 inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-[#DCE2EC]/24 bg-[#14171D] px-3 text-[10.5px] tracking-[0.16em] text-[#D2D7E0] uppercase transition-colors hover:border-[#F2F5FA] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-35"
              >
                <RotateCcw size={13} strokeWidth={1.6} />
                <span className="hidden sm:inline">Reset</span>
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
