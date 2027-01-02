import type { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from './supabase';
import type {
  AdminCouponComputedStatus,
  AdminCouponPayload,
  AdminCouponRedemptionRow,
  AdminCouponRow,
  AdminCustomerRow,
  AdminDashboardSnapshot,
  AdminModuleDescriptor,
  AdminOrderItemRow,
  AdminOrderSummaryRow,
  AdminProductFullRow,
  AdminProductPayload,
  AdminProductSummaryRow,
  VerifiedAdminIdentity,
} from '../types/admin';

export const PRODUCT_IMAGES_BUCKET = 'product-images';
export const MAX_PRODUCT_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_PRODUCT_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};

export const PRODUCT_CATEGORIES = [
  'necklaces',
  'cross-pendants',
  'bracelets',
  'rings',
  'earrings',
  'glasses',
  'wallets',
  'caps',
  'other-accessories',
] as const;

export const ORDER_STATUS_OPTIONS = [
  'pending_payment',
  'confirmed',
  'preparing',
  'in_transit',
  'delivered',
  'cancelled',
] as const;

export const ADMIN_MODULE_CATALOG: AdminModuleDescriptor[] = [
  {
    id: 'products',
    label: 'Products',
    path: '/admin/products',
    group: 'operations',
    tier: 'live',
    dbSummary: 'Full CRUD connected to public.products with Supabase Storage image uploads, multi-image ordering, and visibility toggle.',
    existingTables: ['public.products', 'public.public_products'],
    requiredMigrations: ['Run supabase/migrations/20261231_admin_upgrade_storage_coupons.sql to enable product-images Storage bucket and is_visible column.'],
    plannedColumns: ['Product', 'SKU', 'Category', 'Price', 'Stock', 'Visibility', 'Flags'],
  },
  {
    id: 'inventory',
    label: 'Inventory',
    path: '/admin/inventory',
    group: 'operations',
    tier: 'live',
    dbSummary: 'Live stock quantity control connected to public.products. Auto-deducts on order confirmation once the upgrade migration is applied.',
    existingTables: ['public.products (stock_quantity, generated in_stock)'],
    requiredMigrations: ['Run supabase/migrations/20261231_admin_upgrade_storage_coupons.sql to enable automatic negative-safe order stock sync trigger.'],
    plannedColumns: ['SKU', 'Product', 'Stock Qty', 'Availability', 'Updated'],
  },
  {
    id: 'orders',
    label: 'Orders',
    path: '/admin/orders',
    group: 'operations',
    tier: 'live',
    dbSummary: 'Reads public.orders & public.order_items. Supports updating order_status and tracking_number (₹99/unit triggers active).',
    existingTables: ['public.orders', 'public.order_items'],
    requiredMigrations: ['Optional: order_status_events table for full status change timeline.'],
    plannedColumns: ['Order Ref', 'Customer', 'Items', 'Delivery', 'Payment', 'Status', 'Total'],
  },
  {
    id: 'customers',
    label: 'Customers',
    path: '/admin/customers',
    group: 'operations',
    tier: 'partial',
    dbSummary: 'Reads public.profiles and aggregates real order counts/paid spend from public.orders. Roles are read-only.',
    existingTables: ['public.profiles', 'public.orders'],
    requiredMigrations: ['public.customer_addresses table (addresses currently live in browser localStorage).'],
    plannedColumns: ['Name', 'Email', 'Phone', 'Role', 'Orders', 'Paid Spend', 'Joined'],
  },
  {
    id: 'coupons',
    label: 'Coupons',
    path: '/admin/coupons',
    group: 'growth',
    tier: 'live',
    dbSummary: 'Full discount & referral code management connected to public.coupons and public.coupon_redemptions with server-validated checkout RPCs.',
    existingTables: ['public.coupons', 'public.coupon_redemptions', 'validate_discount_code() RPC'],
    requiredMigrations: [
      'Run supabase/migrations/20261231_admin_upgrade_storage_coupons.sql in Supabase SQL Editor to create tables, RLS policies, and atomic redemption RPCs.',
    ],
    plannedColumns: ['Code', 'Type', 'Value', 'Min Order', 'Usage', 'Expires', 'Status'],
    notes: 'No example or demo coupons are active in checkout. Only server-verified codes from public.coupons apply.',
  },
  {
    id: 'refer-earn',
    label: 'Refer & Earn',
    path: '/admin/refer-earn',
    group: 'growth',
    tier: 'awaiting-schema',
    dbSummary: 'Prepared UI only. No referral code, attribution, or campaign tables exist in Supabase yet.',
    existingTables: [],
    requiredMigrations: [
      'Create public.referral_codes (user_id, code, is_active, created_at).',
      'Create public.referrals (id, referrer_user_id, referred_user_id, order_id, status, reward_amount, created_at).',
      'Create trigger/RPC awarding referral credit strictly after verified paid order completion.',
    ],
    plannedColumns: ['Referrer', 'Code', 'Referred User', 'Order Ref', 'Reward', 'Status'],
  },
  {
    id: 'reward-wallet',
    label: 'Reward Wallet',
    path: '/admin/reward-wallet',
    group: 'growth',
    tier: 'awaiting-schema',
    dbSummary: 'Prepared UI only. Requires an append-only ledger table so balances cannot be tampered with client-side.',
    existingTables: [],
    requiredMigrations: [
      'Create public.reward_ledger (id, user_id, entry_type, amount, reference_type, reference_id, note, created_at).',
      'Create public.reward_balances view summing credit minus debit rows per user.',
      'Enforce admin-only/RPC-only writes with strict RLS.',
    ],
    plannedColumns: ['Customer', 'Entry Type', 'Amount', 'Reference', 'Note', 'Date'],
  },
  {
    id: 'shipping',
    label: 'Shipping',
    path: '/admin/shipping',
    group: 'storefront',
    tier: 'partial',
    dbSummary: 'Backend currently enforces fixed ₹99 per product quantity via calculate_order_totals() RPC and orders triggers.',
    existingTables: ['calculate_order_totals(jsonb) RPC', 'orders delivery triggers'],
    requiredMigrations: [
      'Create public.store_settings (delivery_per_item_inr, free_shipping_threshold, dispatch_note, updated_at).',
      'Optional: public.shipping_zones for region-based delivery fees or courier integrations.',
    ],
    plannedColumns: ['Rule Name', 'Rate', 'Scope', 'Applies To', 'Enforcement'],
    notes: 'Active rule verified in code & SQL: ₹99 × total product quantity (1 = ₹99, 2 = ₹198, 3 = ₹297).',
  },
  {
    id: 'homepage',
    label: 'Homepage Management',
    path: '/admin/homepage',
    group: 'storefront',
    tier: 'partial',
    dbSummary: 'Featured / Best Seller / New Arrival product flags exist in public.products; CMS banners & text blocks need a new table.',
    existingTables: ['public.products (is_featured, is_best_seller, is_new_arrival)'],
    requiredMigrations: [
      'Create public.homepage_sections (id, key, title, subtitle, image_url, cta_label, cta_href, is_visible, display_order).',
      'Create product-images / media Supabase Storage bucket with admin-only upload RLS.',
    ],
    plannedColumns: ['Section Key', 'Title', 'Order', 'Visibility', 'Last Updated'],
  },
  {
    id: 'payments',
    label: 'Payments',
    path: '/admin/payments',
    group: 'storefront',
    tier: 'awaiting-schema',
    dbSummary: 'Payment gateway is NOT integrated yet. Only payment_method and payment_status columns exist on public.orders.',
    existingTables: ['public.orders (payment_method, payment_status)'],
    requiredMigrations: [
      'Create public.payments (id, order_id, provider, provider_order_id, provider_payment_id, amount, currency, status, verified_at).',
      'Create public.payment_webhook_events (id, provider_event_id unique, event_type, payload, processed_at).',
      'Add server-side payment order creation & HMAC-verified webhook endpoint (never mark paid from client).',
    ],
    plannedColumns: ['Payment ID', 'Order Ref', 'Method', 'Amount', 'Status', 'Verified At'],
    notes: 'Supported checkout display options: UPI, Credit Card, Debit Card (COD permanently removed).',
  },
  {
    id: 'reports',
    label: 'Reports',
    path: '/admin/reports',
    group: 'system',
    tier: 'live',
    dbSummary: 'Computes real-time inventory valuation, category totals, and paid vs pending order totals directly from Supabase.',
    existingTables: ['public.products', 'public.orders', 'public.profiles'],
    requiredMigrations: ['Optional: materialized daily snapshots once live orders begin flowing.'],
    plannedColumns: ['Category', 'SKUs', 'Units', 'Stock Value'],
  },
  {
    id: 'notifications',
    label: 'Notifications',
    path: '/admin/notifications',
    group: 'system',
    tier: 'awaiting-schema',
    dbSummary: 'Prepared UI only. No notifications or newsletter_subscribers table exists in Supabase yet.',
    existingTables: [],
    requiredMigrations: [
      'Create public.admin_notifications (id, type, title, body, entity_type, entity_id, is_read, created_at).',
      'Create public.newsletter_subscribers (id, email unique, subscribed_at, status).',
    ],
    plannedColumns: ['Type', 'Title', 'Related Entity', 'Status', 'Created'],
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/admin/settings',
    group: 'system',
    tier: 'partial',
    dbSummary: 'Displays read-only verified storefront & Supabase environment status. Editable global config awaits store_settings migration.',
    existingTables: [],
    requiredMigrations: [
      'Create public.store_settings (key primary key, value jsonb, updated_by uuid, updated_at timestamptz) with admin-only write RLS.',
    ],
    plannedColumns: ['Setting Key', 'Current Value', 'Source', 'Edit Status'],
  },
  {
    id: 'audit-logs',
    label: 'Audit Logs',
    path: '/admin/audit-logs',
    group: 'system',
    tier: 'awaiting-schema',
    dbSummary: 'Prepared UI only. Requires an append-only audit log table populated by database triggers for sensitive admin changes.',
    existingTables: [],
    requiredMigrations: [
      'Create public.admin_audit_logs (id, actor_user_id, action, table_name, record_id, old_data jsonb, new_data jsonb, created_at).',
      'Add Postgres triggers on products, orders, and profiles (append-only; revoke update/delete from authenticated).',
    ],
    plannedColumns: ['Timestamp', 'Admin', 'Action', 'Table', 'Record ID'],
  },
];

