import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { SAMPLE_PRODUCTS } from '../data/inventory';
import type {
  CustomerProfile,
  DemoOrderReceipt,
  RewardLedgerEntry,
  SavedAddress,
} from '../types/store';

/**
 * Temporary frontend-only demonstration state for customer account UI.
 * Nothing here authenticates with a server or persists to a database.
 */

const INITIAL_ADDRESSES: SavedAddress[] = [
  {
    id: 'addr-demo-1',
    label: 'Home Studio',
    fullName: 'Kieran Vale',
    phone: '+1 212 555 0184',
    address: '412 Mercer St, Apt 4B',
    city: 'New York',
    postalCode: '10012',
    country: 'United States',
    isDefault: true,
  },
  {
    id: 'addr-demo-2',
    label: 'Design Office',
    fullName: 'Kieran Vale',
    phone: '+1 212 555 0149',
    address: '88 Crosby St, Floor 3',
    city: 'New York',
    postalCode: '10012',
    country: 'United States',
    isDefault: false,
  },
];

const INITIAL_ORDERS: DemoOrderReceipt[] = [
  {
    orderRef: 'NYX-1842',
    placedAt: 'December 18, 2026',
    status: 'In Transit',
    trackingNumber: 'NYX-TRK-902481',
    fullName: 'Kieran Vale',
    email: 'member@nyxdripstore.com',
    phone: '+1 212 555 0184',
    address: '412 Mercer St, Apt 4B',
    city: 'New York',
    postalCode: '10012',
    country: 'United States',
    paymentMethod: 'credit-card',
    shippingTier: 'express',
    couponCode: 'NYX10',
    subtotal: SAMPLE_PRODUCTS[0].price,
    couponDiscount: Math.round(SAMPLE_PRODUCTS[0].price * 0.1),
    referralDiscount: 0,
    shipping: 65,
    total: SAMPLE_PRODUCTS[0].price - Math.round(SAMPLE_PRODUCTS[0].price * 0.1) + 65,
    trackingSteps: [
      { label: 'Order Placed (Demo)', date: 'Dec 18 · 14:22', completed: true },
      { label: 'Atelier Inspection', date: 'Dec 19 · 09:40', completed: true },
      { label: 'Dispatched via Courier', date: 'Dec 20 · 18:05', completed: true },
      { label: 'In Transit to Hub', date: 'Dec 22 · Current', completed: false, current: true },
      { label: 'Out for Delivery', date: 'Estimated Dec 29', completed: false },
    ],
    items: [
      {
        productId: SAMPLE_PRODUCTS[0].id,
        name: SAMPLE_PRODUCTS[0].name,
        sku: SAMPLE_PRODUCTS[0].sku,
        variant: SAMPLE_PRODUCTS[0].variants[1] || SAMPLE_PRODUCTS[0].variants[0],
        quantity: 1,
        unitPrice: SAMPLE_PRODUCTS[0].price,
        lineTotal: SAMPLE_PRODUCTS[0].price,
        image: SAMPLE_PRODUCTS[0].image,
      },
    ],
  },
  {
    orderRef: 'NYX-1619',
    placedAt: 'November 29, 2026',
    status: 'Delivered',
    trackingNumber: 'NYX-TRK-881204',
    fullName: 'Kieran Vale',
    email: 'member@nyxdripstore.com',
    phone: '+1 212 555 0184',
    address: '412 Mercer St, Apt 4B',
    city: 'New York',
    postalCode: '10012',
    country: 'United States',
    paymentMethod: 'upi',
    shippingTier: 'standard',
    subtotal: SAMPLE_PRODUCTS[3].price,
    couponDiscount: 0,
    referralDiscount: 25,
    shipping: 35,
    total: SAMPLE_PRODUCTS[3].price - 25 + 35,
    trackingSteps: [
      { label: 'Order Placed (Demo)', date: 'Nov 29 · 11:10', completed: true },
      { label: 'Atelier Inspection', date: 'Nov 30 · 10:15', completed: true },
      { label: 'Dispatched via Courier', date: 'Dec 01 · 16:45', completed: true },
      { label: 'Arrived at Local Hub', date: 'Dec 03 · 08:20', completed: true },
      { label: 'Delivered', date: 'Dec 04 · 13:52', completed: true },
    ],
    items: [
      {
        productId: SAMPLE_PRODUCTS[3].id,
        name: SAMPLE_PRODUCTS[3].name,
        sku: SAMPLE_PRODUCTS[3].sku,
        variant: SAMPLE_PRODUCTS[3].variants[2] || SAMPLE_PRODUCTS[3].variants[0],
        quantity: 1,
        unitPrice: SAMPLE_PRODUCTS[3].price,
        lineTotal: SAMPLE_PRODUCTS[3].price,
        image: SAMPLE_PRODUCTS[3].image,
      },
    ],
  },
];

