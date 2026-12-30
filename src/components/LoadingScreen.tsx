import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';

interface LoadingScreenProps {
  onComplete: () => void;
}

const BRAND_LETTERS = 'NYXDRIPSTORE'.split('');

/**
 * Custom NYXDRIPSTORE loading experience — completely distinct from the homepage
 * 3D rotating emblem. Uses a chrome light-slit aperture, custom geometric iris-linework
 * drafting SVG, letter-by-letter metallic light-sweep reveal, floor reflection, and
 * split cinema shutter exit onto pure #000000.
 */
export function LoadingScreen({ onComplete }: LoadingScreenProps) {
  const [phase, setPhase] = useState<'slit' | 'reveal' | 'sweep' | 'exit'>('slit');

  useEffect(() => {
    const prefersReduced =
      window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      const quick = window.setTimeout(() => {
        setPhase('exit');
        window.setTimeout(onComplete, 260);
      }, 480);
      return () => window.clearTimeout(quick);
    }

    let alive = true;
    const tReveal = window.setTimeout(() => alive && setPhase('reveal'), 420);
    const tSweep = window.setTimeout(() => alive && setPhase('sweep'), 1620);
    const tExit = window.setTimeout(() => alive && setPhase('exit'), 2460);
    const tDone = window.setTimeout(() => alive && onComplete(), 3260);

    return () => {
      alive = false;
      window.clearTimeout(tReveal);
      window.clearTimeout(tSweep);
      window.clearTimeout(tExit);
      window.clearTimeout(tDone);
    };
  }, [onComplete]);

  return (
    <AnimatePresence>
      {phase !== 'exit' && (
        <motion.div
          key="nyx-chrome-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 1, transition: { duration: 0.78 } }}
          className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-transparent"
          role="status"
          aria-live="polite"
          aria-label="Entering NYXDRIPSTORE"
        >
          {/* Split cinema shutter panels (part cleanly on exit to reveal live 3D hero) */}
          <motion.div
            initial={{ y: '0%' }}
            exit={{
              y: '-100%',
              transition: { duration: 0.76, ease: [0.76, 0, 0.24, 1] },
            }}
            className="pointer-events-none absolute inset-x-0 top-0 h-1/2 border-b border-[#C0C0C0]/25 bg-[#000000]"
          />
          <motion.div
            initial={{ y: '0%' }}
            exit={{
              y: '100%',
              transition: { duration: 0.76, ease: [0.76, 0, 0.24, 1] },
            }}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 border-t border-[#C0C0C0]/25 bg-[#000000]"
          />

          {/* Ambient monochrome chrome lighting stage */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: phase === 'slit' ? 0.4 : 0.92 }}
            exit={{ opacity: 0, transition: { duration: 0.4 } }}
            transition={{ duration: 0.7 }}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_55%_42%_at_50%_50%,rgba(192,192,192,0.12)_0%,rgba(36,36,36,0.08)_46%,transparent_76%)]"
          />

          {/* Center-out metallic light slit across the black horizon */}
          <motion.div
            aria-hidden="true"
            initial={{ scaleX: 0, opacity: 0 }}
            animate={
              phase === 'slit'
                ? { scaleX: 1, opacity: 1 }
                : phase === 'sweep'
                  ? { scaleX: 1.15, opacity: 0.85 }
                  : { scaleX: 0.92, opacity: 0.28 }
            }
            exit={{ scaleX: 1.4, opacity: 0, transition: { duration: 0.35 } }}
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute inset-x-0 top-1/2 h-[1px] -translate-y-1/2 bg-gradient-to-r from-transparent via-[#F5F5F5] to-transparent shadow-[0_0_24px_rgba(232,232,232,0.55)]"
          />

          {/* Main Loader Stage Content */}
          <motion.div
            exit={{ opacity: 0, scale: 1.04, transition: { duration: 0.34, ease: [0.22, 1, 0.36, 1] } }}
            className="relative z-10 flex w-full max-w-[1280px] flex-col items-center justify-center px-6"
          >
            {/* Custom Emblem-Inspired Silver Linework Blueprint (Distinct from 3D hero logo) */}
            <svg
              width="86"
              height="86"
              viewBox="0 0 120 120"
              fill="none"
              aria-hidden="true"
              className="mb-8 text-[#F5F5F5] sm:mb-10 sm:h-[104px] sm:w-[104px]"
            >
              {/* Outer orbital arc segments */}
              <motion.circle
                cx="60"
                cy="60"
                r="40"
                stroke="#C0C0C0"
                strokeOpacity="0.45"
                strokeWidth="0.7"
                strokeDasharray="110 26 88 28"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 1.05, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
              />
              {/* Four-point cardinal star geometry drawing symmetrically */}
              <motion.path
                d="M60 6 L64 51 L114 60 L64 69 L60 114 L56 69 L6 60 L56 51 Z"
                stroke="#E8E8E8"
                strokeWidth="0.9"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 1.15, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              />
              {/* Inner almond eye aperture */}
              <motion.path
                d="M36 60 Q60 44 84 60 Q60 76 36 60 Z"
                stroke="#F5F5F5"
                strokeWidth="0.9"
                initial={{ pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.9, delay: 0.55, ease: [0.22, 1, 0.36, 1] }}
              />
              {/* Central iris ring */}
              <motion.circle
                cx="60"
                cy="60"
                r="6.2"
                stroke="#F5F5F5"
                strokeWidth="1"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.95, ease: [0.16, 1, 0.3, 1] }}
              />
              <motion.circle
                cx="60"
                cy="60"
                r="2"
                fill="#F5F5F5"
                initial={{ scale: 0, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.35, delay: 1.15 }}
              />
            </svg>

            {/* Monumental NYXDRIPSTORE Letter-by-Letter Chrome Reveal */}
            <div className="relative max-w-full overflow-hidden py-2">
              <div className="flex items-center justify-center" aria-hidden="true">
                {BRAND_LETTERS.map((letter, idx) => (
                  <span key={`${letter}-${idx}`} className="inline-block overflow-hidden">
                    <motion.span
                      initial={{ y: '115%', opacity: 0 }}
                      animate={
                        phase === 'slit'
                          ? { y: '115%', opacity: 0 }
                          : { y: '0%', opacity: 1 }
                      }
                      transition={{
                        duration: 0.62,
                        delay: idx * 0.048,
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="font-display chrome-wordmark inline-block px-[0.025em] text-[clamp(1.45rem,6vw,4.95rem)] leading-none font-medium tracking-[0.14em] select-none sm:px-[0.04em] sm:tracking-[0.22em]"
                    >
                      {letter}
                    </motion.span>
                  </span>
                ))}
              </div>

              {/* Intense chrome sheen flare wiping across the wordmark right before shutter split */}
              <motion.div
                aria-hidden="true"
                initial={{ x: '-120%', opacity: 0 }}
                animate={
                  phase === 'sweep'
                    ? { x: '130%', opacity: [0, 0.95, 0] }
                    : { x: '-120%', opacity: 0 }
                }
                transition={{ duration: 0.78, ease: [0.22, 1, 0.36, 1] }}
                className="pointer-events-none absolute inset-y-0 left-0 w-1/3 skew-x-[-20deg] bg-gradient-to-r from-transparent via-[#F5F5F5]/65 to-transparent"
              />
            </div>

            {/* Subtle Mirrored Floor Reflection beneath NYXDRIPSTORE */}
            <motion.div
              aria-hidden="true"
              initial={{ opacity: 0 }}
              animate={{ opacity: phase === 'slit' ? 0 : 0.2 }}
              transition={{ duration: 0.9, delay: 0.35 }}
              className="pointer-events-none -mt-1.5 flex scale-y-[-1] select-none items-center justify-center overflow-hidden [mask-image:linear-gradient(to_bottom,rgba(0,0,0,0.42),transparent_72%)]"
            >
              <span className="font-display text-[clamp(1.45rem,6vw,4.95rem)] leading-none font-medium tracking-[0.14em] text-[#C0C0C0] blur-[2.2px] sm:tracking-[0.22em]">
                NYXDRIPSTORE
              </span>
            </motion.div>

            {/* Restrained silver hairline accent bar (NO numeric percentage counter) */}
            <div className="mt-7 h-[1px] w-32 overflow-hidden bg-[#242424] sm:w-44">
              <motion.div
                initial={{ scaleX: 0 }}
                animate={phase === 'slit' ? { scaleX: 0.15 } : phase === 'reveal' ? { scaleX: 0.75 } : { scaleX: 1 }}
                transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
                className="h-full w-full origin-center bg-gradient-to-r from-transparent via-[#E8E8E8] to-transparent"
              />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
