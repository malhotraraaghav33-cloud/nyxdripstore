import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getProductById } from '../data/inventory';
import type {
  AppliedCoupon,
  AppliedReferral,
  CartItem,
  Product,
  ShippingTier,
} from '../types/store';

const STORAGE_KEY = 'nyxdripstore_demo_cart_v1';

export const FREE_SHIPPING_THRESHOLD = 1000;
export const STANDARD_SHIPPING_FEE = 35;
export const EXPRESS_SHIPPING_FEE = 65;

export const DEMO_COUPONS: Record<string, AppliedCoupon> = {
  NYX10: {
    code: 'NYX10',
    label: '10% off subtotal (demo)',
    type: 'percent',
    value: 10,
  },
  CHROME15: {
    code: 'CHROME15',
    label: '15% off archive pieces (demo)',
    type: 'percent',
    value: 15,
  },
  FREESHIP: {
    code: 'FREESHIP',
    label: 'Complimentary standard shipping (demo)',
    type: 'freeship',
    value: 0,
  },
};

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
  applyCoupon: (rawCode: string) => { ok: boolean; message: string };
  removeCoupon: () => void;
  appliedReferral: AppliedReferral | null;
  referralDiscount: number;
  applyReferral: (rawCode: string) => { ok: boolean; message: string };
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
      if (!product || product.sampleStock <= 0) {
        setNotice('This sample edition is currently out of stock.');
        return;
      }

      const chosenVariant = variant || product.variants[0] || 'One Size';
      const safeQty = Math.max(1, Math.min(quantity, product.sampleStock));

      setItems((prev) => {
        const idx = prev.findIndex(
          (item) => item.productId === productId && item.variant === chosenVariant,
        );
        if (idx === -1) {
          return [...prev, { productId, variant: chosenVariant, quantity: safeQty }];
        }
        const next = [...prev];
        const merged = Math.min(product.sampleStock, next[idx].quantity + safeQty);
        next[idx] = { ...next[idx], quantity: merged };
        return next;
      });

      setNotice(`Added ${product.name} (${chosenVariant})`);
      if (openAfterAdd) {
        setIsDrawerOpen(true);
      }
    },
    [],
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

      const clamped = Math.min(quantity, Math.max(1, product.sampleStock));
      setItems((prev) =>
        prev.map((item) =>
          item.productId === productId && item.variant === variant
            ? { ...item, quantity: clamped }
            : item,
        ),
      );
    },
    [],
  );

  const clearCart = useCallback(() => {
    setItems([]);
    setAppliedCoupon(null);
    setAppliedReferral(null);
  }, []);

  const applyCoupon = useCallback((rawCode: string) => {
    const normalized = rawCode.trim().toUpperCase();
    if (!normalized) {
      return { ok: false, message: 'Enter a promo code to apply discount.' };
    }
    const found = DEMO_COUPONS[normalized];
    if (!found) {
      return {
        ok: false,
        message: 'Demo code not recognized. Try NYX10, CHROME15, or FREESHIP.',
      };
    }
    setAppliedCoupon(found);
    return { ok: true, message: `${found.code} applied — ${found.label}.` };
  }, []);

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const applyReferral = useCallback((rawCode: string) => {
    const normalized = rawCode.trim().toUpperCase();
    if (!normalized) {
      return { ok: false, message: 'Enter a friend referral code (e.g. REF-NYX25).' };
    }
    if (!/^(REF-|NYX-)[A-Z0-9]{3,}$/.test(normalized)) {
      return {
        ok: false,
        message: 'Enter a valid demo referral format such as REF-NYX25 or NYX-KAI09.',
      };
    }
    const referral: AppliedReferral = {
      code: normalized,
      label: '$25 referral welcome credit (demo)',
      discountAmount: 25,
    };
    setAppliedReferral(referral);
    return { ok: true, message: `Referral ${normalized} applied.` };
  }, []);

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
  }, [items]);

  const itemCount = useMemo(
    () => lineItems.reduce((sum, entry) => sum + entry.quantity, 0),
    [lineItems],
  );

  const subtotal = useMemo(
    () => lineItems.reduce((sum, entry) => sum + entry.lineTotal, 0),
    [lineItems],
  );

  const couponDiscount = useMemo(() => {
    if (!appliedCoupon || appliedCoupon.type !== 'percent' || subtotal <= 0) return 0;
    return Math.round((subtotal * appliedCoupon.value) / 100);
  }, [appliedCoupon, subtotal]);

  const referralDiscount = useMemo(() => {
    if (!appliedReferral || subtotal <= 0) return 0;
    return Math.min(appliedReferral.discountAmount, Math.max(0, subtotal - couponDiscount));
  }, [appliedReferral, subtotal, couponDiscount]);

  const shippingCost = useMemo(() => {
    if (subtotal <= 0) return 0;
    if (shippingTier === 'express') return EXPRESS_SHIPPING_FEE;
    if (subtotal >= FREE_SHIPPING_THRESHOLD || appliedCoupon?.type === 'freeship') return 0;
    return STANDARD_SHIPPING_FEE;
  }, [subtotal, shippingTier, appliedCoupon]);

  const totalAmount = useMemo(() => {
    if (subtotal <= 0) return 0;
    return Math.max(0, subtotal - couponDiscount - referralDiscount) + shippingCost;
  }, [subtotal, couponDiscount, referralDiscount, shippingCost]);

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
