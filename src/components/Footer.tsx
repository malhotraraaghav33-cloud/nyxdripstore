import { motion } from 'framer-motion';
import { Check, Mail } from 'lucide-react';
import { useState } from 'react';
import { useDemoCustomer } from '../context/DemoCustomerContext';
import { OFFICIAL_CONTACT } from '../data/contact';
import type { AccessoryCategoryId, AccountTab, PolicyTab } from '../types/store';
import { SocialLinks } from './SocialLinks';

interface FooterProps {
  onGoHome: () => void;
  onGoCatalogue: (category?: AccessoryCategoryId) => void;
  onGoCart: () => void;
  onGoAccount?: (tab?: AccountTab) => void;
  onGoAbout?: () => void;
  onGoContact?: () => void;
  onGoPolicies?: (tab?: PolicyTab) => void;
  hideNewsletter?: boolean;
}

const FOOTER_CATEGORIES: { id: AccessoryCategoryId; label: string }[] = [
  { id: 'necklaces', label: 'Necklaces' },
  { id: 'cross-pendants', label: 'Pendants' },
  { id: 'wallets', label: 'Wallets' },
  { id: 'bracelets', label: 'Bracelets' },
  { id: 'earrings', label: 'Studs & Earrings' },
  { id: 'rings', label: 'Rings' },
  { id: 'glasses', label: 'Glasses' },
  { id: 'caps', label: 'Caps' },
  { id: 'other-accessories', label: 'Accessories' },
];