export function isValidImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) {
    return !trimmed.startsWith('//') && !trimmed.startsWith('/\\');
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function slugifyText(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function normalizeCouponCode(raw: string): string {
  return raw
    .toUpperCase()
    .trim()
    .replace(/[^A-Z0-9_-]/g, '');
}

export function isMissingSchemaError(message: string | null | undefined, token?: string): boolean {
  if (!message) return false;
  const lower = message.toLowerCase();
  const generic =
    lower.includes('does not exist') ||
    lower.includes('could not find the table') ||
    lower.includes('schema cache') ||
    lower.includes('pgrst205') ||
    lower.includes('42p01') ||
    lower.includes('42703');
  if (!generic) return false;
  return token ? lower.includes(token.toLowerCase()) : true;
}

export interface AdminVerifyResult {
  authorized: boolean;
  identity: VerifiedAdminIdentity | null;
  error: string | null;
}

/**
 * Strictly verifies an authenticated Supabase user against `public.profiles`
 * and (when available) the server-side `public.is_admin()` RPC.
 * Fails closed on any missing row, role mismatch, or database error.
 */
export async function verifyAdminAccess(user: User): Promise<AdminVerifyResult> {
  if (!supabase || !isSupabaseConfigured) {
    return {
      authorized: false,
      identity: null,
      error: 'Supabase environment variables are not configured.',
    };
  }

  try {
    const { data: profileRow, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('id', user.id)
      .maybeSingle();

    if (profileError) {
      return {
        authorized: false,
        identity: null,
        error: 'Unable to verify administrator role against the database.',
      };
    }

    if (!profileRow || profileRow.role !== 'admin') {
      return {
        authorized: false,
        identity: null,
        error: 'Access denied. This portal is restricted to verified administrators.',
      };
    }

    let rpcVerified = false;
    try {
      const { data: isAdminRpc, error: rpcError } = await supabase.rpc('is_admin');
      if (rpcError) {
        if (!isMissingSchemaError(rpcError.message, 'is_admin')) {
          return {
            authorized: false,
            identity: null,
            error: 'Server-side administrator verification failed. Please retry.',
          };
        }
      } else {
        if (isAdminRpc !== true) {
          return {
            authorized: false,
            identity: null,
            error: 'Access denied by server-side role verification.',
          };
        }
        rpcVerified = true;
      }
    } catch {
      return {
        authorized: false,
        identity: null,
        error: 'Unable to complete server-side administrator verification.',
      };
    }

    return {
      authorized: true,
      identity: {
        userId: user.id,
        email: profileRow.email || user.email || '',
        fullName:
          typeof profileRow.full_name === 'string' && profileRow.full_name.trim()
            ? profileRow.full_name.trim()
            : 'Administrator',
        role: 'admin',
        verifiedAt: new Date().toISOString(),
        rpcVerified,
      },
      error: null,
    };
  } catch {
    return {
      authorized: false,
      identity: null,
      error: 'Unable to reach Supabase to verify administrator privileges.',
    };
  }
}

/**
 * Fetches strictly real, verified database information for Dashboard & Reports.
 * NEVER returns mock data or invented numbers.
 */
export async function fetchAdminDashboardSnapshot(): Promise<AdminDashboardSnapshot> {
  const fetchedAt = new Date().toISOString();

  if (!supabase || !isSupabaseConfigured) {
    const msg = 'Supabase is not configured in this environment.';
    return {
      fetchedAt,
      products: { data: null, error: msg },
      profiles: { data: null, error: msg },
      orders: { data: null, error: msg },
    };
  }

  const [productsRes, profilesRes, ordersRes] = await Promise.all([
    supabase
      .from('products')
      .select('id, name, sku, category, price, stock_quantity, in_stock, updated_at')
      .order('updated_at', { ascending: false }),
    supabase.from('profiles').select('id, role'),
    supabase
      .from('orders')
      .select(
        'id, order_ref, customer_name, customer_email, payment_method, payment_status, order_status, total_amount, created_at',
      )
      .order('created_at', { ascending: false }),
  ]);

  let productsResult: AdminDashboardSnapshot['products'];
  if (productsRes.error) {
    productsResult = { data: null, error: productsRes.error.message };
  } else {
    const rows = (productsRes.data || []) as AdminProductSummaryRow[];
    let inStockCount = 0;
    let outOfStockCount = 0;
    let lowStockCount = 0;
    let totalUnits = 0;
    let inventoryValue = 0;
    const catMap = new Map<string, { count: number; units: number; value: number }>();

    for (const row of rows) {
      const qty = Math.max(0, Number(row.stock_quantity) || 0);
      const price = Math.max(0, Number(row.price) || 0);
      const rowValue = qty * price;
      totalUnits += qty;
      inventoryValue += rowValue;
      if (qty > 0 || row.in_stock) {
        inStockCount += 1;
        if (qty > 0 && qty <= 2) lowStockCount += 1;
      } else {
        outOfStockCount += 1;
      }
      const prev = catMap.get(row.category) || { count: 0, units: 0, value: 0 };
      catMap.set(row.category, {
        count: prev.count + 1,
        units: prev.units + qty,
        value: prev.value + rowValue,
      });
    }

    const categoryCounts = Array.from(catMap.entries())
      .map(([category, stats]) => ({ category, ...stats }))
      .sort((a, b) => b.count - a.count);

    productsResult = {
      data: {
        totalCount: rows.length,
        inStockCount,
        outOfStockCount,
        lowStockCount,
        totalUnits,
        inventoryValue,
        categoryCounts,
        recentUpdates: rows.slice(0, 6),
      },
      error: null,
    };
  }

  let profilesResult: AdminDashboardSnapshot['profiles'];
  if (profilesRes.error) {
    profilesResult = { data: null, error: profilesRes.error.message };
  } else {
    const rows = (profilesRes.data || []) as { id: string; role: string }[];
    let customerCount = 0;
    let adminCount = 0;
    for (const row of rows) {
      if (row.role === 'admin') adminCount += 1;
      else customerCount += 1;
    }
    profilesResult = {
      data: {
        totalAccounts: rows.length,
        customerCount,
        adminCount,
      },
      error: null,
    };
  }

  let ordersResult: AdminDashboardSnapshot['orders'];
  if (ordersRes.error) {
    ordersResult = { data: null, error: ordersRes.error.message };
  } else {
    const rows = (ordersRes.data || []) as AdminOrderSummaryRow[];
    let paidRevenue = 0;
    let paidOrderCount = 0;
    let pendingOrderCount = 0;
    let cancelledOrderCount = 0;
    const statusMap = new Map<string, number>();
    const methodMap = new Map<string, number>();

    for (const row of rows) {
      statusMap.set(row.order_status, (statusMap.get(row.order_status) || 0) + 1);
      methodMap.set(row.payment_method, (methodMap.get(row.payment_method) || 0) + 1);
      if (row.payment_status === 'paid') {
        paidOrderCount += 1;
        paidRevenue += Math.max(0, Number(row.total_amount) || 0);
      }
      if (row.order_status === 'pending_payment') pendingOrderCount += 1;
      if (row.order_status === 'cancelled') cancelledOrderCount += 1;
    }

    ordersResult = {
      data: {
        totalOrders: rows.length,
        paidRevenue,
        paidOrderCount,
        pendingOrderCount,
        cancelledOrderCount,
        paymentMethodBreakdown: Array.from(methodMap.entries())
          .map(([method, count]) => ({ method, count }))
          .sort((a, b) => b.count - a.count),
        statusBreakdown: Array.from(statusMap.entries())
          .map(([status, count]) => ({ status, count }))
          .sort((a, b) => b.count - a.count),
        recentOrders: rows.slice(0, 6),
      },
      error: null,
    };
  }

  return {
    fetchedAt,
    products: productsResult,
    profiles: profilesResult,
    orders: ordersResult,
  };
}

// ============================================================================
// PRODUCTS CRUD (public.products — admin RLS only)
// ============================================================================

export async function fetchAllAdminProducts(): Promise<{
  data: AdminProductFullRow[];
  visibilitySupported: boolean;
  error: string | null;
}> {
  if (!supabase || !isSupabaseConfigured) {
    return { data: [], visibilitySupported: false, error: 'Supabase is not configured.' };
  }

  let visibilitySupported = true;
  let rowsData: Record<string, unknown>[] | null = null;
  let errorMessage: string | null = null;

  const primaryRes = await supabase
    .from('products')
    .select(
      'id, slug, sku, name, subtitle, category, price, original_price, currency, stock_quantity, in_stock, is_featured, is_best_seller, is_new_arrival, is_visible, release_order, images, description, care, created_at, updated_at',
    )
    .order('release_order', { ascending: true })
    .order('updated_at', { ascending: false });

  if (primaryRes.error && isMissingSchemaError(primaryRes.error.message, 'is_visible')) {
    visibilitySupported = false;
    const fallbackRes = await supabase
      .from('products')
      .select(
        'id, slug, sku, name, subtitle, category, price, original_price, currency, stock_quantity, in_stock, is_featured, is_best_seller, is_new_arrival, release_order, images, description, care, created_at, updated_at',
      )
      .order('release_order', { ascending: true })
      .order('updated_at', { ascending: false });
    if (fallbackRes.error) {
      errorMessage = fallbackRes.error.message;
    } else {
      rowsData = (fallbackRes.data || []) as Record<string, unknown>[];
    }
  } else if (primaryRes.error) {
    errorMessage = primaryRes.error.message;
  } else {
    rowsData = (primaryRes.data || []) as Record<string, unknown>[];
  }

  if (errorMessage) {
    return { data: [], visibilitySupported, error: errorMessage };
  }

  const normalized = (rowsData || []).map((row) => ({
    ...(row as unknown as AdminProductFullRow),
    is_visible: typeof row.is_visible === 'boolean' ? row.is_visible : true,
    images: Array.isArray(row.images)
      ? row.images.filter((url): url is string => typeof url === 'string')
      : [],
  }));
  return { data: normalized, visibilitySupported, error: null };
}

export async function createAdminProduct(
  payload: AdminProductPayload,
  includeVisibility = true,
): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const safeImages = payload.images.map((u) => u.trim()).filter(isValidImageUrl);
  const record: Record<string, unknown> = {
    id: payload.id.trim(),
    slug: payload.slug.trim(),
    sku: payload.sku.trim(),
    name: payload.name.trim(),
    subtitle: payload.subtitle.trim(),
    category: payload.category,
    price: Math.max(0, Math.round(payload.price)),
    original_price:
      payload.original_price !== null && payload.original_price > 0
        ? Math.round(payload.original_price)
        : null,
    currency: payload.currency,
    stock_quantity: Math.max(0, Math.floor(payload.stock_quantity)),
    is_featured: payload.is_featured,
    is_best_seller: payload.is_best_seller,
    is_new_arrival: payload.is_new_arrival,
    release_order: Math.max(0, Math.floor(payload.release_order)),
    images: safeImages,
    description: payload.description.trim(),
    care: payload.care.trim(),
  };
  if (includeVisibility && payload.is_visible !== undefined) {
    record.is_visible = Boolean(payload.is_visible);
  }
  const { error } = await supabase.from('products').insert(record);
  return { ok: !error, error: error ? error.message : null };
}

export async function updateAdminProductFull(
  id: string,
  payload: Partial<Omit<AdminProductPayload, 'id'>>,
  includeVisibility = true,
): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const updates: Record<string, unknown> = {};
  if (payload.slug !== undefined) updates.slug = payload.slug.trim();
  if (payload.sku !== undefined) updates.sku = payload.sku.trim();
  if (payload.name !== undefined) updates.name = payload.name.trim();
  if (payload.subtitle !== undefined) updates.subtitle = payload.subtitle.trim();
  if (payload.category !== undefined) updates.category = payload.category;
  if (payload.price !== undefined) updates.price = Math.max(0, Math.round(payload.price));
  if (payload.original_price !== undefined) {
    updates.original_price =
      payload.original_price !== null && payload.original_price > 0
        ? Math.round(payload.original_price)
        : null;
  }
  if (payload.currency !== undefined) updates.currency = payload.currency;
  if (payload.stock_quantity !== undefined) {
    updates.stock_quantity = Math.max(0, Math.floor(payload.stock_quantity));
  }
  if (payload.is_featured !== undefined) updates.is_featured = payload.is_featured;
  if (payload.is_best_seller !== undefined) updates.is_best_seller = payload.is_best_seller;
  if (payload.is_new_arrival !== undefined) updates.is_new_arrival = payload.is_new_arrival;
  if (includeVisibility && payload.is_visible !== undefined) {
    updates.is_visible = Boolean(payload.is_visible);
  }
  if (payload.release_order !== undefined) {
    updates.release_order = Math.max(0, Math.floor(payload.release_order));
  }
  if (payload.images !== undefined) {
    updates.images = payload.images.map((u) => u.trim()).filter(isValidImageUrl);
  }
  if (payload.description !== undefined) updates.description = payload.description.trim();
  if (payload.care !== undefined) updates.care = payload.care.trim();

  const { error } = await supabase.from('products').update(updates).eq('id', id);
  return { ok: !error, error: error ? error.message : null };
}

export async function deleteAdminProduct(
  id: string,
): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const { error } = await supabase.from('products').delete().eq('id', id);
  return { ok: !error, error: error ? error.message : null };
}

