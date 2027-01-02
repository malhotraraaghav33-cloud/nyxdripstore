import { isSupabaseConfigured, supabase } from './supabase';

export const DELIVERY_CHARGE_PER_ORDER = 99;
export const DELIVERY_CHARGE_PER_PRODUCT = DELIVERY_CHARGE_PER_ORDER;

export interface OrderTotals {
  itemCount: number;
  deliveryPerItem: number;
  subtotal: number;
  deliveryCharge: number;
  discountAmount: number;
  finalPayableAmount: number;
  verifiedByBackend: boolean;
}

export function calculateDeliveryCharge(itemCount: number): number {
  const safeCount = Math.max(0, Math.floor(Number.isFinite(itemCount) ? itemCount : 0));
  return safeCount > 0 ? DELIVERY_CHARGE_PER_ORDER : 0;
}

export function calculateOrderTotals({
  subtotal,
  itemCount,
  discountAmount = 0,
}: {
  subtotal: number;
  itemCount: number;
  discountAmount?: number;
}): OrderTotals {
  const safeSubtotal = Math.max(0, Math.round(Number.isFinite(subtotal) ? subtotal : 0));
  const safeItemCount = Math.max(0, Math.floor(Number.isFinite(itemCount) ? itemCount : 0));
  const safeDiscount = Math.max(
    0,
    Math.min(safeSubtotal, Math.round(Number.isFinite(discountAmount) ? discountAmount : 0)),
  );
  const deliveryCharge = safeItemCount > 0 ? calculateDeliveryCharge(safeItemCount) : 0;
  const finalPayableAmount =
    safeSubtotal > 0 ? Math.max(0, safeSubtotal - safeDiscount) + deliveryCharge : 0;

  return {
    itemCount: safeItemCount,
    deliveryPerItem: DELIVERY_CHARGE_PER_ORDER,
    subtotal: safeSubtotal,
    deliveryCharge,
    discountAmount: safeDiscount,
    finalPayableAmount,
    verifiedByBackend: false,
  };
}

export interface BackendTotalsRow {
  item_count: number;
  delivery_per_item: number;
  subtotal: number;
  discount_amount?: number;
  discount_code?: string | null;
  discount_valid?: boolean | null;
  discount_reason?: string | null;
  delivery_charge: number;
  total_amount: number;
}

export interface DiscountValidationResult {
  ok: boolean;
  code?: string;
  discountType?: 'percent' | 'fixed';
  discountValue?: number;
  discountAmount?: number;
  minOrderAmount?: number;
  maxDiscountAmount?: number | null;
  message: string;
}

/**
 * Validates a discount/referral code strictly on the server via the Supabase
 * RPC `validate_discount_code`. Never trusts client-computed subtotals or discounts.
 */
export async function validateDiscountCode(
  rawCode: string,
  items: { productId: string; quantity: number }[],
  customerEmail?: string,
): Promise<DiscountValidationResult> {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, message: 'Please enter a discount code.' };
  }
  if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
    return { ok: false, message: 'Invalid discount code.' };
  }
  if (items.length === 0) {
    return { ok: false, message: 'Add an item to your bag before applying a code.' };
  }
  if (!supabase || !isSupabaseConfigured) {
    return {
      ok: false,
      message: 'Discount code verification is currently unavailable. Please try again later.',
    };
  }

  try {
    const payload = items.map((item) => ({
      product_id: item.productId,
      quantity: Math.max(1, Math.floor(item.quantity)),
    }));

    const { data, error } = await supabase.rpc('validate_discount_code', {
      p_code: code,
      p_items: payload,
      p_customer_email: customerEmail?.trim() || null,
    });

    if (error || !data) {
      const msg = (error?.message || '').toLowerCase();
      if (msg.includes('does not exist') || msg.includes('schema cache') || msg.includes('could not find')) {
        return {
          ok: false,
          message: 'Discount code validation is not activated in the database yet.',
        };
      }
      return { ok: false, message: error?.message || 'Unable to verify discount code.' };
    }

    const row = data as Record<string, unknown>;
    if (row.valid !== true) {
      return {
        ok: false,
        message: typeof row.reason === 'string' && row.reason ? row.reason : 'Invalid discount code.',
      };
    }

    const discountType = row.discount_type === 'fixed' ? 'fixed' : 'percent';
    const discountValue = Number(row.discount_value) || 0;
    const discountAmount = Math.max(0, Math.round(Number(row.discount_amount) || 0));

    return {
      ok: true,
      code: typeof row.code === 'string' ? row.code : code,
      discountType,
      discountValue,
      discountAmount,
      minOrderAmount: Math.max(0, Math.round(Number(row.min_order_amount) || 0)),
      maxDiscountAmount:
        typeof row.max_discount_amount === 'number' ? Math.round(row.max_discount_amount) : null,
      message: `Code applied — you save ₹${discountAmount}.`,
    };
  } catch {
    return { ok: false, message: 'Unable to reach Supabase to verify this discount code.' };
  }
}

export interface VerifiedTotalsExtended extends OrderTotals {
  discountCode: string | null;
  discountValid: boolean | null;
  discountReason: string | null;
  verificationError?: string;
}

