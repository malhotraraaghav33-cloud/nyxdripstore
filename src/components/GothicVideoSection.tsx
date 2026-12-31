import { motion, useReducedMotion } from 'framer-motion';
import { ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import defaultPosterImg from '../assets/videos/nyxdrip_live_poster.jpg';
import desktopCampaignVideo from '../assets/videos/nyxdrip_streetwear_campaign.mp4';
import mobileCampaignVideo from '../assets/videos/nyxdrip_streetwear_mobile.mp4';

interface GothicVideoSectionProps {
  videoSrc?: string;
  mobileVideoSrc?: string;
  posterSrc?: string;
  onExplore: () => void;
}

const EASE_EDITORIAL = [0.16, 1, 0.3, 1] as const;

/**
 * Restored Campaign Film Section with oversized "NOT MADE TO BLEND IN."
 * typography overlaid directly inside the live looping video frame.
 */
export function GothicVideoSection({
  videoSrc = desktopCampaignVideo,
  mobileVideoSrc = mobileCampaignVideo,
  posterSrc = defaultPosterImg,
  onExplore,
}: GothicVideoSectionProps) {
  const prefersReduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const sync = () => setIsMobileViewport(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  const activeSrc = isMobileViewport ? mobileVideoSrc : videoSrc;
  const [shouldLoadVideo, setShouldLoadVideo] = useState(
    () => typeof IntersectionObserver === 'undefined',
  );

  // Lazy-load campaign video only when scrolled near the viewport, and pause off-screen
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || typeof IntersectionObserver === 'undefined') {
      setShouldLoadVideo(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((entry) => entry.isIntersecting);
        if (visible) {
          setShouldLoadVideo(true);
        }
        const video = videoRef.current;
        if (!video) return;
        if (visible && !prefersReduced) {
          video.muted = true;
          const playPromise = video.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {
              // Autoplay may be blocked by OS low-power mode; poster frame remains clean.
            });
          }
        } else {
          video.pause();
        }
      },
      { rootMargin: '260px 0px', threshold: 0.01 },
    );
    observer.observe(section);

    return () => {
      observer.disconnect();
    };
  }, [prefersReduced]);

  useEffect(() => {
    if (!shouldLoadVideo) return;
    const video = videoRef.current;
    if (!video) return;
    video.load();
    if (prefersReduced) return;
    video.muted = true;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Poster frame remains clean if autoplay is blocked.
      });
    }
  }, [activeSrc, prefersReduced, shouldLoadVideo]);

  return (
    <section
      ref={sectionRef}
      id="manifesto"
      aria-label="Not Made To Blend In — Campaign Film"
      className="relative w-full overflow-hidden border-y border-[#C8CDD6]/16 bg-[#07080A]"
    >
      {/* Full-bleed Campaign Video Stage with responsive mobile portrait / desktop widescreen framing */}
      <div className="relative h-[74svh] min-h-[440px] max-h-[760px] w-full overflow-hidden bg-[#07080A] sm:h-auto sm:aspect-[16/9] sm:min-h-[500px] sm:max-h-[86svh]">
        <video
          ref={videoRef}
          key={shouldLoadVideo ? activeSrc : 'poster-only'}
          src={shouldLoadVideo ? activeSrc : undefined}
          poster={posterSrc}
          autoPlay={shouldLoadVideo && !prefersReduced}
          muted
          loop
          playsInline
          preload={shouldLoadVideo ? 'metadata' : 'none'}
          aria-hidden="true"
          className="h-full w-full object-cover object-center"
        />

        {/* Balanced cinematic scrims keeping actual video visible while ensuring headline readability */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(7,8,10,0.52)_0%,rgba(7,8,10,0.22)_34%,rgba(7,8,10,0.34)_66%,rgba(7,8,10,0.78)_100%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_78%_56%_at_50%_50%,rgba(7,8,10,0.44)_0%,rgba(7,8,10,0.16)_52%,transparent_80%)]"
        />

        {/* Monumental Overlaid Headline Directly Inside the Video Frame */}
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-between px-4 py-7 text-center sm:px-8 sm:py-10 lg:px-14 lg:py-12">
          <motion.p
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: -10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.65, ease: EASE_EDITORIAL }}
            className="font-mono-archive text-[10px] tracking-[0.34em] text-[#D8DEE8]/90 uppercase sm:text-[11px]"
          >
            Campaign Film
          </motion.p>

          <div className="flex w-full max-w-[1380px] flex-col items-center justify-center px-1">
            <h2
              className="font-display w-full select-none text-[clamp(2.55rem,11.6vw,9.4rem)] leading-[0.88] font-medium uppercase tracking-[-0.01em] drop-shadow-[0_10px_30px_rgba(0,0,0,0.72)]"
            >
              <span className="block overflow-hidden pb-1">
                <motion.span
                  initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: '105%' }}
                  whileInView={{ opacity: 1, y: '0%' }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.85, ease: EASE_EDITORIAL }}
                  className="nyx-luxury-wordmark block"
                >
                  Not Made
                </motion.span>
              </span>
              <span className="block overflow-hidden pt-0.5 pb-1">
                <motion.span
                  initial={prefersReduced ? { opacity: 1, y: 0 } : { opacity: 0, y: '105%' }}
                  whileInView={{ opacity: 1, y: '0%' }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.9, delay: 0.14, ease: EASE_EDITORIAL }}
                  className="font-editorial-italic nyx-luxury-wordmark block tracking-[0.005em]"
                >
                  To Blend In.
                </motion.span>
              </span>
            </h2>
          </div>

          <motion.button
            type="button"
            onClick={onExplore}
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            whileHover={{ y: -2, scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            transition={{ duration: 0.45, delay: 0.2, ease: EASE_EDITORIAL }}
            className="nyx-shop-cta group relative inline-flex min-h-[46px] cursor-pointer items-center gap-3 overflow-hidden rounded-[2px] px-6 py-2.5 text-[#F6F8FC] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F2F5FA] sm:min-h-[48px] sm:gap-3.5 sm:px-8 sm:py-3"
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
            <span className="relative z-[1] font-sans text-[11.5px] font-semibold tracking-[0.28em] uppercase sm:text-[12px]">
              Explore Collection
            </span>
          </motion.button>
        </div>
      </div>
    </section>
  );
}