const INITIAL_LEDGER: RewardLedgerEntry[] = [
  {
    id: 'rw-1',
    title: 'Sample Referral Credit — Friend First Order',
    date: 'Dec 12, 2026',
    amount: 45,
    type: 'credit',
  },
  {
    id: 'rw-2',
    title: 'Sign-Up Welcome Bonus',
    date: 'Nov 20, 2026',
    amount: 25,
    type: 'credit',
  },
  {
    id: 'rw-3',
    title: 'Sample Order Redemption — NYX-1619',
    date: 'Nov 29, 2026',
    amount: -15,
    type: 'debit',
  },
];

interface DemoCustomerContextValue {
  isSignedIn: boolean;
  profile: CustomerProfile;
  addresses: SavedAddress[];
  orders: DemoOrderReceipt[];
  rewardBalance: number;
  rewardLedger: RewardLedgerEntry[];
  referralCount: number;
  newsletterEmail: string | null;
  signInDemo: (email: string, fullName?: string) => void;
  registerDemo: (fullName: string, email: string, phone?: string) => void;
  signOutDemo: () => void;
  updateProfile: (updates: Partial<Pick<CustomerProfile, 'fullName' | 'phone'>>) => void;
  addAddress: (address: Omit<SavedAddress, 'id'>) => void;
  updateAddress: (id: string, address: Omit<SavedAddress, 'id'>) => void;
  deleteAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  recordDemoOrder: (order: DemoOrderReceipt) => void;
  redeemSampleReward: (amount: number, label: string) => { ok: boolean; message: string };
  subscribeNewsletter: (email: string) => void;
}

const DemoCustomerContext = createContext<DemoCustomerContextValue | null>(null);