/**
 * Verifies authoritative subtotal, flat ₹99-per-order delivery charge, server-validated
 * discount code (if any), and final payable amount via Supabase PostgreSQL RPC.
 * Never trusts client-supplied prices, delivery fees, or discount amounts when the
 * server responds.
 */
export async function fetchVerifiedOrderTotals(
  items: { productId: string; quantity: number }[],
  fallbackSubtotal: number,
  discountAmount = 0,
  discountCode?: string | null,
  customerEmail?: string,
): Promise<VerifiedTotalsExtended> {
  const fallbackItemCount = items.reduce(
    (sum, item) => sum + Math.max(0, Math.floor(item.quantity)),
    0,
  );
  const fallback: VerifiedTotalsExtended = {
    ...calculateOrderTotals({
      subtotal: fallbackSubtotal,
      itemCount: fallbackItemCount,
      discountAmount: discountCode ? 0 : discountAmount,
    }),
    discountCode: null,
    discountValid: null,
    discountReason: null,
    verificationError: !supabase || !isSupabaseConfigured ? 'Supabase client is not configured.' : 'Cart is empty.',
  };

  if (!supabase || !isSupabaseConfigured || items.length === 0) {
    return fallback;
  }

  const payload = items.map((item) => ({
    product_id: item.productId,
    quantity: Math.max(1, Math.floor(item.quantity)),
  }));

  // Prefer combined server RPC that re-validates discount code atomically.
  if (discountCode && discountCode.trim()) {
    try {
      const { data, error } = await supabase.rpc('calculate_order_totals_with_code', {
        p_items: payload,
        p_code: discountCode.trim().toUpperCase(),
        p_customer_email: customerEmail?.trim() || null,
      });

      if (!error && data) {
        const row = (Array.isArray(data) ? data[0] : data) as Partial<BackendTotalsRow>;
        const itemCount = Number(row.item_count);
        const serverSubtotal = Number(row.subtotal);
        const serverDelivery = Number(row.delivery_charge);
        if (
          Number.isFinite(itemCount) &&
          Number.isFinite(serverSubtotal) &&
          Number.isFinite(serverDelivery)
        ) {
          const verifiedDiscount =
            row.discount_valid === true ? Math.max(0, Math.min(serverSubtotal, Math.round(Number(row.discount_amount) || 0))) : 0;
          const expectedDelivery = calculateDeliveryCharge(itemCount);
          const verifiedDelivery = serverDelivery === expectedDelivery ? serverDelivery : expectedDelivery;
          const finalPayableAmount =
            serverSubtotal > 0 ? Math.max(0, serverSubtotal - verifiedDiscount) + verifiedDelivery : 0;

          return {
            itemCount,
            deliveryPerItem: DELIVERY_CHARGE_PER_PRODUCT,
            subtotal: serverSubtotal,
            deliveryCharge: verifiedDelivery,
            discountAmount: verifiedDiscount,
            finalPayableAmount,
            verifiedByBackend: true,
            discountCode: typeof row.discount_code === 'string' ? row.discount_code : null,
            discountValid: typeof row.discount_valid === 'boolean' ? row.discount_valid : null,
            discountReason: typeof row.discount_reason === 'string' ? row.discount_reason : null,
          };
        }
      }
    } catch {
      // Fall through to legacy totals RPC below.
    }
  }

  try {
    const { data, error } = await supabase.rpc('calculate_order_totals', {
      p_items: payload,
    });

    if (error || !data) {
      return { ...fallback, verificationError: error?.message || 'calculate_order_totals returned no data.' };
    }

    const row = (Array.isArray(data) ? data[0] : data) as Partial<BackendTotalsRow>;
    const itemCount = Number(row.item_count);
    const serverSubtotal = Number(row.subtotal);
    const serverDelivery = Number(row.delivery_charge);
    const serverTotal = Number(row.total_amount);
    if (
      !Number.isFinite(itemCount) ||
      !Number.isFinite(serverSubtotal) ||
      !Number.isFinite(serverDelivery) ||
      !Number.isFinite(serverTotal)
    ) {
      return { ...fallback, verificationError: `Invalid RPC totals payload: item_count=${String(row.item_count)}, subtotal=${String(row.subtotal)}, delivery_charge=${String(row.delivery_charge)}, total_amount=${String(row.total_amount)}` };
    }

    const safeDiscount = Math.max(0, Math.min(serverSubtotal, Math.round(discountCode ? 0 : discountAmount)));
    const expectedDelivery = calculateDeliveryCharge(itemCount);
    const verifiedDelivery = serverDelivery === expectedDelivery ? serverDelivery : expectedDelivery;
    const finalPayableAmount =
      serverSubtotal > 0 ? Math.max(0, serverSubtotal - safeDiscount) + verifiedDelivery : 0;

    return {
      itemCount,
      deliveryPerItem: DELIVERY_CHARGE_PER_PRODUCT,
      subtotal: serverSubtotal,
      deliveryCharge: verifiedDelivery,
      discountAmount: safeDiscount,
      finalPayableAmount,
      verifiedByBackend: true,
      discountCode: null,
      discountValid: discountCode ? false : null,
      discountReason: discountCode ? 'Discount code could not be verified on the server.' : null,
    };
  } catch (err) {
    return { ...fallback, verificationError: err instanceof Error ? err.message : String(err) };
  }
}
