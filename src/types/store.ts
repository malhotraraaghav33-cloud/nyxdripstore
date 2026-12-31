export type AccessoryCategoryId =
  | 'all'
  | 'necklaces'
  | 'cross-pendants'
  | 'bracelets'
  | 'rings'
  | 'earrings'
  | 'glasses'
  | 'wallets'
  | 'caps'
  | 'other-accessories';

export type CollectionFilter = 'all' | 'featured' | 'best-sellers' | 'new-arrivals';

export type StockFilter = 'all' | 'in-stock' | 'out-of-stock';

export type SortOption = 'featured' | 'newest' | 'price-asc' | 'price-desc';

export type ShippingTier = 'standard' | 'express';

export type PolicyTab = 'shipping' | 'returns' | 'privacy' | 'terms';

export type AccountTab = 'profile' | 'addresses' | 'orders' | 'refer' | 'wallet';

export type AppView =
  | 'home'
  | 'catalogue'
  | 'product'
  | 'cart'
  | 'checkout'
  | 'account'
  | 'about'
  | 'contact'
  | 'policies';

export type PaymentMethod = 'upi' | 'credit-card' | 'debit-card';

export interface CategoryDefinition {
  id: AccessoryCategoryId;
  label: string;
}

export interface ProductGalleryView {
  id: string;
  label: string;
  image: string;
  /** Lightweight thumbnail image used for cards, carousels, and thumbnail strips */
  thumbnail?: string;
  /** Full-resolution image loaded lazily only inside the interactive zoom viewer */
  fullImage?: string;
  /** Background matte tone matched to the photograph's studio backdrop */
  surface?: 'light' | 'dark';
  /** Framing mode — defaults to cover; use contain for clean cutout product shots */
  fit?: 'contain' | 'cover';
  objectPosition?: string;
  filterClass?: string;
  scaleClass?: string;
}

export type UserRole = 'customer' | 'admin';

export interface Product {
  id: string;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  category: Exclude<AccessoryCategoryId, 'all'>;
  price: number;
  /** Optional compare-at / original price for future real inventory discounts */
  originalPrice?: number;
  currency: 'INR' | 'USD';
  /** Computed availability flag — safe to expose publicly */
  inStock?: boolean;
  /** Internal inventory quantity — populated only for verified admin sessions or local seed; NEVER display exact unit counts to customers */
  sampleStock: number;
  isFeatured: boolean;
  /** Optional explicit Best Seller flag (falls back to isFeatured when omitted) */
  isBestSeller?: boolean;
  /** Optional explicit New Arrival flag (falls back to releaseOrder when omitted) */
  isNewArrival?: boolean;
  releaseOrder: number;
  image: string;
  /** Optional lightweight thumbnail for fast cards/wheels */
  thumbnail?: string;
  imagePosition?: string;
  gallery: ProductGalleryView[];
  variants: string[];
  description: string;
  materials: string[];
  care: string;
  origin: string;
  sampleLabel: string;
}

export interface CartItem {
  productId: string;
  variant: string;
  quantity: number;
}

export interface AppliedCoupon {
  code: string;
  label: string;
  type: 'percent' | 'fixed' | 'freeship';
  value: number;
  discountAmount?: number;
  maxDiscountAmount?: number | null;
  minOrderAmount?: number;
  verifiedByBackend?: boolean;
}

export interface AppliedReferral {
  code: string;
  label: string;
  discountAmount: number;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface OrderTrackingStep {
  label: string;
  date: string;
  completed: boolean;
  current?: boolean;
}

export interface DemoOrderReceipt {
  orderRef: string;
  placedAt: string;
  status: string;
  trackingNumber: string;
  fullName: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  paymentMethod: PaymentMethod;
  shippingTier: ShippingTier;
  couponCode?: string;
  referralCode?: string;
  subtotal: number;
  couponDiscount: number;
  referralDiscount: number;
  shipping: number;
  total: number;
  trackingSteps: OrderTrackingStep[];
  items: {
    productId: string;
    name: string;
    sku: string;
    variant: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    image: string;
  }[];
}

export interface RewardLedgerEntry {
  id: string;
  title: string;
  date: string;
  amount: number;
  type: 'credit' | 'debit';
}

export interface CustomerProfile {
  id?: string;
  fullName: string;
  email: string;
  phone: string;
  role?: UserRole;
  memberSince: string;
  tierLabel: string;
  referralCode: string;
}

export interface AdminProductRow {
  id: string;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  category: Exclude<AccessoryCategoryId, 'all'>;
  price: number;
  original_price: number | null;
  currency: 'INR' | 'USD';
  stock_quantity: number;
  in_stock: boolean;
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  release_order: number;
  description: string;
  care: string;
  images: string[];
  created_at: string;
  updated_at: string;
}

