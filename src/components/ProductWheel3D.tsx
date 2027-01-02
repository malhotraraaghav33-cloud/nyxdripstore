import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { isProductInStock } from '../context/ProductsContext';
import { formatPrice, getCategoryLabel } from '../data/inventory';
import type { Product } from '../types/store';
import { SafeImage } from './SafeImage';

interface ProductWheel3DProps {
  products: Product[];
  categoryLabel: string;
  onSelectProduct: (product: Product) => void;
  /** Enables silky continuous rotation when idle (pauses on hover/drag/off-screen) */
  autoRotate?: boolean;
  /** Degrees per second during continuous auto-rotation */
  autoRotateSpeed?: number;
  /** When true, clicking any card (without dragging) opens its Product Detail Page directly */
  openOnCardClick?: boolean;
  /** Visual variant: 'chrome' for luminous pearl-chrome homepage showcase, 'catalogue' for archive */
  variant?: 'chrome' | 'catalogue';
  eyebrow?: string;
  title?: string;
  /** Compact, clutter-free dark header and placard for the post-"SHOP NOW" Best Sellers wheel */
  minimalHeader?: boolean;
  onViewAll?: () => void;
}

function shortestAngleDelta(from: number, to: number): number {
  let diff = ((to - from + 180) % 360) - 180;
  if (diff < -180) diff += 360;
  return diff;
}

/**
 * Computes responsive 3D arc-carousel transform metrics for a single card.
 * Keeps mobile (320px–430px) focused on a dead-centered hero card with subtle
 * side peeks of immediate neighbours — zero crowding or edge overlap.
 */
