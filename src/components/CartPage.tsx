import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, Users, X } from 'lucide-react';
import { useState } from 'react';
import {
  EXPRESS_SHIPPING_FEE,
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_FEE,
  useCart,
} from '../context/CartContext';
import { formatPrice } from '../data/inventory';
import type { AccessoryCategoryId, AccountTab, PolicyTab, Product } from '../types/store';
import { Footer } from './Footer';
import { MagneticButton } from './MagneticButton';
import { SafeImage } from './SafeImage';
import { TiltCard3D } from './TiltCard3D';

interface CartPageProps {
  onGoHome: () => void;
  onGoCatalogue: (category?: AccessoryCategoryId) => void;
  onGoCheckout: () => void;
  onSelectProduct: (product: Product) => void;
  onGoAccount?: (tab?: AccountTab) => void;
  onGoAbout?: () => void;
  onGoContact?: () => void;
  onGoPolicies?: (tab?: PolicyTab) => void;
}

export function CartPage({
  onGoHome,
  onGoCatalogue,
  onGoCheckout,
  onSelectProduct,
  onGoAccount,
  onGoAbout,
  onGoContact,
  onGoPolicies,
}: CartPageProps) {
  const {
    lineItems,
    itemCount,
    subtotal,
    shippingTier,
    setShippingTier,
    appliedCoupon,
    couponDiscount,
    applyCoupon,
    removeCoupon,
    appliedReferral,
    referralDiscount,
    applyReferral,
    removeReferral,
    shippingCost,
    totalAmount,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [referralInput, setReferralInput] = useState('');
  const [referralFeedback, setReferralFeedback] = useState<{ ok: boolean; msg: string } | null>(
    null,
  );

  const handleApplyCoupon = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyCoupon(couponInput);
    setCouponFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) setCouponInput('');
  };

  const handleApplyReferral = (e: React.FormEvent) => {
    e.preventDefault();
    const res = applyReferral(referralInput);
    setReferralFeedback({ ok: res.ok, msg: res.message });
    if (res.ok) setReferralInput('');
  };

  return (
    <main className="nyx-inner-chamber min-h-[100svh] pt-16 text-[#ECEEF4] lg:pt-[72px]">
      <div className="mx-auto max-w-[1440px] px-5 pt-10 pb-24 sm:px-8 lg:px-12 lg:pt-14">
        <div className="mb-10 flex flex-col gap-4 border-b border-[#B8C4DA]/16 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <button
              type="button"
              onClick={() => onGoCatalogue('all')}
              className="mb-3 inline-flex cursor-pointer items-center gap-2 text-xs tracking-[0.16em] text-[#9BA4B8] transition-colors hover:text-[#F4F6FA]"
            >
              <ArrowLeft size={14} strokeWidth={1.6} />
              <span>Continue Shopping</span>
            </button>
            <h1 className="font-display nyx-chrome-heading text-3xl font-normal tracking-[0.06em] sm:text-4xl">
              Shopping Bag
            </h1>
          </div>

          <p className="font-mono-archive text-xs text-[#898B91] tabular-nums">
            {itemCount} {itemCount === 1 ? 'item' : 'items'}
          </p>
        </div>

        {lineItems.length === 0 ? (
          <div className="border border-[#34363A] bg-[#19191B]/50 px-6 py-24 text-center">
            <ShoppingBag size={34} strokeWidth={1.1} className="mx-auto mb-5 text-[#898B91]" />
            <h2 className="font-display text-2xl tracking-[0.08em] text-[#E8E4DC]">
              Your bag is empty
            </h2>
            <p className="mx-auto mt-3 max-w-md text-sm text-[#898B91]">
              Explore accessories and streetwear pieces across the collection.
            </p>
            <MagneticButton
              onClick={() => onGoCatalogue('all')}
              className="mt-8 inline-flex min-h-[48px] cursor-pointer items-center gap-3 border border-[#E8E4DC] bg-[#E8E4DC] px-8 text-xs font-semibold tracking-[0.2em] text-[#090909] uppercase transition-colors hover:bg-[#24262C] hover:text-[#F6F7F9]"
            >
              <span>Enter 3D Catalogue</span>
              <ArrowRight size={14} />
            </MagneticButton>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-14">
            {/* Items ledger */}
            <div className="lg:col-span-7">
              <div className="hidden grid-cols-[1fr_140px_110px_40px] gap-4 border-b border-[#34363A]/65 pb-3 text-[11px] tracking-[0.2em] text-[#898B91] sm:grid">
                <span>Piece</span>
                <span className="text-center">Quantity</span>
                <span className="text-right">Total</span>
                <span className="sr-only">Remove</span>
              </div>

              <ul className="divide-y divide-[#34363A]/65">
                {lineItems.map(({ product, variant, quantity, lineTotal }) => (
                  <li
                    key={`${product.id}-${variant}`}
                    className="grid grid-cols-1 gap-4 py-6 sm:grid-cols-[1fr_140px_110px_40px] sm:items-center"
                  >
                    <div className="flex gap-4">
                      <TiltCard3D maxTilt={8} glareTone="chrome" className="h-28 w-20 shrink-0">
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className={`h-full w-full cursor-pointer overflow-hidden border border-[#B8C4DA]/20 ${
                            product.gallery[0]?.surface === 'light' ? 'bg-white' : 'bg-[#030304]'
                          }`}
                        >
                          <SafeImage
                            src={product.thumbnail || product.image}
                            alt={product.name}
                            objectPosition={product.imagePosition}
                            className={`h-full w-full ${
                              product.gallery[0]?.fit === 'contain' ? 'object-contain p-1.5' : 'object-cover'
                            }`}
                          />
                        </button>
                      </TiltCard3D>
                      <div className="flex flex-col justify-center">
                        <p className="font-mono-archive text-[10px] tracking-[0.14em] text-[#898B91]">
                          {product.sku}
                        </p>
                        <button
                          type="button"
                          onClick={() => onSelectProduct(product)}
                          className="font-display mt-0.5 cursor-pointer text-left text-base tracking-[0.04em] text-[#E8E4DC] transition-colors hover:text-[#BFC2C7]"
                        >
                          {product.name}
                        </button>
                        <p className="mt-1 text-xs text-[#898B91]">
                          {formatPrice(product.price)} each
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-center">
                      <div className="flex h-10 items-center border border-[#34363A] bg-[#19191B]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, variant, quantity - 1)}
                          aria-label="Decrease quantity"
                          className="flex h-full w-9 cursor-pointer items-center justify-center text-[#898B91] hover:text-[#E8E4DC]"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="font-mono-archive w-8 text-center text-xs text-[#E8E4DC] tabular-nums">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          disabled={quantity >= product.sampleStock}
                          onClick={() => updateQuantity(product.id, variant, quantity + 1)}
                          aria-label="Increase quantity"
                          className="flex h-full w-9 cursor-pointer items-center justify-center text-[#898B91] hover:text-[#E8E4DC] disabled:opacity-35"
                        >
                          <Plus size={12} />
                        </button>
                      </div>

                      <span className="font-mono-archive text-sm text-[#E8E4DC] tabular-nums sm:hidden">
                        {formatPrice(lineTotal)}
                      </span>
                    </div>

                    <div className="hidden text-right sm:block">
                      <span className="font-mono-archive text-sm text-[#E8E4DC] tabular-nums">
                        {formatPrice(lineTotal)}
                      </span>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => removeItem(product.id, variant)}
                        aria-label={`Remove ${product.name}`}
                        className="cursor-pointer p-2 text-[#898B91] transition-colors hover:text-[#D18B9E]"
                      >
                        <Trash2 size={15} strokeWidth={1.5} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={clearCart}
                  className="cursor-pointer border-b border-[#34363A] pb-0.5 text-xs tracking-[0.14em] text-[#898B91] transition-colors hover:border-[#C8CDD6] hover:text-[#E8E4DC]"
                >
                  Clear Bag
                </button>
              </div>
            </div>

            {/* Order Summary + Coupon + Referral + Shipping Estimator */}
            <aside className="lg:col-span-5">
              <div className="nyx-glass-panel space-y-6 p-6 sm:p-8">
                <h2 className="font-display text-lg tracking-[0.12em] text-[#F4F6FA]">
                  Order Summary
                </h2>

                {/* Coupon Input */}
                <form onSubmit={handleApplyCoupon} className="space-y-2">
                  <label className="flex items-center gap-2 text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                    <Tag size={12} strokeWidth={1.5} />
                    <span>Promo Coupon (Demo)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      placeholder="NYX10, CHROME15, FREESHIP"
                      className="min-h-[40px] flex-1 border border-[#34363A] bg-[#090909] px-3 text-xs tracking-[0.08em] text-[#F5F5F7] uppercase placeholder:normal-case placeholder:tracking-normal placeholder:text-[#898B91]/60 focus:border-[#C8CDD6] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] shrink-0 cursor-pointer border border-[#34363A] bg-[#1B1D22] px-4 text-[11px] tracking-[0.14em] text-[#F5F5F7] uppercase transition-colors hover:border-[#C8CDD6]"
                    >
                      Apply
                    </button>
                  </div>
                  {appliedCoupon && (
                    <div className="flex items-center justify-between text-xs text-[#C8CDD6]">
                      <span>
                        Applied: <span className="font-mono-archive">{appliedCoupon.code}</span>
                      </span>
                      <button
                        type="button"
                        onClick={removeCoupon}
                        aria-label="Remove coupon"
                        className="inline-flex cursor-pointer items-center gap-1 text-[#898B91] hover:text-[#F5F5F7]"
                      >
                        <X size={12} /> Remove
                      </button>
                    </div>
                  )}
                  {couponFeedback && !appliedCoupon && (
                    <p className="text-[11px] text-[#C496A4]">{couponFeedback.msg}</p>
                  )}
                </form>

                {/* Referral Code Input */}
                <form onSubmit={handleApplyReferral} className="space-y-2 border-t border-[#34363A]/55 pt-5">
                  <label className="flex items-center gap-2 text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                    <Users size={12} strokeWidth={1.5} />
                    <span>Referral Discount (Demo)</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={referralInput}
                      onChange={(e) => setReferralInput(e.target.value)}
                      placeholder="REF-NYX25"
                      className="min-h-[40px] flex-1 border border-[#34363A] bg-[#090909] px-3 text-xs tracking-[0.08em] text-[#F5F5F7] uppercase placeholder:normal-case placeholder:tracking-normal placeholder:text-[#898B91]/60 focus:border-[#C8CDD6] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] shrink-0 cursor-pointer border border-[#34363A] bg-[#1B1D22] px-4 text-[11px] tracking-[0.14em] text-[#F5F5F7] uppercase transition-colors hover:border-[#C8CDD6]"
                    >
                      Apply
                    </button>
                  </div>
                  {appliedReferral && (
                    <div className="flex items-center justify-between text-xs text-[#C8CDD6]">
                      <span>
                        Applied: <span className="font-mono-archive">{appliedReferral.code}</span>
                      </span>
                      <button
                        type="button"
                        onClick={removeReferral}
                        aria-label="Remove referral"
                        className="inline-flex cursor-pointer items-center gap-1 text-[#898B91] hover:text-[#F5F5F7]"
                      >
                        <X size={12} /> Remove
                      </button>
                    </div>
                  )}
                  {referralFeedback && !appliedReferral && (
                    <p className="text-[11px] text-[#C496A4]">{referralFeedback.msg}</p>
                  )}
                </form>

                {/* Shipping Method Calculation */}
                <div className="space-y-2.5 border-t border-[#34363A]/55 pt-5">
                  <p className="text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase">
                    Shipping Calculation (Demo)
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setShippingTier('standard')}
                      className={`flex cursor-pointer flex-col border px-3.5 py-2.5 text-left transition-colors ${
                        shippingTier === 'standard'
                          ? 'border-[#E8EBF0] bg-[#1C1E24] text-[#F5F5F7]'
                          : 'border-[#34363A] bg-[#090909] text-[#9EA5B0] hover:border-[#C8CDD6]/60'
                      }`}
                    >
                      <span className="text-xs font-medium">Standard Courier</span>
                      <span className="font-mono-archive mt-0.5 text-[11px]">
                        {subtotal >= FREE_SHIPPING_THRESHOLD || appliedCoupon?.type === 'freeship'
                          ? 'Complimentary'
                          : formatPrice(STANDARD_SHIPPING_FEE)}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setShippingTier('express')}
                      className={`flex cursor-pointer flex-col border px-3.5 py-2.5 text-left transition-colors ${
                        shippingTier === 'express'
                          ? 'border-[#E8EBF0] bg-[#1C1E24] text-[#F5F5F7]'
                          : 'border-[#34363A] bg-[#090909] text-[#9EA5B0] hover:border-[#C8CDD6]/60'
                      }`}
                    >
                      <span className="text-xs font-medium">Express Air</span>
                      <span className="font-mono-archive mt-0.5 text-[11px]">
                        {formatPrice(EXPRESS_SHIPPING_FEE)}
                      </span>
                    </button>
                  </div>
                </div>

                {/* Totals Ledger */}
                <div className="space-y-2.5 border-y border-[#34363A]/75 py-5 text-sm">
                  <div className="flex justify-between text-[#BFC2C7]">
                    <span>Subtotal</span>
                    <span className="font-mono-archive tabular-nums">{formatPrice(subtotal)}</span>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-[#E8EBF0]">
                      <span>Coupon ({appliedCoupon?.code})</span>
                      <span className="font-mono-archive tabular-nums">
                        -{formatPrice(couponDiscount)}
                      </span>
                    </div>
                  )}
                  {referralDiscount > 0 && (
                    <div className="flex justify-between text-[#E8EBF0]">
                      <span>Referral ({appliedReferral?.code})</span>
                      <span className="font-mono-archive tabular-nums">
                        -{formatPrice(referralDiscount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#BFC2C7]">
                    <span>
                      Shipping ({shippingTier === 'express' ? 'Express Air' : 'Standard'})
                    </span>
                    <span className="font-mono-archive tabular-nums">
                      {shippingCost === 0 ? 'Complimentary' : formatPrice(shippingCost)}
                    </span>
                  </div>
                </div>

                <div className="flex items-baseline justify-between">
                  <span className="text-xs tracking-[0.18em] text-[#898B91] uppercase">
                    Estimated Total
                  </span>
                  <span className="font-mono-archive text-2xl text-[#E8E4DC] tabular-nums">
                    {formatPrice(totalAmount)}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#898B91]">
                  Complimentary standard shipping on orders of{' '}
                  {formatPrice(FREE_SHIPPING_THRESHOLD)}+. Frontend demo only — discounts and totals
                  are not charged or saved.
                </p>

                <MagneticButton
                  onClick={onGoCheckout}
                  className="nyx-chrome-cta inline-flex min-h-[50px] w-full cursor-pointer items-center justify-center gap-2.5 px-6 text-xs font-semibold tracking-[0.2em] uppercase"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight size={15} />
                </MagneticButton>
              </div>
            </aside>
          </div>
        )}
      </div>

      <Footer
        onGoHome={onGoHome}
        onGoCatalogue={onGoCatalogue}
        onGoCart={() => {}}
        onGoAccount={onGoAccount}
        onGoAbout={onGoAbout}
        onGoContact={onGoContact}
        onGoPolicies={onGoPolicies}
      />
    </main>
  );
}