// ============================================================================
// PRODUCT IMAGE STORAGE (Supabase Storage bucket: product-images)
// ============================================================================

function randomSafeId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function uploadProductImage(
  file: File,
  productSlug?: string,
): Promise<{ ok: boolean; publicUrl: string | null; path: string | null; error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, publicUrl: null, path: null, error: 'Supabase is not configured.' };
  }

  const ext = ALLOWED_PRODUCT_IMAGE_TYPES[file.type];
  if (!ext) {
    return {
      ok: false,
      publicUrl: null,
      path: null,
      error: 'Only JPG, PNG, WebP, or AVIF images are allowed.',
    };
  }

  if (file.size <= 0 || file.size > MAX_PRODUCT_IMAGE_BYTES) {
    return {
      ok: false,
      publicUrl: null,
      path: null,
      error: 'Image size must be between 1 byte and 5 MB.',
    };
  }

  const safeFolder = slugifyText(productSlug || 'catalog').slice(0, 40) || 'catalog';
  const objectPath = `products/${safeFolder}/${randomSafeId()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from(PRODUCT_IMAGES_BUCKET)
    .upload(objectPath, file, {
      cacheControl: '31536000',
      upsert: false,
      contentType: file.type,
    });

  if (uploadError) {
    const msg = uploadError.message.toLowerCase();
    if (msg.includes('bucket') && (msg.includes('not found') || msg.includes('does not exist'))) {
      return {
        ok: false,
        publicUrl: null,
        path: null,
        error:
          'Storage bucket "product-images" is missing. Run supabase/migrations/20261231_admin_upgrade_storage_coupons.sql in Supabase SQL Editor first.',
      };
    }
    return { ok: false, publicUrl: null, path: null, error: uploadError.message };
  }

  const { data } = supabase.storage.from(PRODUCT_IMAGES_BUCKET).getPublicUrl(objectPath);
  if (!data?.publicUrl || !isValidImageUrl(data.publicUrl)) {
    return {
      ok: false,
      publicUrl: null,
      path: objectPath,
      error: 'Image uploaded but public URL could not be resolved.',
    };
  }

  return { ok: true, publicUrl: data.publicUrl, path: objectPath, error: null };
}

function extractStoragePathFromPublicUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const marker = `/storage/v1/object/public/${PRODUCT_IMAGES_BUCKET}/`;
    const idx = parsed.pathname.indexOf(marker);
    if (idx === -1) return null;
    const rawPath = decodeURIComponent(parsed.pathname.slice(idx + marker.length));
    if (!rawPath || rawPath.includes('..') || rawPath.startsWith('/')) return null;
    return rawPath;
  } catch {
    return null;
  }
}

export async function deleteProductImageByUrl(
  url: string,
): Promise<{ ok: boolean; skipped: boolean; error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, skipped: false, error: 'Supabase is not configured.' };
  }
  const storagePath = extractStoragePathFromPublicUrl(url);
  if (!storagePath) {
    // External URL or local /assets image — remove from product JSON only.
    return { ok: true, skipped: true, error: null };
  }
  const { error } = await supabase.storage.from(PRODUCT_IMAGES_BUCKET).remove([storagePath]);
  return { ok: !error, skipped: false, error: error ? error.message : null };
}

export async function batchUpdateStockQuantities(
  updates: { id: string; stock_quantity: number }[],
): Promise<{ ok: boolean; updatedCount: number; error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, updatedCount: 0, error: 'Supabase is not configured.' };
  }
  if (!Array.isArray(updates) || updates.length === 0) {
    return { ok: false, updatedCount: 0, error: 'No stock changes to save.' };
  }

  const normalized: { id: string; stock_quantity: number }[] = [];
  const seen = new Set<string>();
  for (const item of updates) {
    const cleanId = item.id.trim();
    const numQty = Number(item.stock_quantity);
    if (!cleanId) {
      return { ok: false, updatedCount: 0, error: 'Invalid product ID in stock update batch.' };
    }
    if (seen.has(cleanId)) {
      return { ok: false, updatedCount: 0, error: `Duplicate product ID in batch: ${cleanId}.` };
    }
    if (!Number.isInteger(numQty) || numQty < 0 || numQty > 1_000_000) {
      return {
        ok: false,
        updatedCount: 0,
        error: `Stock quantity for ${cleanId} must be a whole integer between 0 and 1,000,000.`,
      };
    }
    seen.add(cleanId);
    normalized.push({ id: cleanId, stock_quantity: numQty });
  }

  const { data, error } = await supabase.rpc('batch_update_stock_quantities', {
    p_updates: normalized,
  });

  if (error) {
    if (isMissingSchemaError(error.message, 'batch_update_stock_quantities')) {
      return {
        ok: false,
        updatedCount: 0,
        error:
          'Atomic stock RPC is not installed yet. Run supabase/migrations/20261231_predeploy_security_fixes.sql in Supabase SQL Editor.',
      };
    }
    return {
      ok: false,
      updatedCount: 0,
      error: `${error.message} (No stock counts were changed.)`,
    };
  }

  const parsed = data as { ok?: boolean; updated_count?: number } | null;
  return {
    ok: parsed?.ok !== false,
    updatedCount: typeof parsed?.updated_count === 'number' ? parsed.updated_count : normalized.length,
    error: null,
  };
}

// ============================================================================
// ORDERS & ORDER ITEMS (public.orders, public.order_items — admin RLS only)
// ============================================================================

export async function fetchAllAdminOrders(): Promise<{
  data: AdminOrderSummaryRow[];
  error: string | null;
}> {
  if (!supabase || !isSupabaseConfigured) {
    return { data: [], error: 'Supabase is not configured.' };
  }
  const { data, error } = await supabase
    .from('orders')
    .select(
      'id, order_ref, user_id, customer_name, customer_email, customer_phone, shipping_address_text, shipping_city, shipping_postal_code, shipping_country, payment_method, payment_status, order_status, tracking_number, currency, subtotal, discount_total, shipping_total, total_amount, created_at, updated_at',
    )
    .order('created_at', { ascending: false });

  if (error) return { data: [], error: error.message };
  return { data: (data as AdminOrderSummaryRow[]) || [], error: null };
}

export async function fetchOrderItemsByOrderId(orderId: string): Promise<{
  data: AdminOrderItemRow[];
  error: string | null;
}> {
  if (!supabase || !isSupabaseConfigured) {
    return { data: [], error: 'Supabase is not configured.' };
  }
  const { data, error } = await supabase
    .from('order_items')
    .select(
      'id, order_id, product_id, product_name, sku, variant, quantity, unit_price, line_total, image_url, created_at',
    )
    .eq('order_id', orderId)
    .order('created_at', { ascending: true });

  if (error) return { data: [], error: error.message };
  return { data: (data as AdminOrderItemRow[]) || [], error: null };
}

export async function updateAdminOrderFulfillment(
  orderId: string,
  updates: { order_status: string; tracking_number: string | null },
): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  if (!ORDER_STATUS_OPTIONS.includes(updates.order_status as (typeof ORDER_STATUS_OPTIONS)[number])) {
    return { ok: false, error: 'Invalid order status.' };
  }
  // Never allow client UI to forge payment_status — only fulfillment status & tracking number.
  const { error } = await supabase
    .from('orders')
    .update({
      order_status: updates.order_status,
      tracking_number: updates.tracking_number?.trim() || null,
    })
    .eq('id', orderId);
  return { ok: !error, error: error ? error.message : null };
}

// ============================================================================
// CUSTOMERS (read-only view of public.profiles + real order aggregation)
// ============================================================================

export async function fetchAllAdminCustomers(): Promise<{
  data: AdminCustomerRow[];
  error: string | null;
}> {
  if (!supabase || !isSupabaseConfigured) {
    return { data: [], error: 'Supabase is not configured.' };
  }

  const [profilesRes, ordersRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('id, email, full_name, phone, role, created_at, updated_at')
      .order('created_at', { ascending: false }),
    supabase.from('orders').select('user_id, payment_status, total_amount'),
  ]);

  if (profilesRes.error) {
    return { data: [], error: profilesRes.error.message };
  }

  const orderAgg = new Map<string, { count: number; paidSpend: number }>();
  if (!ordersRes.error && Array.isArray(ordersRes.data)) {
    for (const ord of ordersRes.data as {
      user_id: string | null;
      payment_status: string;
      total_amount: number;
    }[]) {
      if (!ord.user_id) continue;
      const prev = orderAgg.get(ord.user_id) || { count: 0, paidSpend: 0 };
      orderAgg.set(ord.user_id, {
        count: prev.count + 1,
        paidSpend:
          prev.paidSpend + (ord.payment_status === 'paid' ? Math.max(0, Number(ord.total_amount) || 0) : 0),
      });
    }
  }

  const rows: AdminCustomerRow[] = (
    (profilesRes.data || []) as {
      id: string;
      email: string | null;
      full_name: string | null;
      phone: string | null;
      role: string;
      created_at: string;
      updated_at: string;
    }[]
  ).map((p) => {
    const agg = orderAgg.get(p.id) || { count: 0, paidSpend: 0 };
    return {
      id: p.id,
      email: p.email,
      full_name: p.full_name || '',
      phone: p.phone || '',
      role: p.role === 'admin' ? 'admin' : 'customer',
      created_at: p.created_at,
      updated_at: p.updated_at,
      order_count: agg.count,
      paid_spend: agg.paidSpend,
    };
  });

  return { data: rows, error: null };
}

// ============================================================================
// COUPONS & REFERRAL CODES (public.coupons, public.coupon_redemptions — admin RLS)
// ============================================================================

export function getCouponComputedStatus(
  coupon: Pick<AdminCouponRow, 'is_active' | 'starts_at' | 'expires_at' | 'total_usage_limit' | 'used_count'>,
  nowMs = Date.now(),
): AdminCouponComputedStatus {
  if (!coupon.is_active) return 'disabled';
  if (coupon.starts_at) {
    const startMs = Date.parse(coupon.starts_at);
    if (Number.isFinite(startMs) && nowMs < startMs) return 'scheduled';
  }
  if (coupon.expires_at) {
    const endMs = Date.parse(coupon.expires_at);
    if (Number.isFinite(endMs) && nowMs > endMs) return 'expired';
  }
  if (
    coupon.total_usage_limit !== null &&
    coupon.total_usage_limit > 0 &&
    coupon.used_count >= coupon.total_usage_limit
  ) {
    return 'exhausted';
  }
  return 'active';
}

export async function fetchAllAdminCoupons(): Promise<{
  data: AdminCouponRow[];
  schemaMissing: boolean;
  error: string | null;
}> {
  if (!supabase || !isSupabaseConfigured) {
    return { data: [], schemaMissing: false, error: 'Supabase is not configured.' };
  }

  const { data, error } = await supabase
    .from('coupons')
    .select(
      'id, code, description, discount_type, discount_value, min_order_amount, max_discount_amount, total_usage_limit, per_customer_usage_limit, used_count, starts_at, expires_at, is_active, created_by, created_at, updated_at',
    )
    .order('created_at', { ascending: false });

  if (error) {
    return {
      data: [],
      schemaMissing: isMissingSchemaError(error.message, 'coupons'),
      error: error.message,
    };
  }

  return { data: (data as AdminCouponRow[]) || [], schemaMissing: false, error: null };
}

export async function fetchCouponRedemptions(couponId?: string): Promise<{
  data: AdminCouponRedemptionRow[];
  error: string | null;
}> {
  if (!supabase || !isSupabaseConfigured) {
    return { data: [], error: 'Supabase is not configured.' };
  }

  let query = supabase
    .from('coupon_redemptions')
    .select('id, coupon_id, code, user_id, customer_email, order_id, subtotal_amount, discount_amount, redeemed_at')
    .order('redeemed_at', { ascending: false })
    .limit(100);

  if (couponId) {
    query = query.eq('coupon_id', couponId);
  }

  const { data, error } = await query;
  if (error) return { data: [], error: error.message };
  return { data: (data as AdminCouponRedemptionRow[]) || [], error: null };
}

export async function createAdminCoupon(
  payload: AdminCouponPayload,
  actorUserId?: string,
): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const code = normalizeCouponCode(payload.code);
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
    return { ok: false, error: 'Code must be 3–32 characters (letters, numbers, -, _).' };
  }

  const { error } = await supabase.from('coupons').insert({
    code,
    description: payload.description.trim(),
    discount_type: payload.discount_type,
    discount_value: Math.round(payload.discount_value),
    min_order_amount: Math.max(0, Math.round(payload.min_order_amount)),
    max_discount_amount:
      payload.max_discount_amount !== null ? Math.max(0, Math.round(payload.max_discount_amount)) : null,
    total_usage_limit:
      payload.total_usage_limit !== null ? Math.max(1, Math.floor(payload.total_usage_limit)) : null,
    per_customer_usage_limit:
      payload.per_customer_usage_limit !== null
        ? Math.max(1, Math.floor(payload.per_customer_usage_limit))
        : null,
    starts_at: payload.starts_at || null,
    expires_at: payload.expires_at || null,
    is_active: Boolean(payload.is_active),
    created_by: actorUserId || null,
  });

  if (error) {
    if (error.message.toLowerCase().includes('duplicate') || error.code === '23505') {
      return { ok: false, error: `Code "${code}" already exists.` };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true, error: null };
}

export async function updateAdminCoupon(
  id: string,
  payload: AdminCouponPayload,
): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const code = normalizeCouponCode(payload.code);
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
    return { ok: false, error: 'Code must be 3–32 characters (letters, numbers, -, _).' };
  }

  const { error } = await supabase
    .from('coupons')
    .update({
      code,
      description: payload.description.trim(),
      discount_type: payload.discount_type,
      discount_value: Math.round(payload.discount_value),
      min_order_amount: Math.max(0, Math.round(payload.min_order_amount)),
      max_discount_amount:
        payload.max_discount_amount !== null ? Math.max(0, Math.round(payload.max_discount_amount)) : null,
      total_usage_limit:
        payload.total_usage_limit !== null ? Math.max(1, Math.floor(payload.total_usage_limit)) : null,
      per_customer_usage_limit:
        payload.per_customer_usage_limit !== null
          ? Math.max(1, Math.floor(payload.per_customer_usage_limit))
          : null,
      starts_at: payload.starts_at || null,
      expires_at: payload.expires_at || null,
      is_active: Boolean(payload.is_active),
    })
    .eq('id', id);

  if (error) {
    if (error.message.toLowerCase().includes('duplicate') || error.code === '23505') {
      return { ok: false, error: `Code "${code}" already exists.` };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true, error: null };
}

export async function toggleAdminCouponActive(
  id: string,
  isActive: boolean,
): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const { error } = await supabase
    .from('coupons')
    .update({ is_active: Boolean(isActive) })
    .eq('id', id);
  return { ok: !error, error: error ? error.message : null };
}

export async function deleteAdminCoupon(
  id: string,
): Promise<{ ok: boolean; error: string | null }> {
  if (!supabase || !isSupabaseConfigured) {
    return { ok: false, error: 'Supabase is not configured.' };
  }
  const { error } = await supabase.from('coupons').delete().eq('id', id);
  if (error) {
    if (error.code === '23503') {
      return {
        ok: false,
        error:
          'This code already has customer redemptions and cannot be permanently deleted. Deactivate it instead to preserve order audit history.',
      };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true, error: null };
}

