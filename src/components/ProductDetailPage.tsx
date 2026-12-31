import { motion } from 'framer-motion';
import { ArrowLeft, Check, ChevronDown, Minus, Plus, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useCart } from '../context/CartContext';
import { isProductInStock, useProducts } from '../context/ProductsContext';
import { formatPrice, getCategoryLabel } from '../data/inventory';
import type { AccessoryCategoryId, Product } from '../types/store';
import { Footer } from './Footer';
import { MagneticButton } from './MagneticButton';
import { ProductGallery } from './ProductGallery';
import { SafeImage } from './SafeImage';
import { TiltCard3D } from './TiltCard3D';

interface ProductDetailPageProps {
  product: Product;
  onBackCatalogue: (category?: AccessoryCategoryId) => void;
  onSelectProduct: (product: Product) => void;
  onGoHome: () => void;
  onGoCart: () => void;
}

export function ProductDetailPage({
  product,
  onBackCatalogue,
  onSelectProduct,
  onGoHome,
  onGoCart,
}: ProductDetailPageProps) {
  const { addItem } = useCart();
  const { getRelatedProducts } = useProducts();
  const inStock = isProductInStock(product);
  const maxOrderQty = inStock ? Math.max(1, Math.min(product.sampleStock || 10, 10)) : 0;
  const [selectedVariant, setSelectedVariant] = useState(product.variants[0] || 'One Size');
  const [quantity, setQuantity] = useState(1);
  const [addedConfirm, setAddedConfirm] = useState(false);
  const [openAccordion, setOpenAccordion] = useState<'materials' | 'care' | 'shipping' | null>(
    'care',
  );

  useEffect(() => {
    setSelectedVariant(product.variants[0] || 'One Size');
    setQuantity(1);
    setAddedConfirm(false);
    setOpenAccordion('care');
  }, [product]);

  const handleAdd = () => {
    if (!inStock) return;
    addItem(product.id, selectedVariant, quantity, false);
    setAddedConfirm(true);
    window.setTimeout(() => setAddedConfirm(false), 1800);
  };

  return (
    <main className="nyx-inner-chamber min-h-[100svh] pt-16 text-[#ECEEF4] lg:pt-[72px]">
      {/* Breadcrumb bar */}
      <div className="nyx-inner-header border-b border-[#B8C4DA]/14">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <button
            type="button"
            onClick={() => onBackCatalogue(product.category)}
            className="inline-flex cursor-pointer items-center gap-2 text-xs tracking-[0.16em] text-[#898B91] transition-colors hover:text-[#E8E4DC]"
          >
            <ArrowLeft size={14} strokeWidth={1.6} />
            <span>Back to {getCategoryLabel(product.category)}</span>
          </button>

          <span className="font-mono-archive hidden text-xs text-[#898B91] sm:inline">
            {product.sku}
          </span>
        </div>
      </div>

      {/* Main Product Editorial Split */}
      <motion.section
        key={product.id}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto max-w-[1440px] px-5 pt-10 pb-24 sm:px-8 lg:px-12 lg:pt-14"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-16">
          {/* Left Interactive Auto-Carousel Gallery & Zoom Lightbox */}
          <ProductGallery
            productName={product.name}
            views={product.gallery}
            fallbackPosition={product.imagePosition}
          />

          {/* Right Contiguous Sticky Purchase Module */}
          <div className="lg:col-span-5">
            <div className="nyx-glass-panel p-6 sm:p-7 lg:sticky lg:top-28">
              <div className="flex flex-wrap items-center gap-2 text-xs tracking-[0.16em] text-[#98A8C8]">
                <span>{getCategoryLabel(product.category)}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-archive">{product.sku}</span>
                <span aria-hidden="true">·</span>
                <span>{product.sampleLabel}</span>
              </div>

              <h1 className="font-display nyx-chrome-heading mt-3 text-3xl font-normal tracking-[0.04em] [text-wrap:balance] sm:text-4xl">
                {product.name}
              </h1>
              {product.subtitle && (
                <p className="mt-1.5 text-sm text-[#95A0B4]">{product.subtitle}</p>
              )}

              <div className="mt-6 flex items-baseline justify-between border-y border-[#34363A]/75 py-4">
                <div className="flex items-baseline gap-3">
                  <span className="font-mono-archive text-2xl text-[#E8E4DC]">
                    {formatPrice(product.price)}
                  </span>
                  {product.originalPrice && product.originalPrice > product.price && (
                    <>
                      <span className="font-mono-archive text-sm text-[#8F959F] line-through">
                        {formatPrice(product.originalPrice)}
                      </span>
                      <span className="font-mono-archive text-xs tracking-[0.12em] text-[#D2D6DE]">
                        -{Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                      </span>
                    </>
                  )}
                </div>
                <span
                  className={`text-xs tracking-[0.12em] uppercase ${
                    inStock ? 'text-[#BFC2C7]' : 'text-[#A05E71]'
                  }`}
                >
                  {inStock ? 'In Stock' : 'Out of Stock'}
                </span>
              </div>

              <p className="mt-6 text-[15px] leading-[1.72] text-[#BFC2C7]">
                {product.description}
              </p>

              {/* Quantity & Add to Cart */}
              <div className="mt-8 flex items-center gap-3">
                <div className="flex h-12 shrink-0 items-center border border-[#34363A] bg-[#19191B]">
                  <button
                    type="button"
                    disabled={!inStock || quantity <= 1}
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="Decrease quantity"
                    className="flex h-full w-11 cursor-pointer items-center justify-center text-[#898B91] hover:text-[#E8E4DC] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Minus size={14} strokeWidth={1.6} />
                  </button>
                  <span className="font-mono-archive w-9 text-center text-sm text-[#E8E4DC]">
                    {inStock ? quantity : 0}
                  </span>
                  <button
                    type="button"
                    disabled={!inStock || quantity >= maxOrderQty}
                    onClick={() => setQuantity((q) => Math.min(maxOrderQty, q + 1))}
                    aria-label="Increase quantity"
                    className="flex h-full w-11 cursor-pointer items-center justify-center text-[#898B91] hover:text-[#E8E4DC] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    <Plus size={14} strokeWidth={1.6} />
                  </button>
                </div>

                <MagneticButton
                  disabled={!inStock}
                  onClick={handleAdd}
                  className="nyx-chrome-cta inline-flex h-12 flex-1 cursor-pointer items-center justify-center gap-2.5 px-6 text-xs font-semibold tracking-[0.2em] uppercase disabled:cursor-not-allowed disabled:opacity-45"
                >
                  {addedConfirm ? (
                    <>
                      <Check size={15} strokeWidth={2} />
                      <span>Added to Bag</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={15} strokeWidth={1.6} />
                      <span>{inStock ? 'Add to Cart' : 'Out of Stock'}</span>
                    </>
                  )}
                </MagneticButton>
              </div>

              {/* Accordions */}
              <div className="mt-10 divide-y divide-[#34363A]/65 border-y border-[#34363A]/65">
                {[
                  ...(product.materials.length > 0
                    ? [
                        {
                          id: 'materials' as const,
                          title: 'Materials & Finish',
                          body: (
                            <ul className="space-y-2 pb-5 text-sm text-[#898B91]">
                              {product.materials.map((line) => (
                                <li key={line}>{line}</li>
                              ))}
                            </ul>
                          ),
                        },
                      ]
                    : []),
                  {
                    id: 'care' as const,
                    title: 'Care & Patina',
                    body: <p className="pb-5 text-sm leading-relaxed text-[#898B91]">{product.care}</p>,
                  },
                  {
                    id: 'shipping' as const,
                    title: 'Shipping & Delivery',
                    body: (
                      <p className="pb-5 text-sm leading-relaxed text-[#898B91]">
                        A fixed delivery charge of ₹99 applies per product with Pan India delivery.
                        For order questions, contact nyxdripstore@gmail.com.
                      </p>
                    ),
                  },
                ].map((acc) => (
                  <div key={acc.id}>
                    <button
                      type="button"
                      onClick={() => setOpenAccordion((prev) => (prev === acc.id ? null : acc.id))}
                      className="flex min-h-[50px] w-full cursor-pointer items-center justify-between text-left text-xs tracking-[0.16em] text-[#E8E4DC]"
                    >
                      <span>{acc.title}</span>
                      <ChevronDown
                        size={15}
                        strokeWidth={1.5}
                        className={`text-[#898B91] transition-transform duration-200 ${
                          openAccordion === acc.id ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {openAccordion === acc.id && acc.body}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Related Products */}
        <div className="mt-20 border-t border-[#34363A]/65 pt-14">
          <p className="mb-2 text-xs tracking-[0.22em] text-[#898B91]">Archive Pairings</p>
          <h2 className="font-display mb-8 text-2xl font-normal tracking-[0.06em] text-[#E8E4DC] sm:text-3xl">
            Related Pieces
          </h2>

          <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 sm:gap-8">
            {getRelatedProducts(product, 3).map((rel, idx) => {
              const leadView = rel.gallery[0];
              const isLightSurface = leadView?.surface === 'light';
              const isContainFit = leadView?.fit === 'contain';
              const glareTone = (['ice', 'wine', 'chrome'] as const)[idx % 3];
              return (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => onSelectProduct(rel)}
                  className="group cursor-pointer text-left"
                >
                  <TiltCard3D maxTilt={6.5} glareTone={glareTone}>
                    <div
                      className={`aspect-[4/3] w-full overflow-hidden border border-[#B8C4DA]/20 transition-colors group-hover:border-[#D4DCEF]/60 ${
                        isLightSurface ? 'bg-white' : 'bg-[#030304]'
                      }`}
                    >
                      <SafeImage
                        src={rel.thumbnail || rel.image}
                        alt={rel.name}
                        objectPosition={rel.imagePosition}
                        className={`h-full w-full object-contain p-2.5 transition-transform duration-400 group-hover:scale-[1.03] sm:p-3.5 ${
                          !isProductInStock(rel) ? 'grayscale brightness-75' : ''
                        }`}
                      />
                    </div>
                  </TiltCard3D>
                  <div className="mt-3 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
                    <h3 className="font-display truncate text-xs tracking-[0.05em] text-[#ECEEF4] group-hover:text-[#FFFFFF] sm:text-sm">
                      {rel.name}
                    </h3>
                    <span className="font-mono-archive shrink-0 text-xs text-[#95A0B4] sm:text-sm">
                      {formatPrice(rel.price)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </motion.section>

      <div className="pb-20 lg:pb-0">
        <Footer onGoHome={onGoHome} onGoCatalogue={onBackCatalogue} onGoCart={onGoCart} />
      </div>

      {/* Compact Sticky Mobile Purchase Bar (<= 64px) */}
      <div className="fixed inset-x-0 bottom-0 z-30 flex h-16 items-center justify-between gap-4 border-t border-[#34363A] bg-[#090909]/95 px-5 lg:hidden">
        <div className="min-w-0">
          <p className="truncate text-xs text-[#E8E4DC]">{product.name}</p>
          <p className="font-mono-archive text-xs text-[#BFC2C7]">
            {formatPrice(product.price)}
          </p>
        </div>
        <button
          type="button"
          disabled={!inStock}
          onClick={handleAdd}
          className="min-h-[42px] shrink-0 cursor-pointer border border-[#E8E4DC] bg-[#E8E4DC] px-5 text-xs font-medium tracking-[0.16em] text-[#090909] uppercase disabled:border-[#34363A] disabled:bg-[#19191B] disabled:text-[#898B91]/50"
        >
          {addedConfirm ? 'Added' : inStock ? 'Add to Cart' : 'Out of Stock'}
        </button>
      </div>
    </main>
  );
}
