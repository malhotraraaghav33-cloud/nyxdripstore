import { useCallback, useEffect, useRef, type ReactNode } from 'react';

interface TiltCard3DProps {
  children: ReactNode;
  className?: string;
  /** Maximum tilt angle in degrees on desktop fine-pointer devices */
  maxTilt?: number;
  /** Subtle metallic glare sweep following cursor */
  glare?: boolean;
  /** Optional subtle resting border tone via glare color preset */
  glareTone?: 'chrome' | 'wine' | 'ice';
}

const GLARE_GRADIENTS: Record<'chrome' | 'wine' | 'ice', string> = {
  chrome:
    'radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(235, 240, 248, 0.16) 0%, rgba(162, 178, 206, 0.06) 36%, transparent 66%)',
  wine:
    'radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(226, 232, 244, 0.14) 0%, rgba(117, 42, 66, 0.12) 40%, transparent 68%)',
  ice:
    'radial-gradient(circle at var(--gx, 50%) var(--gy, 50%), rgba(232, 239, 252, 0.16) 0%, rgba(86, 128, 198, 0.11) 40%, transparent 68%)',
};

/**
 * Lightweight GPU-only 3D perspective tilt wrapper for non-homepage cards and showcases.
 * - Updates transform directly via refs inside requestAnimationFrame (zero React re-renders).
 * - Automatically disables tilt on touch devices and prefers-reduced-motion users.
 */
export function TiltCard3D({
  children,
  className = '',
  maxTilt = 6,
  glare = true,
  glareTone = 'chrome',
}: TiltCard3DProps) {
  const outerRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const glareRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const enabledRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      enabledRef.current = finePointer.matches && !reduced.matches;
    };
    sync();
    finePointer.addEventListener?.('change', sync);
    reduced.addEventListener?.('change', sync);
    return () => {
      finePointer.removeEventListener?.('change', sync);
      reduced.removeEventListener?.('change', sync);
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const handleMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!enabledRef.current || e.pointerType === 'touch') return;
      const outer = outerRef.current;
      const inner = innerRef.current;
      if (!outer || !inner) return;

      const rect = outer.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      const rotY = (px - 0.5) * maxTilt * 2;
      const rotX = (0.5 - py) * maxTilt * 2;

      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = requestAnimationFrame(() => {
        inner.style.transition = 'transform 110ms cubic-bezier(0.22, 1, 0.36, 1)';
        inner.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg) translate3d(0, -3px, 12px)`;
        if (glare && glareRef.current) {
          glareRef.current.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
          glareRef.current.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
          glareRef.current.style.opacity = '1';
        }
        rafRef.current = null;
      });
    },
    [glare, maxTilt],
  );

  const handleLeave = useCallback(() => {
    const inner = innerRef.current;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (inner) {
      inner.style.transition = 'transform 360ms cubic-bezier(0.16, 1, 0.3, 1)';
      inner.style.transform = 'rotateX(0deg) rotateY(0deg) translate3d(0, 0, 0)';
    }
    if (glare && glareRef.current) {
      glareRef.current.style.opacity = '0';
    }
  }, [glare]);

  return (
    <div
      ref={outerRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      onPointerCancel={handleLeave}
      className={`nyx-tilt-stage ${className}`}
    >
      <div ref={innerRef} className="nyx-tilt-inner relative h-full w-full">
        {children}
        {glare && (
          <div
            ref={glareRef}
            aria-hidden="true"
            className="nyx-tilt-glare pointer-events-none absolute inset-0 z-20"
            style={{ backgroundImage: GLARE_GRADIENTS[glareTone] }}
          />
        )}
      </div>
    </div>
  );
}
