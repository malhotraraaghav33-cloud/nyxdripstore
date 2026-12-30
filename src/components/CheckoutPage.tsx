import {
  ArrowLeft,
  CreditCard,
  Info,
  Landmark,
  Lock,
  MapPin,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { useState } from 'react';
import { useCart } from '../context/CartContext';
import { useDemoCustomer } from '../context/DemoCustomerContext';
import { formatPrice } from '../data/inventory';
import type {
  AccessoryCategoryId,
  AccountTab,
  PaymentMethod,
  PolicyTab,
} from '../types/store';
import { Footer } from './Footer';
import { MagneticButton } from './MagneticButton';
import { SafeImage } from './SafeImage';
import { TiltCard3D } from './TiltCard3D';

interface CheckoutPageProps {
  onGoHome: () => void;
  onGoCatalogue: (category?: AccessoryCategoryId) => void;
  onGoCart: () => void;
  onGoAccount?: (tab?: AccountTab) => void;
  onGoAbout?: () => void;
  onGoContact?: () => void;
  onGoPolicies?: (tab?: PolicyTab) => void;
}

const PAYMENT_OPTIONS: {
  id: PaymentMethod;
  title: string;
  subtitle: string;
  badges: string[];
  icon: typeof CreditCard;
}[] = [
  {
    id: 'upi',
    title: 'UPI',
    subtitle: 'Instant payment via Google Pay, PhonePe, Paytm, or BHIM',
    badges: ['GPay', 'PhonePe', 'Paytm', 'BHIM'],
    icon: Smartphone,
  },
  {
    id: 'credit-card',
    title: 'Credit Card',
    subtitle: 'Visa, Mastercard, American Express, and RuPay credit cards',
    badges: ['VISA', 'MC', 'AMEX', 'RuPay'],
    icon: CreditCard,
  },
  {
    id: 'debit-card',
    title: 'Debit Card',
    subtitle: 'All major domestic and international bank debit cards',
    badges: ['VISA', 'MC', 'RuPay'],
    icon: Landmark,
  },
];

function getPaymentLabel(method: PaymentMethod): string {
  return PAYMENT_OPTIONS.find((opt) => opt.id === method)?.title || 'UPI';
}

export function CheckoutPage({
  onGoHome,
  onGoCatalogue,
  onGoCart,
  onGoAccount,
  onGoAbout,
  onGoContact,
  onGoPolicies,
}: CheckoutPageProps) {
  const {
    lineItems,
    subtotal,
    shippingTier,
    appliedCoupon,
    couponDiscount,
    appliedReferral,
    referralDiscount,
    shippingCost,
    totalAmount,
  } = useCart();
  const { addresses, profile, isSignedIn } = useDemoCustomer();

  const [fullName, setFullName] = useState(isSignedIn ? profile.fullName : '');
  const [email, setEmail] = useState(isSignedIn ? profile.email : '');
  const [phone, setPhone] = useState(isSignedIn ? profile.phone : '');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');
  const [country, setCountry] = useState('India');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');
  const [upiId, setUpiId] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [reviewReady, setReviewReady] = useState(false);

  const fillFromSavedAddress = (addrId: string) => {
    const found = addresses.find((a) => a.id === addrId);
    if (!found) return;
    setFullName(found.fullName);
    setPhone(found.phone);
    setAddress(found.address);
    setCity(found.city);
    setPostalCode(found.postalCode);
    setCountry(found.country);
    if (!email && profile.email) setEmail(profile.email);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (lineItems.length === 0) return;

    if (
      !fullName.trim() ||
      !email.trim() ||
      !phone.trim() ||
      !address.trim() ||
      !city.trim() ||
      !postalCode.trim()
    ) {
      setReviewReady(false);
      setErrorMsg('Please complete all required delivery details to review your payment selection.');
      return;
    }
    const normalizedPhone = phone.replace(/[\\s()-]/g, '');
    if (!/^\\+?[0-9]{10,15}$/.test(normalizedPhone)) {
      setReviewReady(false);
      setErrorMsg('Enter a valid phone number (10–15 digits, with optional country code).');
      return;
    }
    if (!/^[0-9]{6}$/.test(postalCode.trim())) {
      setReviewReady(false);
      setErrorMsg('Enter a valid 6-digit Indian PIN code.');
      return;
    }

    setErrorMsg('');
    setReviewReady(true);
  };

  return (
    <main className="nyx-inner-chamber relative min-h-[100svh] overflow-x-clip pt-16 text-[#ECEEF4] lg:pt-[72px]">
      <div className="relative z-10 mx-auto max-w-[1440px] px-4 pt-10 pb-24 sm:px-8 lg:px-12 lg:pt-14">
        <div className="mb-10 flex flex-col gap-4 border-b border-[#B8C4DA]/16 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <button
              type="button"
              onClick={onGoCart}
              className="mb-3 inline-flex cursor-pointer items-center gap-2 text-xs tracking-[0.16em] text-[#9BA4B8] transition-colors hover:text-[#F4F6FA]"
            >
              <ArrowLeft size={14} strokeWidth={1.6} />
              <span>Back to Bag</span>
            </button>
            <h1 className="font-display nyx-chrome-heading text-3xl font-normal tracking-[0.06em] sm:text-4xl">
              Checkout
            </h1>
            <p className="mt-2 text-xs tracking-[0.06em] text-[#A2ACC0]">
              Checkout as a guest — no account or sign-in required. Enter your delivery details to continue.
            </p>
          </div>
          <div className="nyx-glass-panel inline-flex items-center gap-2 self-start px-3.5 py-2 text-[10.5px] tracking-[0.18em] text-[#DCE2EE] uppercase sm:self-auto">
            <Lock size={12} strokeWidth={1.6} className="text-[#8EB0E8]" />
            <span>Prepaid Checkout</span>
          </div>
        </div>

        {lineItems.length === 0 ? (
          <div className="nyx-glass-panel px-6 py-20 text-center">
            <p className="font-display text-xl text-[#ECEEF4]">Your bag is currently empty.</p>
            <button
              type="button"
              onClick={() => onGoCatalogue('all')}
              className="nyx-chrome-cta mt-6 min-h-[44px] cursor-pointer px-7 text-xs font-semibold tracking-[0.18em] uppercase"
            >
              Browse Accessories
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
            <div className="space-y-9 lg:col-span-7">
              {/* Quick Saved Address Fill */}
              {isSignedIn && addresses.length > 0 && (
                <div>
                  <p className="mb-3 flex items-center gap-2 text-[11px] tracking-[0.18em] text-[#A2ACC0] uppercase">
                    <MapPin size={13} strokeWidth={1.5} className="text-[#92B0E4]" />
                    <span>Saved Addresses</span>
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {addresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => fillFromSavedAddress(addr.id)}
                        className="nyx-glass-panel cursor-pointer p-4 text-left transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#D4DCEF]/45"
                      >
                        <p className="text-xs font-medium text-[#F4F6FA]">{addr.label}</p>
                        <p className="mt-1 truncate text-xs text-[#9BA4B8]">{addr.address}</p>
                        <p className="text-[11px] text-[#7E879A]">
                          {addr.city}, {addr.postalCode}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 01: Contact & Shipping */}
              <div className="nyx-glass-panel p-5 sm:p-7">
                <h2 className="font-display mb-5 border-b border-[#B8C4DA]/14 pb-3.5 text-lg tracking-[0.1em] text-[#F4F6FA]">
                  01. Delivery Details
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                      Full Name *
                    </span>
                    <input
                      required
                      type="text"
                      value={fullName}
                      onChange={(e) => {
                        setFullName(e.target.value);
                        setReviewReady(false);
                      }}
                      placeholder="Your full name"
                      className="min-h-[46px] w-full border border-[#B8C4DA]/18 bg-[#07080C]/90 px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#7E879A]/60 transition-colors focus:border-[#8BAEE6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                      Email Address *
                    </span>
                    <input
                      required
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setReviewReady(false);
                      }}
                      placeholder="you@example.com"
                      className="min-h-[46px] w-full border border-[#B8C4DA]/18 bg-[#07080C]/90 px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#7E879A]/60 transition-colors focus:border-[#8BAEE6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                      Phone Number *
                    </span>
                    <input
                      required
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        setPhone(e.target.value);
                        setReviewReady(false);
                      }}
                      placeholder="+91 98765 43210"
                      inputMode="tel"
                      className="min-h-[46px] w-full border border-[#B8C4DA]/18 bg-[#07080C]/90 px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#7E879A]/60 transition-colors focus:border-[#8BAEE6] focus:outline-none"
                    />
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                      Street Address *
                    </span>
                    <input
                      required
                      type="text"
                      value={address}
                      onChange={(e) => {
                        setAddress(e.target.value);
                        setReviewReady(false);
                      }}
                      placeholder="House / Flat No., Street, Landmark"
                      className="min-h-[46px] w-full border border-[#B8C4DA]/18 bg-[#07080C]/90 px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#7E879A]/60 transition-colors focus:border-[#8BAEE6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                      City *
                    </span>
                    <input
                      required
                      type="text"
                      value={city}
                      onChange={(e) => {
                        setCity(e.target.value);
                        setReviewReady(false);
                      }}
                      placeholder="New Delhi"
                      className="min-h-[46px] w-full border border-[#B8C4DA]/18 bg-[#07080C]/90 px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#7E879A]/60 transition-colors focus:border-[#8BAEE6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                      Postal Code *
                    </span>
                    <input
                      required
                      type="text"
                      value={postalCode}
                      onChange={(e) => {
                        setPostalCode(e.target.value);
                        setReviewReady(false);
                      }}
                      placeholder="110059"
                      inputMode="numeric"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      className="min-h-[46px] w-full border border-[#B8C4DA]/18 bg-[#07080C]/90 px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#7E879A]/60 transition-colors focus:border-[#8BAEE6] focus:outline-none"
                    />
                  </label>

                  <label className="block sm:col-span-2">
                    <span className="mb-1.5 block text-[11px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                      Country / Region
                    </span>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => {
                        setCountry(e.target.value);
                        setReviewReady(false);
                      }}
                      className="min-h-[46px] w-full border border-[#B8C4DA]/18 bg-[#07080C]/90 px-3.5 text-sm text-[#F4F6FA] transition-colors focus:border-[#8BAEE6] focus:outline-none"
                    />
                  </label>
                </div>
              </div>

              {/* Step 02: Payment Method Selection Only (UPI, Credit Card, Debit Card) */}
              <div className="nyx-glass-panel p-5 sm:p-7">
                <div className="mb-5 flex flex-wrap items-center justify-between gap-2 border-b border-[#B8C4DA]/14 pb-3.5">
                  <h2 className="font-display text-lg tracking-[0.1em] text-[#F4F6FA]">
                    02. Payment Options
                  </h2>
                  <span className="inline-flex items-center gap-1.5 font-mono-archive text-[10px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                    <ShieldCheck size={13} strokeWidth={1.6} className="text-[#8EB0E8]" />
                    <span>Prepaid Only</span>
                  </span>
                </div>

                <div className="space-y-3" role="radiogroup" aria-label="Payment method">
                  {PAYMENT_OPTIONS.map((opt) => {
                    const Icon = opt.icon;
                    const active = paymentMethod === opt.id;
                    return (
                      <div
                        key={opt.id}
                        className={`border transition-all duration-200 ${
                          active
                            ? 'nyx-accent-active'
                            : 'border-[#B8C4DA]/16 bg-[#08090E]/82 hover:border-[#B8C4DA]/38'
                        }`}
                      >
                        <button
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() => {
                            setPaymentMethod(opt.id);
                            setReviewReady(false);
                          }}
                          className="flex w-full cursor-pointer items-center gap-4 p-4 text-left sm:p-5"
                        >
                          <span
                            className={`flex h-10 w-10 shrink-0 items-center justify-center border transition-colors ${
                              active
                                ? 'border-[#D8E0F0]/55 bg-[#2A1B27]/80 text-[#F4F6FA]'
                                : 'border-[#B8C4DA]/18 bg-[#10131C] text-[#95A0B4]'
                            }`}
                          >
                            <Icon size={18} strokeWidth={1.5} />
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="text-sm font-medium tracking-[0.04em] text-[#F4F6FA]">
                                {opt.title}
                              </p>
                              <div className="flex flex-wrap items-center gap-1.5 text-[9.5px] font-mono-archive tracking-[0.12em] text-[#AEB8CC] uppercase">
                                {opt.badges.map((badge, idx) => (
                                  <span key={badge} className="inline-flex items-center gap-1.5">
                                    {idx > 0 && (
                                      <span aria-hidden="true" className="text-[#566074]">
                                        ·
                                      </span>
                                    )}
                                    <span>{badge}</span>
                                  </span>
                                ))}
                              </div>
                            </div>
                            <p className="mt-1 text-xs leading-relaxed text-[#9BA4B8]">
                              {opt.subtitle}
                            </p>
                          </div>

                          <span
                            aria-hidden="true"
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                              active ? 'border-[#F4F6FA]' : 'border-[#6A7385]'
                            }`}
                          >
                            {active && <span className="h-2.5 w-2.5 rounded-full bg-[#F4F6FA]" />}
                          </span>
                        </button>

                        {active && opt.id === 'upi' && (
                          <div className="border-t border-[#B8C4DA]/14 bg-[#07080C]/75 px-4 py-4 sm:px-5">
                            <label className="block">
                              <span className="mb-1.5 block text-[10.5px] tracking-[0.16em] text-[#A2ACC0] uppercase">
                                UPI ID (Optional)
                              </span>
                              <input
                                type="text"
                                value={upiId}
                                onChange={(e) => setUpiId(e.target.value)}
                                placeholder="yourname@upi"
                                className="min-h-[42px] w-full border border-[#B8C4DA]/18 bg-[#0B0D14] px-3.5 text-sm text-[#F4F6FA] placeholder:text-[#7E879A]/60 focus:border-[#8BAEE6] focus:outline-none"
                              />
                            </label>
                          </div>
                        )}

                        {active && (opt.id === 'credit-card' || opt.id === 'debit-card') && (
                          <div className="border-t border-[#B8C4DA]/14 bg-[#07080C]/75 px-4 py-3.5 sm:px-5">
                            <p className="flex items-center gap-2 text-xs text-[#A2ACC0]">
                              <Lock size={12} strokeWidth={1.6} className="shrink-0 text-[#8EB0E8]" />
                              <span>
                                Card verification is processed securely once online payments are enabled.
                              </span>
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="border border-[#8C304A]/70 bg-[#4A1525]/35 px-4 py-3 text-xs text-[#F4F6FA]"
                >
                  {errorMsg}
                </p>
              )}

              {reviewReady && (
                <div
                  role="status"
                  className="nyx-accent-active flex items-start gap-3 border px-4 py-4 text-xs leading-relaxed text-[#E4E9F4] sm:px-5"
                >
                  <Info size={16} strokeWidth={1.6} className="mt-0.5 shrink-0 text-[#9AB8EB]" />
                  <div>
                    <p className="font-medium tracking-[0.06em] text-[#F4F6FA] uppercase">
                      Payment Integration Pending
                    </p>
                    <p className="mt-1 text-[#B4BDCE]">
                      Your delivery details and selected payment option (
                      <span className="text-[#F4F6FA]">{getPaymentLabel(paymentMethod)}</span>) are
                      ready. Online payments are not yet live — no order has been placed and no
                      amount has been charged. Your bag remains saved.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Order Summary Right */}
            <aside className="lg:col-span-5">
              <div className="nyx-glass-panel p-5 sm:p-8 lg:sticky lg:top-28">
                <h2 className="font-display mb-5 border-b border-[#B8C4DA]/14 pb-3.5 text-lg tracking-[0.12em] text-[#F4F6FA]">
                  Order Summary
                </h2>

                <ul className="max-h-72 divide-y divide-[#B8C4DA]/12 overflow-y-auto pr-1">
                  {lineItems.map(({ product, variant, quantity, lineTotal }) => {
                    const leadView = product.gallery[0];
                    const isLight = leadView?.surface === 'light';
                    const isContain = leadView?.fit === 'contain';
                    return (
                      <li
                        key={`${product.id}-${variant}`}
                        className="flex items-center gap-3.5 py-3.5"
                      >
                        <TiltCard3D maxTilt={8} glareTone="ice" className="h-16 w-14 shrink-0">
                          <div
                            className={`h-full w-full overflow-hidden border border-[#B8C4DA]/22 ${
                              isLight ? 'bg-white' : 'bg-[#030304]'
                            }`}
                          >
                            <SafeImage
                              src={product.thumbnail || product.image}
                              alt={product.name}
                              objectPosition={product.imagePosition}
                              className={`h-full w-full ${
                                isContain ? 'object-contain p-1.5' : 'object-cover'
                              }`}
                            />
                          </div>
                        </TiltCard3D>
                        <div className="min-w-0 flex-1">
                          <p className="font-display break-words text-xs leading-snug text-[#F4F6FA] sm:text-sm">
                            {product.name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#8F99AC]">Qty {quantity}</p>
                        </div>
                        <span className="font-mono-archive shrink-0 text-xs text-[#F4F6FA] tabular-nums">
                          {formatPrice(lineTotal)}
                        </span>
                      </li>
                    );
                  })}
                </ul>

                <div className="mt-5 space-y-2.5 border-t border-[#B8C4DA]/14 pt-5 text-sm">
                  <div className="flex justify-between text-[#BFC8D8]">
                    <span>Subtotal</span>
                    <span className="font-mono-archive tabular-nums">{formatPrice(subtotal)}</span>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-[#E8EDF8]">
                      <span>Coupon ({appliedCoupon?.code})</span>
                      <span className="font-mono-archive tabular-nums">
                        -{formatPrice(couponDiscount)}
                      </span>
                    </div>
                  )}
                  {referralDiscount > 0 && (
                    <div className="flex justify-between text-[#E8EDF8]">
                      <span>Referral ({appliedReferral?.code})</span>
                      <span className="font-mono-archive tabular-nums">
                        -{formatPrice(referralDiscount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#BFC8D8]">
                    <span>
                      Shipping ({shippingTier === 'express' ? 'Express Air' : 'Standard'})
                    </span>
                    <span className="font-mono-archive tabular-nums">
                      {shippingCost === 0 ? 'Complimentary' : formatPrice(shippingCost)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[#BFC8D8]">
                    <span>Selected Payment</span>
                    <span className="text-xs tracking-[0.06em] text-[#F4F6FA]">
                      {getPaymentLabel(paymentMethod)}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-[#B8C4DA]/14 pt-4">
                    <span className="text-xs tracking-[0.18em] text-[#95A0B4] uppercase">Total</span>
                    <span className="font-mono-archive text-2xl text-[#F4F6FA] tabular-nums">
                      {formatPrice(totalAmount)}
                    </span>
                  </div>
                </div>

                <MagneticButton
                  type="submit"
                  className="nyx-chrome-cta mt-7 inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2 px-6 text-xs font-semibold tracking-[0.2em] uppercase"
                >
                  <Lock size={13} strokeWidth={1.8} />
                  <span>Continue to Payment</span>
                </MagneticButton>

                <p className="mt-3.5 flex items-center justify-center gap-1.5 text-center text-[10.5px] tracking-[0.1em] text-[#95A0B4]">
                  <ShieldCheck size={13} strokeWidth={1.5} className="shrink-0 text-[#8EB0E8]" />
                  <span>UPI · Credit Card · Debit Card — No charge yet</span>
                </p>
              </div>
            </aside>
          </form>
        )}
      </div>

      <Footer
        onGoHome={onGoHome}
        onGoCatalogue={onGoCatalogue}
        onGoCart={onGoCart}
        onGoAccount={onGoAccount}
        onGoAbout={onGoAbout}
        onGoContact={onGoContact}
        onGoPolicies={onGoPolicies}
      />
    </main>
  );
}
