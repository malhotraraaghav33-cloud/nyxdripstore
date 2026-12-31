import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus, ShoppingBag, Trash2, X } from 'lucide-react';
import { useEffect } from 'react';
import { DELIVERY_CHARGE_PER_PRODUCT, useCart } from '../context/CartContext';
import { formatPrice } from '../data/inventory';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  onGoCartPage: () => void;
  onGoCheckout: () => void;
}

export function CartDrawer({ onGoCartPage, onGoCheckout }: CartDrawerProps) {
  const {
    isDrawerOpen,
    closeDrawer,
    lineItems,
    itemCount,
    subtotal,
    shippingCost,
    totalAmount,
    updateQuantity,
    removeItem,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isDrawerOpen, closeDrawer]);

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Shopping Bag"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.24 }}
            onClick={closeDrawer}
            className="absolute inset-0 bg-[#000000]/75"
          />

          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="nyx-inner-chamber relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#B8C4DA]/20 text-[#ECEEF4]"
          >
            {/* Header */}
            <div className="nyx-inner-header flex h-16 shrink-0 items-center justify-between border-b border-[#B8C4DA]/16 px-6">
              <div className="flex items-baseline gap-2.5">
                <h2 className="font-display text-base tracking-[0.2em]">Shopping Bag</h2>
                <span className="font-mono-archive text-xs text-[#898B91]">({itemCount})</span>
              </div>
              <button
                type="button"
                onClick={closeDrawer}
                aria-label="Close bag"
                className="flex h-10 w-10 cursor-pointer items-center justify-center text-[#898B91] transition-colors hover:text-[#E8E4DC]"
              >
                <X size={19} strokeWidth={1.5} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-6">
              {lineItems.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <ShoppingBag size={28} strokeWidth={1.2} className="mb-4 text-[#898B91]/60" />
                  <p className="font-display text-lg tracking-[0.08em] text-[#E8E4DC]">
                    Your bag is empty
                  </p>
                  <p className="mt-2 max-w-[240px] text-xs leading-relaxed text-[#898B91]">
                    Explore the interactive 3D product wheel or filter the sample archive.
                  </p>
                  <button
                    type="button"
                    onClick={closeDrawer}
                    className="mt-7 min-h-[42px] cursor-pointer border border-[#34363A] px-6 text-xs tracking-[0.16em] text-[#E8E4DC] transition-colors hover:border-[#BFC2C7] hover:bg-[#19191B]"
                  >
                    Continue Browsing
                  </button>
                </div>
              ) : (
                <>
                  {/* Delivery info note */}
                  <div className="mb-6 border-b border-[#34363A]/65 pb-4">
                    <p className="text-xs text-[#9EA5B0] tabular-nums">
                      Delivery charge: {formatPrice(DELIVERY_CHARGE_PER_PRODUCT)} per product (
                      {itemCount} × {formatPrice(DELIVERY_CHARGE_PER_PRODUCT)} ={' '}
                      {formatPrice(shippingCost)}).
                    </p>
                  </div>

                  {/* Item list */}
                  <ul className="divide-y divide-[#34363A]/55">
                    {lineItems.map(({ product, variant, quantity, lineTotal }) => (
                      <li
                        key={`${product.id}-${variant}`}
                        className="flex gap-4 py-5 first:pt-0"
                      >
                        <div
                          className={`aspect-[4/3] w-24 shrink-0 overflow-hidden border border-[#B8C4DA]/20 ${
                            product.gallery[0]?.surface === 'light' ? 'bg-white' : 'bg-[#030304]'
                          }`}
                        >
                          <SafeImage
                            src={product.thumbnail || product.image}
                            alt={product.name}
                            objectPosition={product.imagePosition}
                            className="h-full w-full object-contain p-1.5"
                          />
                        </div>

                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3 className="font-display truncate text-sm tracking-[0.04em] text-[#E8E4DC]">
                                {product.name}
                              </h3>
                              <p className="mt-0.5 text-xs text-[#898B91]">
                                {formatPrice(product.price)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(product.id, variant)}
                              aria-label={`Remove ${product.name}`}
                              className="cursor-pointer p-1 text-[#898B91] transition-colors hover:text-[#A05E71]"
                            >
                              <Trash2 size={14} strokeWidth={1.5} />
                            </button>
                          </div>

                          <div className="mt-3 flex items-center justify-between">
                            <div className="flex h-8 items-center border border-[#34363A] bg-[#19191B]">
                              <button
                                type="button"
                                onClick={() => updateQuantity(product.id, variant, quantity - 1)}
                                aria-label="Decrease quantity"
                                className="flex h-full w-7 cursor-pointer items-center justify-center text-[#898B91] hover:text-[#E8E4DC]"
                              >
                                <Minus size={11} strokeWidth={1.6} />
                              </button>
                              <span className="font-mono-archive w-7 text-center text-xs text-[#E8E4DC]">
                                {quantity}
                              </span>
                              <button
                                type="button"
                                disabled={quantity >= Math.max(1, Math.min(product.sampleStock || 10, 10))}
                                onClick={() => updateQuantity(product.id, variant, quantity + 1)}
                                aria-label="Increase quantity"
                                className="flex h-full w-7 cursor-pointer items-center justify-center text-[#898B91] hover:text-[#E8E4DC] disabled:cursor-not-allowed disabled:opacity-35"
                              >
                                <Plus size={11} strokeWidth={1.6} />
                              </button>
                            </div>

                            <span className="font-mono-archive text-sm text-[#E8E4DC]">
                              {formatPrice(lineTotal)}
                            </span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>

            {/* Footer actions */}
            {lineItems.length > 0 && (
              <div className="shrink-0 border-t border-[#34363A] bg-[#101012] px-6 py-5">
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-[#BFC2C7]">
                    <span>Product Subtotal</span>
                    <span className="font-mono-archive tabular-nums">{formatPrice(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-[#BFC2C7]">
                    <span>
                      Delivery ({itemCount} × {formatPrice(DELIVERY_CHARGE_PER_PRODUCT)})
                    </span>
                    <span className="font-mono-archive tabular-nums">
                      {formatPrice(shippingCost)}
                    </span>
                  </div>
                </div>
                <div className="mt-3 flex items-baseline justify-between border-t border-[#34363A]/75 pt-3">
                  <span className="text-xs tracking-[0.16em] text-[#9EA5B0] uppercase">Total</span>
                  <span className="font-mono-archive text-lg text-[#E8E4DC] tabular-nums">
                    {formatPrice(totalAmount)}
                  </span>
                </div>

                <div className="mt-5 flex flex-col gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      onGoCheckout();
                    }}
                    className="nyx-chrome-cta min-h-[46px] w-full cursor-pointer px-6 text-xs font-semibold tracking-[0.2em] uppercase"
                  >
                    Proceed to Checkout
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeDrawer();
                      onGoCartPage();
                    }}
                    className="min-h-[42px] w-full cursor-pointer border border-[#34363A] bg-transparent px-6 text-xs tracking-[0.18em] text-[#BFC2C7] uppercase transition-colors hover:border-[#BFC2C7] hover:text-[#E8E4DC]"
                  >
                    View Full Bag
                  </button>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