function computeCardMetrics(
  cardAngleDeg: number,
  count: number,
  viewportWidth: number,
  radius: number,
  isChrome: boolean,
): { transform: string; opacity: number; zIndex: number; interactive: boolean } {
  if (count <= 1) {
    return {
      transform: 'translate3d(0px, 0px, 0px) rotateY(0deg) scale(1)',
      opacity: 1,
      zIndex: 100,
      interactive: true,
    };
  }

  const delta = shortestAngleDelta(0, cardAngleDeg);
  const absDelta = Math.abs(delta);
  const angleStep = 360 / count;
  const slotOffset = delta / angleStep; // signed distance in card slots from center
  const absSlot = Math.abs(slotOffset);

  if (viewportWidth < 640) {
    // Dedicated mobile-first 3D arc: hero card centered, ±1 neighbours neatly tucked behind
    const cardWidth = Math.min(284, Math.max(216, viewportWidth * 0.76));
    const maxOffset = Math.min(viewportWidth * 0.44, cardWidth * 0.64 + 10);
    const clampedSlot = Math.max(-1.6, Math.min(1.6, slotOffset));
    const x = Math.sin((clampedSlot / 1.6) * (Math.PI / 2)) * maxOffset;
    const z = -Math.pow(Math.min(absSlot, 2), 1.35) * 115;
    const rotY = Math.max(-34, Math.min(34, -slotOffset * 26));
    const scale = Math.max(0.68, 1 - Math.min(absSlot, 2) * 0.19);

    let opacity = 0;
    if (absSlot <= 0.12) {
      opacity = 1;
    } else if (absSlot <= 1.25) {
      opacity = Math.max(0.36, 1 - absSlot * 0.48);
    } else if (absSlot < 1.65) {
      opacity = (1 - (absSlot - 1.25) / 0.4) * 0.36;
    }

    const zIndex = Math.round(100 - Math.min(absDelta, 180) * 0.5);
    return {
      transform: `translate3d(${x.toFixed(1)}px, 0px, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
      opacity,
      zIndex,
      interactive: absSlot <= 1.35,
    };
  }

  // Tablet / Desktop: smooth circular 3D ellipse keeping front card at z = 0 (never clipped vertically)
  const rad = (delta * Math.PI) / 180;
  const frontness = (Math.cos(rad) + 1) / 2;
  const minOp = isChrome ? 0.22 : 0.18;
  const opSpan = isChrome ? 0.78 : 0.82;
  const maxSpread = Math.min(viewportWidth * 0.44, radius * 1.12);
  const x = Math.sin(rad) * maxSpread;
  const z = (Math.cos(rad) - 1) * Math.min(260, radius * 0.65);
  const rotY = Math.max(-58, Math.min(58, -delta * 0.52));
  const scale = 0.68 + frontness * 0.32;
  const opacity = minOp + Math.pow(frontness, 1.55) * opSpan;
  const zIndex = Math.round(frontness * 100);

  return {
    transform: `translate3d(${x.toFixed(1)}px, 0px, ${z.toFixed(1)}px) rotateY(${rotY.toFixed(1)}deg) scale(${scale.toFixed(3)})`,
    opacity,
    zIndex,
    interactive: frontness > 0.22,
  };
}

export function ProductWheel3D({
  products,
  categoryLabel,
  onSelectProduct,
  autoRotate = false,
  autoRotateSpeed = 4.5,
  openOnCardClick = false,
  variant = 'catalogue',
  eyebrow,
  title,
  minimalHeader = false,
  onViewAll,
}: ProductWheel3DProps) {
  const count = products.length;
  const angleStep = count > 0 ? 360 / count : 360;
  const isChrome = variant === 'chrome';

  const [activeIndex, setActiveIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [layout, setLayout] = useState({ width: 390, radius: 360, compact: true });

  const sectionRef = useRef<HTMLElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const layoutRef = useRef({ width: 390, radius: 360, compact: true });
  const angleRef = useRef(0);
  const targetAngleRef = useRef(0);
  const velocityRef = useRef(0);
  const activeIndexRef = useRef(0);
  const isDraggingRef = useRef(false);
  const gestureIntentRef = useRef<'none' | 'horizontal' | 'vertical'>('none');
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const activePointerIdRef = useRef<number | null>(null);
  const isHoveringRef = useRef(false);
  const inViewRef = useRef(true);
  const lastInteractRef = useRef(0);
  const lastXRef = useRef(0);
  const lastMoveTimeRef = useRef(0);
  const dragDistanceRef = useRef(0);
  const animModeRef = useRef<'auto' | 'spring' | 'inertia'>(autoRotate ? 'auto' : 'spring');
  const rafRef = useRef(0);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedMotionRef.current = mq.matches;
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  // Direct GPU DOM updates — zero React re-renders during continuous rotation or drag
  const applyTransforms = useCallback(
    (deg: number) => {
      const { width, radius } = layoutRef.current;
      for (let idx = 0; idx < count; idx++) {
        const el = cardRefs.current[idx];
        if (!el) continue;
        const cardAngle = idx * angleStep + deg;
        const m = computeCardMetrics(cardAngle, count, width, radius, isChrome);
        el.style.transform = m.transform;
        el.style.opacity = m.opacity.toFixed(3);
        el.style.zIndex = String(m.zIndex);
        el.style.pointerEvents = m.interactive && m.opacity > 0.05 ? 'auto' : 'none';
        el.style.visibility = m.opacity < 0.02 ? 'hidden' : 'visible';
      }
    },
    [angleStep, count, isChrome],
  );

  // Responsive viewport listener (throttled and ignores height-only mobile URL-bar resizes)
  useEffect(() => {
    let lastWidth = -1;
    let resizeRaf = 0;

    const computeLayout = () => {
      const w = window.innerWidth;
      if (w === lastWidth) return;
      lastWidth = w;
      const compact = w < 640;
      let nextR = 380;
      if (count <= 1) {
        nextR = 0;
      } else if (count === 2) {
        nextR = compact ? 130 : 250;
      } else if (w < 640) {
        nextR = 160;
      } else if (w < 1024) {
        nextR = Math.min(340, Math.max(255, count * 40));
      } else {
        nextR = Math.min(440, Math.max(325, count * 50));
      }
      const nextLayout = { width: w, radius: nextR, compact };
      layoutRef.current = nextLayout;
      setLayout(nextLayout);
      applyTransforms(angleRef.current);
    };

    const onResize = () => {
      if (resizeRaf) return;
      resizeRaf = window.requestAnimationFrame(() => {
        resizeRaf = 0;
        computeLayout();
      });
    };

    computeLayout();
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      window.removeEventListener('resize', onResize);
      if (resizeRaf) window.cancelAnimationFrame(resizeRaf);
    };
  }, [applyTransforms, count]);

  // Reset wheel smoothly when product list changes
  useEffect(() => {
    angleRef.current = 0;
    targetAngleRef.current = 0;
    velocityRef.current = 0;
    activeIndexRef.current = 0;
    animModeRef.current = autoRotate ? 'auto' : 'spring';
    setActiveIndex(0);
    applyTransforms(0);
  }, [products, autoRotate, applyTransforms]);

  const computeClosestIndex = useCallback(
    (deg: number) => {
      if (count === 0) return 0;
      const raw = ((-deg % 360) + 360) % 360;
      return Math.round(raw / angleStep) % count;
    },
    [angleStep, count],
  );

  const syncActiveIndex = useCallback(
    (deg: number) => {
      const next = computeClosestIndex(deg);
      if (next !== activeIndexRef.current) {
        activeIndexRef.current = next;
        setActiveIndex(next);
      }
    },
    [computeClosestIndex],
  );

  // Smooth GPU-composited physics loop, automatically paused when scrolled off-screen
  useEffect(() => {
    if (count <= 1) return;
    let disposed = false;
    let prevTime = performance.now();

    const step = (now: number) => {
      if (disposed || !inViewRef.current || document.hidden) {
        rafRef.current = 0;
        return;
      }

      const dt = Math.min(0.05, (now - prevTime) / 1000);
      prevTime = now;

      if (!isDraggingRef.current) {
        const canAuto =
          autoRotate &&
          !reducedMotionRef.current &&
          !isHoveringRef.current &&
          now - lastInteractRef.current > 2400;

        if (animModeRef.current === 'inertia') {
          angleRef.current += velocityRef.current * dt;
          velocityRef.current *= Math.exp(-3.4 * dt);

          if (Math.abs(velocityRef.current) < 16) {
            const closest = computeClosestIndex(angleRef.current);
            const snap = -closest * angleStep;
            const delta = shortestAngleDelta(angleRef.current, snap);
            targetAngleRef.current = angleRef.current + delta;
            velocityRef.current = 0;
            animModeRef.current = 'spring';
          }
          applyTransforms(angleRef.current);
          syncActiveIndex(angleRef.current);
        } else if (animModeRef.current === 'spring') {
          const diff = targetAngleRef.current - angleRef.current;
          if (Math.abs(diff) > 0.08) {
            angleRef.current += diff * (1 - Math.exp(-8.5 * dt));
            applyTransforms(angleRef.current);
            syncActiveIndex(angleRef.current);
          } else {
            angleRef.current = targetAngleRef.current;
            applyTransforms(angleRef.current);
            syncActiveIndex(angleRef.current);
            if (canAuto) {
              animModeRef.current = 'auto';
            }
          }
        } else if (canAuto) {
          angleRef.current -= autoRotateSpeed * dt;
          applyTransforms(angleRef.current);
          syncActiveIndex(angleRef.current);
        }
      }

      rafRef.current = requestAnimationFrame(step);
    };

    const startLoop = () => {
      if (disposed || rafRef.current !== 0 || !inViewRef.current || document.hidden) return;
      prevTime = performance.now();
      rafRef.current = requestAnimationFrame(step);
    };

    const onVisibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      } else {
        startLoop();
      }
    };

    const sectionEl = sectionRef.current;
    const observer =
      sectionEl && typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(
            (entries) => {
              const visible = entries.some((entry) => entry.isIntersecting);
              inViewRef.current = visible;
              if (visible) {
                startLoop();
              } else {
                cancelAnimationFrame(rafRef.current);
                rafRef.current = 0;
              }
            },
            { rootMargin: '120px 0px', threshold: 0.01 },
          )
        : null;
    if (sectionEl && observer) {
      observer.observe(sectionEl);
    } else {
      startLoop();
    }
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      disposed = true;
      observer?.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    };
  }, [angleStep, applyTransforms, autoRotate, autoRotateSpeed, computeClosestIndex, count, syncActiveIndex]);

  const rotateToIndex = useCallback(
    (index: number) => {
      if (count <= 1) return;
      lastInteractRef.current = performance.now();
      const normIdx = ((index % count) + count) % count;
      const desired = -normIdx * angleStep;
      const delta = shortestAngleDelta(angleRef.current, desired);
      targetAngleRef.current = angleRef.current + delta;
      velocityRef.current = 0;
      animModeRef.current = 'spring';
      activeIndexRef.current = normIdx;
      setActiveIndex(normIdx);
    },
    [angleStep, count],
  );

  // Direction-locked swipe handling so vertical scrolling on mobile is never blocked
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    if ((e.target as HTMLElement).closest('button[data-wheel-control="true"]')) return;
    lastInteractRef.current = performance.now();
    gestureIntentRef.current = 'none';
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    lastXRef.current = e.clientX;
    lastMoveTimeRef.current = performance.now();
    dragDistanceRef.current = 0;
    velocityRef.current = 0;
    activePointerIdRef.current = e.pointerId;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current !== e.pointerId || count <= 1) return;
    if (gestureIntentRef.current === 'vertical') return;

    if (gestureIntentRef.current === 'none') {
      const totalDx = Math.abs(e.clientX - startXRef.current);
      const totalDy = Math.abs(e.clientY - startYRef.current);
      if (totalDy > 8 && totalDy > totalDx * 1.1) {
        gestureIntentRef.current = 'vertical';
        activePointerIdRef.current = null;
        return;
      }
      if (totalDx > 6 && totalDx > totalDy * 1.15) {
        gestureIntentRef.current = 'horizontal';
        isDraggingRef.current = true;
        lastInteractRef.current = performance.now();
        setIsDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // Ignore capture failures on older mobile browsers
        }
      } else {
        return;
      }
    }

    if (!isDraggingRef.current) return;
    const now = performance.now();
    const dx = e.clientX - lastXRef.current;
    const dt = Math.max(0.008, (now - lastMoveTimeRef.current) / 1000);
    lastXRef.current = e.clientX;
    lastMoveTimeRef.current = now;
    dragDistanceRef.current += Math.abs(dx);

    const sensitivity = layoutRef.current.compact ? 0.36 : 0.24;
    const dAngle = dx * sensitivity;
    angleRef.current += dAngle;
    const instVel = dAngle / dt;
    velocityRef.current = velocityRef.current * 0.4 + instVel * 0.6;
    applyTransforms(angleRef.current);
    syncActiveIndex(angleRef.current);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerIdRef.current === e.pointerId) {
      activePointerIdRef.current = null;
    }
    const wasHorizontal = isDraggingRef.current;
    gestureIntentRef.current = 'none';
    if (!wasHorizontal) return;

    isDraggingRef.current = false;
    lastInteractRef.current = performance.now();
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore release errors
    }

    if (Math.abs(velocityRef.current) > 26) {
      velocityRef.current = Math.max(-520, Math.min(520, velocityRef.current));
      animModeRef.current = 'inertia';
    } else {
      const closest = computeClosestIndex(angleRef.current);
      const snap = -closest * angleStep;
      const delta = shortestAngleDelta(angleRef.current, snap);
      targetAngleRef.current = angleRef.current + delta;
      animModeRef.current = 'spring';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (count <= 1) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      rotateToIndex(activeIndex + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      rotateToIndex(activeIndex - 1);
    } else if (e.key === 'Enter' && products[activeIndex]) {
      e.preventDefault();
      onSelectProduct(products[activeIndex]);
    }
  };

  if (count === 0) {
    return null;
  }

  const featured = products[activeIndex] || products[0];

  return (
    <section
      ref={sectionRef}
      id={isChrome ? 'best-sellers' : undefined}
      aria-label={title ? `${title} — Signature Archive` : `Archive Selection — ${categoryLabel}`}
      onMouseEnter={() => {
        isHoveringRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveringRef.current = false;
      }}
      className={`relative w-full overflow-x-clip ${
        isChrome
          ? 'surface-mercury-stage border-y border-[#14161A]/10 py-14 sm:py-22 lg:py-26'
          : 'border-b border-[#34363A]/60 py-10 sm:py-14'
      }`}
    >
      {/* Pre-softened radial light accents */}
      {isChrome ? (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -left-24 h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.68)_0%,rgba(220,226,236,0.22)_42%,transparent_72%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 bottom-0 h-[400px] w-[400px] rounded-full bg-[radial-gradient(circle,rgba(155,165,182,0.28)_0%,rgba(226,230,238,0.12)_48%,transparent_74%)]"
          />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_50%_at_50%_40%,rgba(191,194,199,0.085)_0%,transparent_66%),radial-gradient(ellipse_50%_38%_at_50%_88%,rgba(70,28,40,0.2)_0%,transparent_70%)]"
        />
      )}

      {/* Section Heading & Controls Row */}
      {minimalHeader ? (
        <div className="relative z-10 mx-auto mb-4 flex max-w-[1440px] flex-col items-center gap-2 px-4 sm:mb-6 sm:px-8 lg:px-12">
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="flex w-full max-w-md items-center justify-center gap-4"
          >
            <span
              aria-hidden="true"
              className="h-[1px] flex-1 bg-gradient-to-r from-transparent via-[#C8CDD6]/35 to-[#C8CDD6]/55"
            />
            <h2 className="font-display text-[11px] font-medium tracking-[0.34em] text-[#DCE2EE] uppercase sm:text-xs">
              {title || 'Best Sellers'}
            </h2>
            <span
              aria-hidden="true"
              className="h-[1px] flex-1 bg-gradient-to-l from-transparent via-[#C8CDD6]/35 to-[#C8CDD6]/55"
            />
          </motion.div>
        </div>
      ) : (
        <div className="relative z-10 mx-auto mb-5 flex max-w-[1440px] flex-col gap-3 px-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between sm:px-8 lg:px-12">
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          >
            {title ? (
              <>
                <p
                  className={`text-[10.5px] tracking-[0.28em] uppercase sm:text-[11px] ${
                    isChrome ? 'text-[#4E5562]' : 'text-[#9EA5B0]'
                  }`}
                >
                  {eyebrow || 'Signature Archive'}
                </p>
                <h2
                  className={`font-display mt-1.5 font-normal uppercase ${
                    isChrome
                      ? 'nyx-wordmark-dark text-[clamp(1.7rem,4vw,3rem)] leading-none tracking-[0.14em]'
                      : 'text-3xl tracking-[0.06em] text-[#E8E4DC] sm:text-4xl'
                  }`}
                >
                  {title}
                </h2>
              </>
            ) : (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] tracking-[0.2em] text-[#898B91]">
                <span className="text-[#E8E4DC]">Archive Selection</span>
                <span aria-hidden="true">·</span>
                <span>Swipe to explore</span>
              </div>
            )}
          </motion.div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end sm:gap-4">
            {onViewAll && (
              <button
                type="button"
                data-wheel-control="true"
                onClick={onViewAll}
                className={`group inline-flex min-h-[38px] cursor-pointer items-center gap-2 border-b pb-1 text-[10.5px] tracking-[0.22em] uppercase transition-colors sm:text-[11px] ${
                  isChrome
                    ? 'border-[#14161A]/35 text-[#1A1D24] hover:border-[#111317] hover:text-[#090A0D]'
                    : 'border-[#C8CCD4]/35 text-[#D4D8DF] hover:border-[#F6F7F9] hover:text-[#F6F7F9]'
                }`}
              >
                <span>View Full Collection</span>
                <ArrowRight
                  size={13}
                  strokeWidth={1.5}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </button>
            )}

            <div className="flex items-center gap-2">
              <span
                className={`font-mono-archive mr-1 text-[11px] tracking-[0.1em] tabular-nums ${
                  isChrome ? 'text-[#4E5562]' : 'text-[#AEB4BE]'
                }`}
              >
                {String(activeIndex + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}
              </span>

              {count > 1 && (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-wheel-control="true"
                    onClick={() => rotateToIndex(activeIndex - 1)}
                    aria-label="Previous piece"
                    className={`flex h-10 w-10 cursor-pointer items-center justify-center border transition-colors sm:h-9 sm:w-9 ${
                      isChrome
                        ? 'border-[#14161A]/18 bg-white/85 text-[#1A1D24] hover:border-[#111317] hover:bg-white'
                        : 'border-[#34363A] bg-[#19191B]/90 text-[#E8E4DC] hover:border-[#BFC2C7] hover:bg-[#461C28]'
                    }`}
                  >
                    <ChevronLeft size={16} strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    data-wheel-control="true"
                    onClick={() => rotateToIndex(activeIndex + 1)}
                    aria-label="Next piece"
                    className={`flex h-10 w-10 cursor-pointer items-center justify-center border transition-colors sm:h-9 sm:w-9 ${
                      isChrome
                        ? 'border-[#14161A]/18 bg-white/85 text-[#1A1D24] hover:border-[#111317] hover:bg-white'
                        : 'border-[#34363A] bg-[#19191B]/90 text-[#E8E4DC] hover:border-[#BFC2C7] hover:bg-[#461C28]'
                    }`}
                  >
                    <ChevronRight size={16} strokeWidth={1.5} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Isolated 3D Visual Stage — strictly clipped so cards NEVER bleed onto text below */}
      <div
        tabIndex={0}
        onKeyDown={handleKeyDown}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`wheel-stage-3d relative isolate z-0 mx-auto flex w-full max-w-[1440px] select-none items-center justify-center overflow-hidden touch-pan-y focus-visible:outline-1 focus-visible:outline-[#14161A] ${
          minimalHeader
            ? 'h-[256px] sm:h-[316px] lg:h-[364px]'
            : 'h-[238px] sm:h-[296px] lg:h-[338px]'
        } ${count > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-default'}`}
      >
        {/* Sculptural elliptical reflection plinth beneath cards */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-[84%] left-1/2 h-[120px] w-[min(90vw,860px)] -translate-x-1/2 -translate-y-1/2 rounded-[100%] border [transform:rotateX(76deg)] sm:top-[82%] sm:h-[180px] ${
            isChrome
              ? 'border-[#1A1D24]/14 bg-[radial-gradient(ellipse_at_center,rgba(20,24,32,0.12)_0%,rgba(255,255,255,0.42)_44%,transparent_74%)]'
              : 'border-[#34363A]/85 bg-[radial-gradient(ellipse_at_center,rgba(70,28,40,0.22)_0%,rgba(25,25,27,0.3)_46%,transparent_72%)]'
          }`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-[84%] left-1/2 h-[88px] w-[min(70vw,640px)] -translate-x-1/2 -translate-y-1/2 rounded-[100%] border [transform:rotateX(76deg)] sm:top-[82%] sm:h-[136px] ${
            isChrome ? 'border-white/75' : 'border-[#E2E5EA]/18'
          }`}
        />

        {/* Pure Image Plates — no text overlaid inside rotating cards so neighbours can NEVER overlap names/prices */}
        <div
          className={`wheel-ring-3d relative aspect-[4/3] ${
            minimalHeader
              ? 'w-[min(76vw,284px)] sm:w-[356px] lg:w-[412px]'
              : 'w-[min(72vw,264px)] sm:w-[320px] lg:w-[368px]'
          }`}
        >
          {products.map((product, idx) => {
            const isFront = idx === activeIndex;
            const inStock = isProductInStock(product);
            const leadView = product.gallery[0];
            const isLightSurface = leadView?.surface === 'light';
            const initCardAngle = idx * angleStep;
            const initMetrics = computeCardMetrics(
              initCardAngle,
              count,
              layout.width,
              layout.radius,
              isChrome,
            );

            return (
              <div
                key={product.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (dragDistanceRef.current > 8) return;
                  if (openOnCardClick || isFront || count === 1) {
                    onSelectProduct(product);
                  } else {
                    rotateToIndex(idx);
                  }
                }}
                style={{
                  transform: initMetrics.transform,
                  opacity: initMetrics.opacity,
                  zIndex: initMetrics.zIndex,
                  pointerEvents: initMetrics.interactive && initMetrics.opacity > 0.05 ? 'auto' : 'none',
                  visibility: initMetrics.opacity < 0.02 ? 'hidden' : 'visible',
                }}
                className="wheel-card-3d absolute inset-0 cursor-pointer"
                role="button"
                tabIndex={-1}
                aria-label={`View ${product.name} — ${formatPrice(product.price)}`}
              >
                <div
                  className={`group relative h-full w-full overflow-hidden border transition-colors duration-250 ${
                    isLightSurface ? 'bg-white' : 'bg-[#030304]'
                  } ${
                    isFront
                      ? isChrome
                        ? 'border-[#111317]/38 shadow-[0_22px_44px_rgba(14,17,24,0.28)]'
                        : 'border-[#D4D8DF]/75 shadow-[0_22px_48px_rgba(0,0,0,0.75)]'
                      : isChrome
                        ? 'border-[#14161A]/15 shadow-[0_10px_22px_rgba(18,22,30,0.14)]'
                        : 'border-[#34363A] hover:border-[#C8CCD4]/50'
                  }`}
                >
                  <SafeImage
                    src={product.thumbnail || product.image}
                    alt={product.name}
                    objectPosition={product.imagePosition}
                    loading={count <= 7 || idx <= 2 || idx === count - 1 ? 'eager' : 'lazy'}
                    fallbackTitle={product.name}
                    className={`pointer-events-none h-full w-full object-contain transition-transform duration-500 group-hover:scale-[1.04] ${
                      minimalHeader ? 'p-1.5 sm:p-2' : 'p-2.5 sm:p-3.5'
                    } ${!inStock ? 'grayscale brightness-75' : ''}`}
                  />
                  {!inStock && (
                    <span className="pointer-events-none absolute top-2.5 left-2.5 border border-[#C496A4]/50 bg-[#090A0D]/82 px-2 py-0.5 font-mono-archive text-[9px] tracking-[0.16em] text-[#F2D9E0] uppercase">
                      Out of Stock
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Pagination Indicator Dots on Mobile */}
      {count > 1 && (
        <div
          role="group"
          aria-label="Choose featured piece"
          className="relative z-10 mt-3 flex items-center justify-center gap-1.5 px-4 sm:hidden"
        >
          {products.map((product, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={product.id}
                type="button"
                data-wheel-control="true"
                onClick={() => rotateToIndex(idx)}
                aria-label={`Show ${product.name}`}
                aria-pressed={active}
                className={`h-1.5 cursor-pointer rounded-full transition-all duration-300 ${
                  active
                    ? isChrome
                      ? 'w-6 bg-[#111317]'
                      : 'w-6 bg-[#F2F5FA]'
                    : isChrome
                      ? 'w-2 bg-[#111317]/24'
                      : 'w-2 bg-[#F2F5FA]/26'
                }`}
              />
            );
          })}
        </div>
      )}

      {/* Completely Separate Focused Piece Placard — wraps cleanly, zero overlap at 320px–430px+ */}
      <div className="relative z-10 mx-auto mt-5 max-w-[1440px] px-4 sm:mt-7 sm:px-8 lg:px-12">
        <div
          className={`mx-auto mb-5 h-[1px] max-w-3xl sm:mb-6 ${
            isChrome
              ? 'bg-gradient-to-r from-transparent via-[#14161A]/20 to-transparent'
              : 'chrome-rule opacity-75'
          }`}
        />
        <AnimatePresence mode="wait">
          <motion.div
            key={featured.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={`flex flex-col items-stretch gap-4 sm:flex-row sm:items-end sm:justify-between ${
              isChrome
                ? 'border border-[#14161A]/12 bg-white/88 px-4 py-4 sm:px-7 sm:py-5'
                : 'border border-[#34363A]/75 bg-[#0D0E11]/92 px-4 py-4 sm:border-0 sm:bg-transparent sm:px-0 sm:py-0'
            }`}
          >
            <div className="min-w-0 text-center sm:text-left">
              {!minimalHeader && (
                <p
                  className={`text-[10.5px] leading-relaxed tracking-[0.16em] uppercase sm:text-[11px] ${
                    isChrome ? 'text-[#4E5562]' : 'text-[#9EA5B0]'
                  }`}
                >
                  {getCategoryLabel(featured.category)} · {featured.sku} ·{' '}
                  <span
                    className={
                      isProductInStock(featured)
                        ? isChrome
                          ? 'text-[#181B21]'
                          : 'text-[#D2D6DE]'
                        : isChrome
                          ? 'text-[#8C3B50]'
                          : 'text-[#C496A4]'
                    }
                  >
                    {isProductInStock(featured) ? 'In Stock' : 'Out of Stock'}
                  </span>
                </p>
              )}
              <h3
                className={`font-display break-words font-normal tracking-[0.04em] ${
                  minimalHeader
                    ? 'text-[clamp(1.1rem,4.5vw,1.35rem)] leading-snug text-[#F5F5F7]'
                    : `mt-1.5 text-[clamp(1.2rem,5vw,1.55rem)] leading-tight ${
                        isChrome ? 'text-[#111317]' : 'text-[#F5F5F7]'
                      }`
                }`}
              >
                {featured.name}
              </h3>
              {!minimalHeader && featured.subtitle && (
                <p
                  className={`mt-1 break-words text-xs leading-relaxed ${
                    isChrome ? 'text-[#525866]' : 'text-[#9EA5B0]'
                  }`}
                >
                  {featured.subtitle}
                </p>
              )}
            </div>

            <div
              className={`flex flex-wrap items-center justify-between gap-3 border-t pt-3.5 sm:w-auto sm:flex-nowrap sm:justify-end sm:gap-6 sm:border-t-0 sm:pt-0 ${
                isChrome ? 'border-[#14161A]/12' : 'border-[#C8CDD6]/16'
              }`}
            >
              <div className="flex shrink-0 items-baseline gap-2">
                <span
                  className={`font-mono-archive whitespace-nowrap text-lg tabular-nums ${
                    isChrome ? 'text-[#111317]' : 'text-[#F5F5F7]'
                  }`}
                >
                  {formatPrice(featured.price)}
                </span>
                {featured.originalPrice && featured.originalPrice > featured.price && (
                  <>
                    <span className="font-mono-archive whitespace-nowrap text-xs text-[#6B7280] line-through tabular-nums">
                      {formatPrice(featured.originalPrice)}
                    </span>
                    <span
                      className={`font-mono-archive whitespace-nowrap text-[10px] tracking-[0.14em] ${
                        isChrome ? 'text-[#111317]' : 'text-[#D2D6DE]'
                      }`}
                    >
                      -{Math.round(((featured.originalPrice - featured.price) / featured.originalPrice) * 100)}%
                    </span>
                  </>
                )}
              </div>
              <button
                type="button"
                data-wheel-control="true"
                onClick={() => onSelectProduct(featured)}
                className={`group inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap border px-5 text-[11px] tracking-[0.2em] uppercase transition-colors duration-200 sm:px-6 ${
                  isChrome
                    ? 'border-[#111317] bg-[#111317] text-[#F5F6F8] hover:bg-transparent hover:text-[#111317]'
                    : 'border-[#BFC2C7]/60 bg-[#19191B] text-[#E8E4DC] hover:border-[#F6F7F9] hover:bg-[#F6F7F9] hover:text-[#090909]'
                }`}
              >
                <span>View Piece</span>
                <ArrowRight
                  size={13}
                  strokeWidth={1.5}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </button>
            </div>
          </motion.div>
        </AnimatePresence>

        {isChrome && count > 1 && (
          <p className="mt-4 text-center text-[10px] tracking-[0.22em] text-[#5B6270] uppercase">
            Swipe sideways to browse · Tap any piece to view
          </p>
        )}
      </div>
    </section>
  );
}
