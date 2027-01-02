export type AdminRouteId =
  | 'dashboard'
  | 'products'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'coupons'
  | 'refer-earn'
  | 'reward-wallet'
  | 'shipping'
  | 'homepage'
  | 'payments'
  | 'reports'
  | 'notifications'
  | 'settings'
  | 'audit-logs';

export type AdminModuleTier = 'live' | 'partial' | 'awaiting-schema';

export interface VerifiedAdminIdentity {
  userId: string;
  email: string;
  fullName: string;
  role: 'admin';
  verifiedAt: string;
  rpcVerified: boolean;
}

export interface AdminProductSummaryRow {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  stock_quantity: number;
  in_stock: boolean;
  updated_at: string;
}

export interface AdminProductFullRow {
  id: string;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  category: string;
  price: number;
  original_price: number | null;
  currency: 'INR' | 'USD';
  stock_quantity: number;
  in_stock: boolean;
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_visible?: boolean;
  release_order: number;
  images: string[];
  description: string;
  care: string;
  created_at: string;
  updated_at: string;
}

export interface AdminProductPayload {
  id: string;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  category: string;
  price: number;
  original_price: number | null;
  currency: 'INR' | 'USD';
  stock_quantity: number;
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_visible?: boolean;
  release_order: number;
  images: string[];
  description: string;
  care: string;
}

export interface AdminOrderItemRow {
  id: string;
  order_id: string;
  product_id: string | null;
  product_name: string;
  sku: string;
  variant: string;
  quantity: number;
  unit_price: number;
  line_total: number;
  image_url: string | null;
  created_at: string;
}

export interface AdminOrderSummaryRow {
  id: string;
  order_ref: string;
  user_id?: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  shipping_address_text?: string;
  shipping_address?: Record<string, unknown> | string;
  shipping_city?: string;
  shipping_postal_code?: string;
  shipping_country?: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  tracking_number?: string | null;
  currency?: string;
  subtotal?: number;
  discount_total?: number;
  shipping_total?: number;
  total_amount: number;
  created_at: string;
  updated_at?: string;
}

export interface AdminCustomerRow {
  id: string;
  email: string | null;
  full_name: string;
  phone: string;
  role: 'customer' | 'admin';
  created_at: string;
  updated_at: string;
  order_count: number;
  paid_spend: number;
}

export interface AdminSectionResult<T> {
  data: T | null;
  error: string | null;
}

export interface AdminDashboardSnapshot {
  fetchedAt: string;
  products: AdminSectionResult<{
    totalCount: number;
    inStockCount: number;
    outOfStockCount: number;
    lowStockCount: number;
    totalUnits: number;
    inventoryValue: number;
    categoryCounts: { category: string; count: number; units: number; value: number }[];
    recentUpdates: AdminProductSummaryRow[];
  }>;
  profiles: AdminSectionResult<{
    totalAccounts: number;
    customerCount: number;
    adminCount: number;
  }>;
  orders: AdminSectionResult<{
    totalOrders: number;
    paidRevenue: number;
    paidOrderCount: number;
    pendingOrderCount: number;
    cancelledOrderCount: number;
    paymentMethodBreakdown: { method: string; count: number }[];
    statusBreakdown: { status: string; count: number }[];
    recentOrders: AdminOrderSummaryRow[];
  }>;
}

export interface AdminModuleDescriptor {
  id: Exclude<AdminRouteId, 'dashboard'>;
  label: string;
  path: string;
  group: 'operations' | 'growth' | 'storefront' | 'system';
  tier: AdminModuleTier;
  dbSummary: string;
  existingTables: string[];
  requiredMigrations: string[];
  plannedColumns: string[];
  notes?: string;
}

export type AdminCouponDiscountType = 'percentage' | 'fixed';

export type AdminCouponComputedStatus = 'active' | 'scheduled' | 'expired' | 'exhausted' | 'disabled';

export interface AdminCouponRow {
  id: string;
  code: string;
  description: string;
  discount_type: AdminCouponDiscountType;
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  total_usage_limit: number | null;
  per_customer_usage_limit: number | null;
  used_count: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminCouponPayload {
  code: string;
  description: string;
  discount_type: AdminCouponDiscountType;
  discount_value: number;
  min_order_amount: number;
  max_discount_amount: number | null;
  total_usage_limit: number | null;
  per_customer_usage_limit: number | null;
  starts_at: string | null;
  expires_at: string | null;
  is_active: boolean;
}

export interface AdminCouponRedemptionRow {
  id: string;
  coupon_id: string;
  code: string;
  user_id: string | null;
  customer_email: string;
  order_id: string | null;
  subtotal_amount: number;
  discount_amount: number;
  redeemed_at: string;
}
