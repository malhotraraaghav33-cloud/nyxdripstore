import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  DELIVERY_CHARGE_PER_PRODUCT,
  calculateDeliveryCharge,
  calculateOrderTotals,
  validateDiscountCode,
} from '../lib/pricing';
import { isProductInStock, useProducts } from './ProductsContext';
import type {
  AppliedCoupon,
  AppliedReferral,
  CartItem,
  Product,
  ShippingTier,
} from '../types/store';

const STORAGE_KEY = 'nyxdripstore_demo_cart_v1';

export { DELIVERY_CHARGE_PER_PRODUCT };

interface CartLineItem {
  product: Product;
  variant: string;
  quantity: number;
  lineTotal: number;
}

interface CartContextValue {
  items: CartItem[];
  lineItems: CartLineItem[];
  itemCount: number;
  subtotal: number;
  shippingTier: ShippingTier;
  setShippingTier: (tier: ShippingTier) => void;
  appliedCoupon: AppliedCoupon | null;
  couponDiscount: number;
  applyCoupon: (rawCode: string, customerEmail?: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  appliedReferral: AppliedReferral | null;
  referralDiscount: number;
  applyReferral: (rawCode: string, customerEmail?: string) => Promise<{ ok: boolean; message: string }>;
  removeReferral: () => void;
  shippingCost: number;
  totalAmount: number;
  isDrawerOpen: boolean;
  notice: string | null;
  openDrawer: () => void;
  closeDrawer: () => void;
  addItem: (productId: string, variant?: string, quantity?: number, openAfterAdd?: boolean) => void;
  removeItem: (productId: string, variant: string) => void;
  updateQuantity: (productId: string, variant: string, quantity: number) => void;
  clearCart: () => void;
  dismissNotice: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function readInitialCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is CartItem =>
        entry &&
        typeof entry.productId === 'string' &&
        typeof entry.variant === 'string' &&
        typeof entry.quantity === 'number' &&
        entry.quantity > 0,
    );
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const { getProductById } = useProducts();
  const [items, setItems] = useState<CartItem[]>(readInitialCart);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [shippingTier, setShippingTier] = useState<ShippingTier>('standard');
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [appliedReferral, setAppliedReferral] = useState<AppliedReferral | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota or private-mode restrictions
    }
  }, [items]);

  useEffect(() => {
    if (items.length === 0) {
      setAppliedCoupon(null);
      setAppliedReferral(null);
    }
  }, [items.length]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const openDrawer = useCallback(() => setIsDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setIsDrawerOpen(false), []);
  const dismissNotice = useCallback(() => setNotice(null), []);

  const addItem = useCallback(
    (productId: string, variant?: string, quantity = 1, openAfterAdd = false) => {
      const product = getProductById(productId);
      if (!product || !isProductInStock(product)) {
        setNotice('This item is currently out of stock.');
        return;
      }

      const chosenVariant = variant || product.variants[0] || 'One Size';
      const maxPerOrder = Math.max(1, Math.min(product.sampleStock || 10, 10));
      const safeQty = Math.max(1, Math.min(quantity, maxPerOrder));

      setItems((prev) => {
        const idx = prev.findIndex(
          (item) => item.productId === productId && item.variant === chosenVariant,
        );
        if (idx === -1) {
          return [...prev, { productId, variant: chosenVariant, quantity: safeQty }];
        }
        const next = [...prev];
        const merged = Math.min(maxPerOrder, next[idx].quantity + safeQty);
        next[idx] = { ...next[idx], quantity: merged };
        return next;
      });

      setNotice(`Added ${product.name}`);
      if (openAfterAdd) {
        setIsDrawerOpen(true);
      }
    },
    [getProductById],
  );

  const removeItem = useCallback((productId: string, variant: string) => {
    setItems((prev) =>
      prev.filter((item) => !(item.productId === productId && item.variant === variant)),
    );
  }, []);

  const updateQuantity = useCallback(
    (productId: string, variant: string, quantity: number) => {
      const product = getProductById(productId);
      if (!product) return;

      if (quantity <= 0) {
        setItems((prev) =>
          prev.filter((item) => !(item.productId === productId && item.variant === variant)),
        );
        return;
      }

      const maxPerOrder = Math.max(1, Math.min(product.sampleStock || 10, 10));
      const clamped = Math.min(quantity, maxPerOrder);
      setItems((prev) =>
        prev.map((item) =>
          item.productId === productId && item.variant === variant
            ? { ...item, quantity: clamped }
            : item,
        ),
      );
    },
    [getProductById],
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
    setAppliedReferral(null);
  }, []);

  const applyCoupon = useCallback(
    async (rawCode: string, customerEmail?: string): Promise<{ ok: boolean; message: string }> => {
      const normalized = rawCode.trim().toUpperCase();
      if (!normalized) {
        return { ok: false, message: 'Please enter a discount code.' };
      }

      const res = await validateDiscountCode(normalized, items, customerEmail);
      if (!res.ok || !res.code) {
        return { ok: false, message: res.message };
      }

      setAppliedCoupon({
        code: res.code,
        label:
          res.discountType === 'fixed'
            ? `₹${res.discountValue ?? res.discountAmount ?? 0} OFF`
            : `${res.discountValue ?? 0}% OFF`,
        type: res.discountType === 'fixed' ? 'fixed' : 'percent',
        value: res.discountValue ?? 0,
        discountAmount: res.discountAmount ?? 0,
        maxDiscountAmount: res.maxDiscountAmount ?? null,
        minOrderAmount: res.minOrderAmount ?? 0,
        verifiedByBackend: true,
      });

      return { ok: true, message: res.message };
    },
    [items],
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const applyReferral = useCallback(
    async (rawCode: string, customerEmail?: string): Promise<{ ok: boolean; message: string }> => {
      return applyCoupon(rawCode, customerEmail);
    },
    [applyCoupon],
  );

  const removeReferral = useCallback(() => {
    setAppliedReferral(null);
  }, []);

  const lineItems = useMemo<CartLineItem[]>(() => {
    return items
      .map((item) => {
        const product = getProductById(item.productId);
        if (!product) return null;
        return {
          product,
          variant: item.variant,
          quantity: item.quantity,
          lineTotal: product.price * item.quantity,
        };
      })
      .filter((entry): entry is CartLineItem => entry !== null);
  }, [items, getProductById]);

  const itemCount = useMemo(
    () => lineItems.reduce((sum, entry) => sum + entry.quantity, 0),
    [lineItems],
  );

  const subtotal = useMemo(
    () => lineItems.reduce((sum, entry) => sum + entry.lineTotal, 0),
    [lineItems],
  );

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || subtotal <= 0) return 0;
    if (appliedCoupon.minOrderAmount && subtotal < appliedCoupon.minOrderAmount) return 0;
    if (appliedCoupon.type === 'fixed') {
      return Math.max(0, Math.min(subtotal, Math.round(appliedCoupon.discountAmount ?? appliedCoupon.value)));
    }
    if (appliedCoupon.type === 'percent') {
      let computed = Math.floor((subtotal * appliedCoupon.value) / 100);
      if (appliedCoupon.maxDiscountAmount !== null && appliedCoupon.maxDiscountAmount !== undefined) {
        computed = Math.min(computed, appliedCoupon.maxDiscountAmount);
      }
      return Math.max(0, Math.min(subtotal, computed));
    }
    return 0;
  }, [appliedCoupon, subtotal]);

  const referralDiscount = useMemo(() => {
    if (!appliedReferral || subtotal <= 0) return 0;
    return Math.min(appliedReferral.discountAmount, Math.max(0, subtotal - couponDiscount));
  }, [appliedReferral, subtotal, couponDiscount]);

  const shippingCost = useMemo(() => {
    if (subtotal <= 0 || itemCount <= 0) return 0;
    return calculateDeliveryCharge(itemCount);
  }, [subtotal, itemCount]);

  const totalAmount = useMemo(() => {
    return calculateOrderTotals({
      subtotal,
      itemCount,
      discountAmount: couponDiscount + referralDiscount,
    }).finalPayableAmount;
  }, [subtotal, itemCount, couponDiscount, referralDiscount]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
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
      isDrawerOpen,
      notice,
      openDrawer,
      closeDrawer,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      dismissNotice,
    }),
    [
      items,
      lineItems,
      itemCount,
      subtotal,
      shippingTier,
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
      isDrawerOpen,
      notice,
      openDrawer,
      closeDrawer,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      dismissNotice,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
