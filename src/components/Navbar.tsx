import { AnimatePresence, motion, useAnimationControls } from 'framer-motion';
import { Menu, Search, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import type { AccountTab, AppView } from '../types/store';

interface NavbarProps {
  view: AppView;
  onGoHome: () => void;
  onGoCatalogue: () => void;
  onGoAccount: (tab?: AccountTab) => void;
  onGoAbout: () => void;
  onGoContact: () => void;
  onGoCart: () => void;
  onOpenSearch: () => void;
}

export function Navbar({
  view,
  onGoHome,
  onGoCatalogue,
  onGoAccount,
  onGoAbout,
  onGoContact,
  onGoCart,
  onOpenSearch,
}: NavbarProps) {
  const { itemCount, openDrawer } = useCart();
  const { isSignedIn, isAdmin, profile } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const bagControls = useAnimationControls();
  const prevCount = useRef(itemCount);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 32);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (itemCount > prevCount.current) {
      bagControls.start({
        scale: [1, 1.15, 1],
        transition: { duration: 0.34, ease: [0.16, 1, 0.3, 1] },
      });
    }
    prevCount.current = itemCount;
  }, [itemCount, bagControls]);

  const solidHeader = view !== 'home' || scrolled || mobileOpen;
  const monochromeHeroNav = view === 'home' && !solidHeader;
  const memberShortName = profile.fullName.trim().split(/\s+/)[0] || 'Account';

  const navItems: { label: string; active: boolean; action: () => void }[] = [
    { label: 'Home', active: view === 'home', action: onGoHome },
    {
      label: 'Shop',
      active: view === 'catalogue' || view === 'product',
      action: onGoCatalogue,
    },
    { label: 'About', active: view === 'about', action: onGoAbout },
    { label: 'Contact', active: view === 'contact', action: onGoContact },
  ];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        solidHeader
          ? 'border-b border-[#34363A]/85 bg-[#0C0E12]/96'
          : 'border-b border-transparent bg-gradient-to-b from-[#0E1014]/65 via-[#0E1014]/20 to-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:gap-8 sm:px-8 lg:h-[72px] lg:px-12">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => {
            setMobileOpen(false);
            onGoHome();
          }}
          className={`font-display shrink-0 cursor-pointer whitespace-nowrap text-[16px] font-medium tracking-[0.26em] transition-opacity hover:opacity-80 sm:text-[18px] sm:tracking-[0.3em] ${
            monochromeHeroNav ? 'text-[#F2F4F8]' : 'text-[#ECEEF2]'
          }`}
        >
          NYXDRIPSTORE
        </button>

        {/* Zone 2: Clean single-line text navigation */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-7 md:flex">
          {navItems.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.action}
              className={`group relative shrink-0 cursor-pointer whitespace-nowrap py-1 text-[11px] tracking-[0.2em] uppercase transition-colors ${
                item.active
                  ? 'text-[#FFFFFF]'
                  : monochromeHeroNav
                    ? 'text-[#CFD4DD]/78 hover:text-[#FFFFFF]'
                    : 'text-[#A6ACB8] hover:text-[#FFFFFF]'
              }`}
            >
              {item.label}
              <span
                aria-hidden="true"
                className={`absolute inset-x-0 bottom-0 h-[1px] bg-[#F2F4F8] transition-transform duration-200 ${
                  item.active ? 'scale-x-100' : 'origin-left scale-x-0 group-hover:scale-x-100'
                }`}
              />
            </button>
          ))}
        </nav>

        {/* Zone 3: Search + Minimal Account Outline Icon + Matching Silver Outline Bag Icon + Mobile Menu */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
          {isSignedIn && isAdmin && (
            <button
              type="button"
              onClick={() => window.location.assign('/admin')}
              className="hidden min-h-9 cursor-pointer items-center border border-[#7C8492]/45 px-3 text-[9px] tracking-[0.16em] text-[#E8EAF0] uppercase transition-colors hover:border-[#E8EAF0] hover:bg-[#E8EAF0] hover:text-[#090909] sm:inline-flex"
            >
              Admin
            </button>
          )}
          <button
            type="button"
            onClick={onOpenSearch}
            aria-label="Search collection"
            className="inline-flex h-10 w-9 cursor-pointer items-center justify-center text-[#D4D9E2] transition-colors hover:text-[#FFFFFF] focus-visible:text-[#FFFFFF] focus-visible:outline-none sm:w-10"
          >
            <Search size={17} strokeWidth={1.25} />
          </button>

          {/* Minimal sculptural account/profile outline icon matching the bag's silver stroke & proportions */}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onGoAccount('profile');
            }}
            aria-label={isSignedIn ? `Open account for ${profile.fullName}` : 'Sign in to account'}
            className={`group relative inline-flex h-10 w-9 cursor-pointer items-center justify-center transition-colors duration-250 hover:text-[#FFFFFF] focus-visible:text-[#FFFFFF] focus-visible:outline-none sm:w-10 ${
              view === 'account' ? 'text-[#FFFFFF]' : 'text-[#D8DCE4]'
            }`}
          >
            <svg
              width="19"
              height="20"
              viewBox="0 0 22 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0 overflow-visible"
            >
              <circle
                cx="11"
                cy="7.6"
                r="3.7"
                stroke="currentColor"
                strokeWidth="1.2"
                className="transition-transform duration-300 group-hover:-translate-y-[0.8px]"
              />
              <path
                d="M4.2 20.6C4.2 16.55 7.22 13.75 11 13.75C14.78 13.75 17.8 16.55 17.8 20.6"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              {isSignedIn && (
                <circle cx="17.2" cy="5.4" r="1.6" fill="currentColor" />
              )}
            </svg>
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-x-1.5 bottom-1 h-[1px] origin-left bg-gradient-to-r from-[#C8CCD4]/70 via-[#FFFFFF] to-transparent transition-transform duration-300 ease-out ${
                view === 'account'
                  ? 'scale-x-100'
                  : 'scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100'
              }`}
            />
          </button>

          {/* Matching futuristic silver outline shopping bag icon */}
          <motion.button
            animate={bagControls}
            type="button"
            onClick={openDrawer}
            aria-label={`Open shopping bag, ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
            className="group relative inline-flex h-10 cursor-pointer items-center gap-1.5 px-1.5 text-[#D8DCE4] transition-colors duration-250 hover:text-[#FFFFFF] focus-visible:text-[#FFFFFF] focus-visible:outline-none sm:gap-2"
          >
            <svg
              width="19"
              height="20"
              viewBox="0 0 22 24"
              fill="none"
              aria-hidden="true"
              className="shrink-0 overflow-visible"
            >
              <path
                d="M7.6 8.2V6.3C7.6 4.42 9.12 2.9 11 2.9C12.88 2.9 14.4 4.42 14.4 6.3V8.2"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinecap="round"
                className="nyx-bag-handle"
              />
              <path
                d="M4.2 8.2H17.8L19.15 20.4C19.22 21.02 18.74 21.55 18.12 21.55H3.88C3.26 21.55 2.78 21.02 2.85 20.4L4.2 8.2Z"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              <path
                d="M4.65 11.45H17.35"
                stroke="currentColor"
                strokeOpacity="0.32"
                strokeWidth="0.9"
              />
              <path
                d="M11 13.65L11.55 15.15L13.05 15.7L11.55 16.25L11 17.75L10.45 16.25L8.95 15.7L10.45 15.15L11 13.65Z"
                fill="currentColor"
                className="nyx-bag-glint opacity-70"
              />
            </svg>

            <span
              className={`font-mono-archive text-[11px] leading-none tracking-[0.06em] tabular-nums transition-colors duration-250 ${
                itemCount > 0
                  ? 'text-[#FFFFFF]'
                  : 'text-[#B2B8C4]/80 group-hover:text-[#F2F4F8]'
              }`}
            >
              {itemCount}
            </span>

            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-1 bottom-1 h-[1px] origin-left scale-x-0 bg-gradient-to-r from-[#C8CCD4]/70 via-[#FFFFFF] to-transparent transition-transform duration-300 ease-out group-hover:scale-x-100 group-focus-visible:scale-x-100"
            />
          </motion.button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="flex h-10 w-9 shrink-0 cursor-pointer items-center justify-center text-[#D8DCE4] transition-colors hover:text-[#FFFFFF] sm:w-10 md:hidden"
          >
            {mobileOpen ? <X size={19} strokeWidth={1.25} /> : <Menu size={19} strokeWidth={1.25} />}
          </button>
        </div>
      </div>

      {/* Smooth sliding mobile drawer navigation */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.nav
            key="mobile-drawer-nav"
            aria-label="Mobile Navigation"
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="border-t border-[#C8CDD6]/18 bg-[#0E1014] px-5 py-5 md:hidden"
          >
            <div className="flex flex-col divide-y divide-[#2C3038]">
              {[
                { label: 'Home', action: onGoHome, active: view === 'home' },
                {
                  label: 'Shop Collection',
                  action: onGoCatalogue,
                  active: view === 'catalogue' || view === 'product',
                },
                {
                  label: isSignedIn ? `Account (${memberShortName})` : 'Sign In / Account',
                  action: () => onGoAccount('profile'),
                  active: view === 'account',
                },
                { label: 'About Us', action: onGoAbout, active: view === 'about' },
                { label: 'Contact', action: onGoContact, active: view === 'contact' },
                {
                  label: `Shopping Bag (${itemCount})`,
                  action: onGoCart,
                  active: view === 'cart' || view === 'checkout',
                },
              ].map((item, idx) => (
                <motion.button
                  key={item.label}
                  type="button"
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.26, delay: idx * 0.035, ease: [0.16, 1, 0.3, 1] }}
                  onClick={() => {
                    setMobileOpen(false);
                    item.action();
                  }}
                  className={`flex min-h-[50px] cursor-pointer items-center justify-between text-left text-xs tracking-[0.22em] uppercase ${
                    item.active ? 'text-[#FFFFFF]' : 'text-[#C8CDD6]/78'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.active && <span aria-hidden="true" className="h-[1px] w-5 bg-[#FFFFFF]" />}
                </motion.button>
              ))}
            </div>
          </motion.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