export function Footer({
  onGoHome,
  onGoCatalogue,
  onGoCart,
  onGoAccount,
  onGoAbout,
  onGoContact,
  onGoPolicies,
  hideNewsletter = false,
}: FooterProps) {
  const { newsletterEmail, subscribeNewsletter } = useDemoCustomer();
  const [emailInput, setEmailInput] = useState('');
  const [emailError, setEmailError] = useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim() || !emailInput.includes('@')) {
      setEmailError('Enter a valid email address.');
      return;
    }
    setEmailError('');
    subscribeNewsletter(emailInput.trim());
    setEmailInput('');
  };

  return (
    <footer className="nyx-footer-surface relative overflow-hidden border-t border-[#C8CDD6]/18 bg-[#08090B] text-[#E8E4DC]">
      {/* Top metallic hairline shimmer rule */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-[1px] w-full bg-gradient-to-r from-transparent via-[#E8EBF0]/48 to-transparent"
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-14 sm:px-8 sm:pt-18 lg:px-12 lg:pt-22">
        {/* Optional compact newsletter strip on secondary pages */}
        {!hideNewsletter && (
          <div className="mb-14 grid grid-cols-1 items-end gap-8 border-b border-[#C8CDD6]/14 pb-12 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <p className="font-mono-archive text-[10px] tracking-[0.28em] text-[#9EA5B0] uppercase">
                Newsletter
              </p>
              <h2 className="font-display mt-2 text-2xl font-normal tracking-[0.08em] text-[#F5F5F7] uppercase sm:text-3xl">
                Store Updates
              </h2>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-[#8D939E]">
                Leave your email for future store updates.
              </p>
            </div>

            <div className="lg:col-span-6 lg:flex lg:justify-end">
              {newsletterEmail ? (
                <div className="flex w-full max-w-md items-center gap-2.5 border border-[#C8CDD6]/40 bg-[#121418] px-4 py-3 text-xs text-[#E8EBF0]">
                  <Check size={14} strokeWidth={1.8} />
                  <span>Subscribed {newsletterEmail}.</span>
                </div>
              ) : (
                <form onSubmit={handleSubscribe} className="w-full max-w-md">
                  <div className="flex flex-col gap-2.5 sm:flex-row">
                    <input
                      type="email"
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="Enter your email"
                      aria-label="Email address for newsletter"
                      className="min-h-[44px] flex-1 border border-[#34363A] bg-[#0E1014] px-3.5 text-xs text-[#F5F5F7] placeholder:text-[#898B91]/70 focus:border-[#C8CDD6] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[44px] shrink-0 cursor-pointer border border-[#E8EBF0] bg-[#E8EBF0] px-6 text-xs font-medium tracking-[0.16em] text-[#090909] uppercase transition-colors hover:bg-[#1E2128] hover:text-[#F6F7F9]"
                    >
                      Subscribe
                    </button>
                  </div>
                  {emailError && <p className="mt-2 text-[11px] text-[#C496A4]">{emailError}</p>}
                </form>
              )}
            </div>
          </div>
        )}

        {/* Editorial Navigation Columns */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10"
        >
          {/* Left editorial statement */}
          <div className="col-span-2 lg:col-span-4">
            <p className="font-mono-archive text-[10px] tracking-[0.26em] text-[#9EA5B0] uppercase">
              {OFFICIAL_CONTACT.brand} · New Delhi, India
            </p>
            <p className="mt-4 max-w-xs text-sm leading-[1.78] text-[#A2A8B4]">
              Dark streetwear and statement accessories curated inside a stark monochrome
              storefront.
            </p>
            <div className="mt-6 space-y-2 border-t border-[#C8CDD6]/12 pt-5 text-xs leading-[1.7] text-[#969EAE]">
              <p>
                <span className="text-[#6F7684]">Owner: </span>
                <span className="text-[#C8CDD6]">{OFFICIAL_CONTACT.owner}</span>
              </p>
              <address className="not-italic text-[#9EA5B0]">
                {OFFICIAL_CONTACT.addressLine1}
                <br />
                {OFFICIAL_CONTACT.addressLine2}
              </address>
            </div>
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10.5px] tracking-[0.18em] text-[#C8CDD6] uppercase">
              <span>Free Shipping Above ₹999</span>
              <span aria-hidden="true" className="text-[#5C6270]">·</span>
              <span>Pan India Delivery</span>
            </div>
          </div>

          {/* Explore */}
          <div className="lg:col-span-2">
            <p className="font-mono-archive mb-4 text-[10px] tracking-[0.24em] text-[#7E8591] uppercase">
              Explore
            </p>
            <ul className="space-y-2.5 text-[13px] text-[#C5CAD4]">
              <li>
                <button type="button" onClick={onGoHome} className="cursor-pointer transition-colors hover:text-[#FFFFFF]">
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onGoCatalogue('all')}
                  className="cursor-pointer transition-colors hover:text-[#FFFFFF]"
                >
                  Shop All
                </button>
              </li>
              {onGoAbout && (
                <li>
                  <button type="button" onClick={onGoAbout} className="cursor-pointer transition-colors hover:text-[#FFFFFF]">
                    About Us
                  </button>
                </li>
              )}
              {onGoContact && (
                <li>
                  <button type="button" onClick={onGoContact} className="cursor-pointer transition-colors hover:text-[#FFFFFF]">
                    Contact
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Shop Categories */}
          <div className="lg:col-span-2">
            <p className="font-mono-archive mb-4 text-[10px] tracking-[0.24em] text-[#7E8591] uppercase">
              Categories
            </p>
            <ul className="space-y-2.5 text-[13px] text-[#C5CAD4]">
              {FOOTER_CATEGORIES.slice(0, 6).map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onGoCatalogue(cat.id)}
                    className="cursor-pointer transition-colors hover:text-[#FFFFFF]"
                  >
                    {cat.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Account */}
          <div className="lg:col-span-2">
            <p className="font-mono-archive mb-4 text-[10px] tracking-[0.24em] text-[#7E8591] uppercase">
              Account
            </p>
            <ul className="space-y-2.5 text-[13px] text-[#C5CAD4]">
              <li>
                <button type="button" onClick={onGoCart} className="cursor-pointer transition-colors hover:text-[#FFFFFF]">
                  Shopping Bag
                </button>
              </li>
              {onGoAccount && (
                <>
                  <li>
                    <button
                      type="button"
                      onClick={() => onGoAccount('profile')}
                      className="cursor-pointer transition-colors hover:text-[#FFFFFF]"
                    >
                      Sign In / Profile
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onGoAccount('orders')}
                      className="cursor-pointer transition-colors hover:text-[#FFFFFF]"
                    >
                      Orders &amp; Tracking
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onGoAccount('refer')}
                      className="cursor-pointer transition-colors hover:text-[#FFFFFF]"
                    >
                      Refer &amp; Earn
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => onGoAccount('wallet')}
                      className="cursor-pointer transition-colors hover:text-[#FFFFFF]"
                    >
                      Reward Wallet
                    </button>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Social & Contact */}
          <div className="lg:col-span-2">
            <p className="font-mono-archive mb-4 text-[10px] tracking-[0.24em] text-[#7E8591] uppercase">
              Connect
            </p>
            <SocialLinks className="mb-5" />
            <ul className="space-y-2.5 text-[13px] text-[#C5CAD4]">
              {onGoContact && (
                <li>
                  <button
                    type="button"
                    onClick={onGoContact}
                    className="inline-flex cursor-pointer items-center gap-1.5 text-left transition-colors hover:text-[#FFFFFF]"
                  >
                    <Mail size={12} strokeWidth={1.5} className="shrink-0 opacity-70" />
                    <span>Contact Desk</span>
                  </button>
                </li>
              )}
              <li className="pt-0.5 text-xs">
                <a
                  href={OFFICIAL_CONTACT.emailHref}
                  className="break-all text-[#B4BAC6] underline-offset-4 transition-colors hover:text-[#FFFFFF] hover:underline"
                >
                  {OFFICIAL_CONTACT.email}
                </a>
              </li>
            </ul>
          </div>
        </motion.div>

        {/* Bottom Legal & Policy Row */}
        <div className="mt-14 flex flex-col gap-4 border-t border-[#C8CDD6]/14 pt-6 text-[11px] tracking-[0.12em] text-[#848B98] uppercase sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} NYXDRIPSTORE. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            {onGoPolicies && (
              <>
                <button type="button" onClick={() => onGoPolicies('shipping')} className="cursor-pointer transition-colors hover:text-[#FFFFFF]">
                  Shipping
                </button>
                <button type="button" onClick={() => onGoPolicies('returns')} className="cursor-pointer transition-colors hover:text-[#FFFFFF]">
                  Returns
                </button>
                <button type="button" onClick={() => onGoPolicies('privacy')} className="cursor-pointer transition-colors hover:text-[#FFFFFF]">
                  Privacy
                </button>
                <button type="button" onClick={() => onGoPolicies('terms')} className="cursor-pointer transition-colors hover:text-[#FFFFFF]">
                  Terms
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Monumental Edge-to-Edge Chrome NYXDRIP Finale Wordmark */}
      <div className="relative mt-8 w-full overflow-hidden px-3 pb-4 pt-2 sm:mt-10 sm:px-6 sm:pb-6 lg:mt-12 lg:px-8">
        <div
          aria-hidden="true"
          className="pointer-events-none mx-auto mb-3 h-[1px] w-full max-w-[1440px] bg-gradient-to-r from-transparent via-[#E8EBF0]/22 to-transparent sm:mb-4"
        />
        <motion.div
          initial={{ opacity: 0, y: 26 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          className="flex w-full items-center justify-center"
        >
          <span
            aria-hidden="true"
            className="font-display nyx-footer-wordmark block w-full select-none text-center text-[clamp(3.3rem,18vw,17.5rem)] leading-[0.84] font-medium tracking-[0.04em] uppercase sm:tracking-[0.06em]"
          >
            NYXDRIP
          </span>
        </motion.div>
        <div className="mx-auto mt-3 flex max-w-[1440px] items-center justify-between px-1 font-mono-archive text-[9px] tracking-[0.26em] text-[#6E7582] uppercase sm:mt-4 sm:text-[10px]">
          <span>NYXDRIP · New Delhi, India</span>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="cursor-pointer transition-colors hover:text-[#E8EBF0]"
          >
            Back to Top ↑
          </button>
        </div>
      </div>
    </footer>
  );
}
