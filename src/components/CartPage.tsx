import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { DELIVERY_CHARGE_PER_PRODUCT, useCart } from '../context/CartContext';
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
    appliedCoupon,
    couponDiscount,
    applyCoupon,
    removeCoupon,
    shippingCost,
    totalAmount,
    updateQuantity,
    removeItem,
    clearCart,
  } = useCart();

  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    setApplyingCoupon(true);
    setCouponFeedback(null);
    try {
      const res = await applyCoupon(couponInput);
      setCouponFeedback({ ok: res.ok, msg: res.message });
      if (res.ok) setCouponInput('');
    } finally {
      setApplyingCoupon(false);
    }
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
                      <TiltCard3D maxTilt={8} glareTone="chrome" className="aspect-[4/3] w-24 shrink-0 sm:w-28">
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
                            className="h-full w-full object-contain p-1.5"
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
                          disabled={quantity >= Math.max(1, Math.min(product.sampleStock || 10, 10))}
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

            {/* Order Summary + Discount Code + Delivery Breakdown */}
            <aside className="lg:col-span-5">
              <div className="nyx-glass-panel space-y-6 p-6 sm:p-8">
                <h2 className="font-display text-lg tracking-[0.12em] text-[#F4F6FA]">
                  Order Summary
                </h2>

                {/* Clean Discount Code Input */}
                <form onSubmit={handleApplyCoupon} className="space-y-2.5">
                  <label
                    htmlFor="nyx-discount-code-input"
                    className="flex items-center gap-2 text-[11px] tracking-[0.16em] text-[#9EA5B0] uppercase"
                  >
                    <Tag size={12} strokeWidth={1.5} />
                    <span>Discount Code</span>
                  </label>
                  <div className="flex gap-2">
                    <input
                      id="nyx-discount-code-input"
                      type="text"
                      value={couponInput}
                      onChange={(e) => {
                        setCouponInput(e.target.value);
                        if (couponFeedback) setCouponFeedback(null);
                      }}
                      autoComplete="off"
                      aria-label="Discount code"
                      className="min-h-[42px] flex-1 border border-[#34363A] bg-[#090909] px-3.5 text-xs tracking-[0.1em] text-[#F5F5F7] uppercase focus:border-[#C8CDD6] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={applyingCoupon}
                      className="min-h-[42px] shrink-0 cursor-pointer border border-[#34363A] bg-[#1B1D22] px-5 text-[11px] font-medium tracking-[0.14em] text-[#F5F5F7] uppercase transition-colors hover:border-[#C8CDD6] disabled:opacity-50"
                    >
                      {applyingCoupon ? 'Checking…' : 'Apply'}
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
                        aria-label="Remove discount code"
                        className="inline-flex cursor-pointer items-center gap-1 text-[#898B91] hover:text-[#F5F5F7]"
                      >
                        <X size={12} /> Remove
                      </button>
                    </div>
                  )}
                  {couponFeedback && !appliedCoupon && (
                    <p role="alert" className="text-[11px] text-[#C496A4]">
                      {couponFeedback.msg}
                    </p>
                  )}
                </form>

                {/* Totals Ledger */}
                <div className="space-y-3 border-y border-[#34363A]/75 py-5 text-sm">
                  <div className="flex justify-between text-[#BFC2C7]">
                    <span>Product Subtotal</span>
                    <span className="font-mono-archive tabular-nums">{formatPrice(subtotal)}</span>
                  </div>
                  {couponDiscount > 0 && (
                    <div className="flex justify-between text-[#E8EBF0]">
                      <span>Discount ({appliedCoupon?.code})</span>
                      <span className="font-mono-archive tabular-nums">
                        -{formatPrice(couponDiscount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[#BFC2C7]">
                    <span>
                      Delivery Charges ({itemCount} × {formatPrice(DELIVERY_CHARGE_PER_PRODUCT)})
                    </span>
                    <span className="font-mono-archive tabular-nums">
                      {formatPrice(shippingCost)}
                    </span>
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-xs tracking-[0.18em] text-[#9EA5B0] uppercase">
                    Final Payable Amount
                  </span>
                  <span className="font-mono-archive text-2xl text-[#E8E4DC] tabular-nums">
                    {formatPrice(totalAmount)}
                  </span>
                </div>

                <p className="text-xs leading-relaxed text-[#898B91]">
                  Fixed delivery charge of {formatPrice(DELIVERY_CHARGE_PER_PRODUCT)} per product
                  applies across India.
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