export function DemoCustomerProvider({ children }: { children: ReactNode }) {
  const [isSignedIn, setIsSignedIn] = useState(false);
  const [profile, setProfile] = useState<CustomerProfile>({
    fullName: 'NYXDRIP Member',
    email: '',
    phone: '',
    memberSince: 'November 2026',
    tierLabel: 'Member',
    referralCode: 'REF-NYX25',
  });
  const [addresses, setAddresses] = useState<SavedAddress[]>(INITIAL_ADDRESSES);
  const [orders, setOrders] = useState<DemoOrderReceipt[]>(INITIAL_ORDERS);
  const [rewardLedger, setRewardLedger] = useState<RewardLedgerEntry[]>(INITIAL_LEDGER);
  const [referralCount] = useState(3);
  const [newsletterEmail, setNewsletterEmail] = useState<string | null>(null);

  const rewardBalance = useMemo(
    () => rewardLedger.reduce((sum, entry) => sum + entry.amount, 0),
    [rewardLedger],
  );

  const signInDemo = useCallback((email: string, fullName?: string) => {
    const cleanEmail = email.trim();
    setProfile((prev) => ({
      ...prev,
      email: cleanEmail || prev.email,
      fullName: fullName?.trim() || (cleanEmail ? cleanEmail.split('@')[0] : prev.fullName),
    }));
    setIsSignedIn(true);
  }, []);

  const registerDemo = useCallback((fullName: string, email: string, phone = '') => {
    const cleanName = fullName.trim() || 'New Member';
    const cleanEmail = email.trim();
    const shortTag = cleanName
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 4)
      .toUpperCase() || 'NYX';
    setProfile({
      fullName: cleanName,
      email: cleanEmail,
      phone: phone.trim(),
      memberSince: new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      tierLabel: 'Member',
      referralCode: `REF-${shortTag}25`,
    });
    setIsSignedIn(true);
  }, []);

  const signOutDemo = useCallback(() => {
    setIsSignedIn(false);
  }, []);

  const updateProfile = useCallback(
    (updates: Partial<Pick<CustomerProfile, 'fullName' | 'phone'>>) => {
      setProfile((prev) => ({
        ...prev,
        ...updates,
      }));
    },
    [],
  );

  const addAddress = useCallback((address: Omit<SavedAddress, 'id'>) => {
    const newId = `addr-${Date.now()}`;
    setAddresses((prev) => {
      const normalized = address.isDefault ? prev.map((a) => ({ ...a, isDefault: false })) : prev;
      return [{ ...address, id: newId }, ...normalized];
    });
  }, []);

  const updateAddress = useCallback((id: string, address: Omit<SavedAddress, 'id'>) => {
    setAddresses((prev) =>
      prev.map((item) => {
        if (item.id === id) return { ...address, id };
        if (address.isDefault) return { ...item, isDefault: false };
        return item;
      }),
    );
  }, []);

  const deleteAddress = useCallback((id: string) => {
    setAddresses((prev) => {
      const remaining = prev.filter((item) => item.id !== id);
      if (remaining.length > 0 && !remaining.some((a) => a.isDefault)) {
        remaining[0] = { ...remaining[0], isDefault: true };
      }
      return remaining;
    });
  }, []);

  const setDefaultAddress = useCallback((id: string) => {
    setAddresses((prev) => prev.map((item) => ({ ...item, isDefault: item.id === id })));
  }, []);

  const recordDemoOrder = useCallback((order: DemoOrderReceipt) => {
    setOrders((prev) => [order, ...prev]);
  }, []);

  const redeemSampleReward = useCallback(
    (amount: number, label: string) => {
      const current = rewardLedger.reduce((sum, entry) => sum + entry.amount, 0);
      if (amount > current) {
        return { ok: false, message: 'Insufficient wallet balance for this voucher.' };
      }
      const entry: RewardLedgerEntry = {
        id: `rw-${Date.now()}`,
        title: label,
        date: new Date().toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
        amount: -amount,
        type: 'debit',
      };
      setRewardLedger((prev) => [entry, ...prev]);
      return {
        ok: true,
        message: 'Voucher generated. Use code NYX10 at bag or checkout.',
      };
    },
    [rewardLedger],
  );

  const subscribeNewsletter = useCallback((email: string) => {
    setNewsletterEmail(email.trim());
  }, []);

  const value = useMemo<DemoCustomerContextValue>(
    () => ({
      isSignedIn,
      profile,
      addresses,
      orders,
      rewardBalance,
      rewardLedger,
      referralCount,
      newsletterEmail,
      signInDemo,
      registerDemo,
      signOutDemo,
      updateProfile,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
      recordDemoOrder,
      redeemSampleReward,
      subscribeNewsletter,
    }),
    [
      isSignedIn,
      profile,
      addresses,
      orders,
      rewardBalance,
      rewardLedger,
      referralCount,
      newsletterEmail,
      signInDemo,
      registerDemo,
      signOutDemo,
      updateProfile,
      addAddress,
      updateAddress,
      deleteAddress,
      setDefaultAddress,
      recordDemoOrder,
      redeemSampleReward,
      subscribeNewsletter,
    ],
  );

  return <DemoCustomerContext.Provider value={value}>{children}</DemoCustomerContext.Provider>;
}

export function useDemoCustomer(): DemoCustomerContextValue {
  const ctx = useContext(DemoCustomerContext);
  if (!ctx) throw new Error('useDemoCustomer must be used within DemoCustomerProvider');
  return ctx;
}
