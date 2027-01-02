import {
  AlertCircle,
  CheckCircle2,
  Eye,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { formatPrice } from '../../data/inventory';
import {
  ORDER_STATUS_OPTIONS,
  fetchAllAdminOrders,
  fetchOrderItemsByOrderId,
  updateAdminOrderFulfillment,
} from '../../lib/adminService';
import type { AdminOrderItemRow, AdminOrderSummaryRow } from '../../types/admin';

function formatStatusLabel(status: string): string {
  const map: Record<string, string> = {
    pending_payment: 'Pending Payment',
    confirmed: 'Confirmed',
    preparing: 'Preparing',
    in_transit: 'In Transit',
    delivered: 'Delivered',
    cancelled: 'Cancelled',
  };
  return map[status] || status;
}

function formatDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export function AdminOrdersPage() {
  const [rows, setRows] = useState<AdminOrderSummaryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');

  const [selectedOrder, setSelectedOrder] = useState<AdminOrderSummaryRow | null>(null);
  const [orderItems, setOrderItems] = useState<AdminOrderItemRow[]>([]);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [itemsError, setItemsError] = useState<string | null>(null);

  const [draftStatus, setDraftStatus] = useState('pending_payment');
  const [draftTracking, setDraftTracking] = useState('');
  const [saving, setSaving] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const { data, error } = await fetchAllAdminOrders();
    setLoading(false);
    if (error) {
      setLoadError(error);
      setRows([]);
      return;
    }
    setRows(data);
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const openOrderDetail = async (order: AdminOrderSummaryRow) => {
    setSelectedOrder(order);
    setDraftStatus(order.order_status);
    setDraftTracking(order.tracking_number || '');
    setItemsLoading(true);
    setItemsError(null);
    setOrderItems([]);
    const { data, error } = await fetchOrderItemsByOrderId(order.id);
    setItemsLoading(false);
    if (error) {
      setItemsError(error);
      return;
    }
    setOrderItems(data);
  };

  useEffect(() => {
    if (!selectedOrder) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) setSelectedOrder(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectedOrder, saving]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (statusFilter !== 'all' && row.order_status !== statusFilter) return false;
      if (paymentFilter !== 'all' && row.payment_status !== paymentFilter) return false;
      if (!q) return true;
      return (
        row.order_ref.toLowerCase().includes(q) ||
        row.customer_name.toLowerCase().includes(q) ||
        row.customer_email.toLowerCase().includes(q)
      );
    });
  }, [rows, query, statusFilter, paymentFilter]);

  const handleSaveFulfillment = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedOrder) return;
    setSaving(true);
    setBanner(null);
    const res = await updateAdminOrderFulfillment(selectedOrder.id, {
      order_status: draftStatus,
      tracking_number: draftTracking.trim() || null,
    });
    setSaving(false);
    if (!res.ok) {
      setBanner({ ok: false, text: res.error || 'Failed to update order fulfillment.' });
      return;
    }
    setBanner({
      ok: true,
      text: `Updated order #${selectedOrder.order_ref} status to ${formatStatusLabel(draftStatus)}.`,
    });
    setSelectedOrder((prev) =>
      prev
        ? { ...prev, order_status: draftStatus, tracking_number: draftTracking.trim() || null }
        : null,
    );
    await loadOrders();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border border-[#B8C4DA]/16 bg-[#0D0F15] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono-archive text-[10px] tracking-[0.2em] text-[#9BA4B8] uppercase">
            Live Module · public.orders &amp; public.order_items
          </p>
          <h1 className="font-display mt-1 text-2xl font-normal tracking-[0.06em] text-[#F5F7FA]">
            Orders Management
          </h1>
          <p className="mt-1 text-xs text-[#8B94A6]">
            Inspect real orders, line items, and update fulfillment status or tracking. Payment status is strictly read-only until server-side gateway verification is connected.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadOrders()}
          disabled={loading}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 self-start border border-[#343844] px-3.5 text-[11px] tracking-[0.14em] text-[#DCE2EE] uppercase hover:border-[#C8CDD6] disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {banner && (
        <div
          role="status"
          className={`flex items-center justify-between gap-3 border px-4 py-3 text-xs ${
            banner.ok
              ? 'border-[#B8C4DA]/40 bg-[#141A26] text-[#E6EEFF]'
              : 'border-[#752F42] bg-[#461C28]/35 text-[#F5DCE2]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {banner.ok ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
            {banner.text}
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss notification"
            className="cursor-pointer opacity-75 hover:opacity-100"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 border border-[#B8C4DA]/14 bg-[#0D0F15] p-4 sm:grid-cols-12">
        <label className="relative sm:col-span-6">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#7E8799]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search order ref, customer name, or email…"
            className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] pr-3 pl-9 text-xs text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
          />
        </label>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter by order status"
          className="min-h-[42px] border border-[#343844] bg-[#08090D] px-3 text-xs text-[#ECEEF4] focus:border-[#C8CDD6] focus:outline-none sm:col-span-3"
        >
          <option value="all">All Order Statuses</option>
          {ORDER_STATUS_OPTIONS.map((status) => (
            <option key={status} value={status}>
              {formatStatusLabel(status)}
            </option>
          ))}
        </select>
        <select
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          aria-label="Filter by payment status"
          className="min-h-[42px] border border-[#343844] bg-[#08090D] px-3 text-xs text-[#ECEEF4] focus:border-[#C8CDD6] focus:outline-none sm:col-span-3"
        >
          <option value="all">All Payment States</option>
          <option value="pending">Pending</option>
          <option value="paid">Paid</option>
          <option value="failed">Failed</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      {/* Orders Table */}
      <section className="border border-[#B8C4DA]/16 bg-[#0D0F15]">
        {loading ? (
          <p className="px-6 py-16 text-center font-mono-archive text-xs tracking-[0.2em] text-[#9BA4B8] uppercase">
            Loading orders from Supabase…
          </p>
        ) : loadError ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <AlertCircle size={20} className="text-[#D692A4]" />
            <p className="text-sm text-[#F5DCE2]">Unable to load orders</p>
            <p className="max-w-md text-xs text-[#9BA4B8]">{loadError}</p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-sm text-[#DCE2EE]">
              {rows.length === 0 ? 'No orders exist in public.orders yet.' : 'No orders match the current filters.'}
            </p>
            <p className="mt-1.5 text-xs text-[#8B94A6]">
              No mock or sample orders are displayed. Real orders will appear here after online payments go live.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#2C313E] font-mono-archive text-[10px] tracking-[0.14em] text-[#8B94A6] uppercase">
                  <th className="px-5 py-3.5 font-normal">Order Ref</th>
                  <th className="px-3 py-3.5 font-normal">Date</th>
                  <th className="px-3 py-3.5 font-normal">Customer</th>
                  <th className="px-3 py-3.5 font-normal">Method</th>
                  <th className="px-3 py-3.5 font-normal">Payment</th>
                  <th className="px-3 py-3.5 font-normal">Order Status</th>
                  <th className="px-3 py-3.5 text-right font-normal">Total</th>
                  <th className="px-5 py-3.5 text-right font-normal">Inspect</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252A36]">
                {filteredRows.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#12151E]">
                    <td className="px-5 py-3.5 font-mono-archive text-[#F5F7FA]">
                      #{ord.order_ref}
                    </td>
                    <td className="px-3 py-3.5 text-[#9BA4B8]">{formatDate(ord.created_at)}</td>
                    <td className="px-3 py-3.5">
                      <p className="text-[#F5F7FA]">{ord.customer_name}</p>
                      <p className="text-[11px] text-[#7E8799]">{ord.customer_email}</p>
                    </td>
                    <td className="px-3 py-3.5 font-mono-archive text-[10.5px] text-[#9BA4B8] uppercase">
                      {ord.payment_method}
                    </td>
                    <td className="px-3 py-3.5 font-mono-archive text-[10.5px] text-[#DCE2EE] uppercase">
                      {ord.payment_status}
                    </td>
                    <td className="px-3 py-3.5 text-[#C8CDD6]">
                      {formatStatusLabel(ord.order_status)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono-archive text-[#F5F7FA] tabular-nums">
                      {formatPrice(ord.total_amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => void openOrderDetail(ord)}
                        className="inline-flex min-h-[32px] cursor-pointer items-center gap-1.5 border border-[#343844] px-3 text-[10px] tracking-[0.14em] text-[#DCE2EE] uppercase hover:border-[#E8EBF0]"
                      >
                        <Eye size={12} />
                        <span>View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Order Detail Drawer */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close order details"
            onClick={() => !saving && setSelectedOrder(null)}
            className="fixed inset-0 bg-black/75"
          />
          <aside className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#B8C4DA]/20 bg-[#0B0D12] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#B8C4DA]/14 px-6 py-5">
              <div>
                <p className="font-mono-archive text-[10px] tracking-[0.2em] text-[#9BA4B8] uppercase">
                  Order #{selectedOrder.order_ref}
                </p>
                <h2 className="font-display mt-0.5 text-2xl font-normal tracking-[0.05em] text-[#F5F7FA]">
                  {selectedOrder.customer_name}
                </h2>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setSelectedOrder(null)}
                aria-label="Close drawer"
                className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#343844] text-[#C8CDD6] hover:border-[#FFFFFF]"
              >
                <X size={16} />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
              {/* Customer & Shipping */}
              <div className="grid grid-cols-1 gap-4 border border-[#2C313E] bg-[#0D0F15] p-4 text-xs sm:grid-cols-2">
                <div>
                  <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
                    Customer Contact
                  </p>
                  <p className="mt-1.5 text-[#F5F7FA]">{selectedOrder.customer_name}</p>
                  <p className="text-[#9BA4B8]">{selectedOrder.customer_email}</p>
                  {selectedOrder.customer_phone && (
                    <p className="text-[#9BA4B8]">{selectedOrder.customer_phone}</p>
                  )}
                </div>
                <div>
                  <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
                    Delivery Address
                  </p>
                  <p className="mt-1.5 text-[#DCE2EE]">{selectedOrder.shipping_address_text || (typeof selectedOrder.shipping_address === 'string' ? selectedOrder.shipping_address : '—')}</p>
                  <p className="text-[#9BA4B8]">
                    {[selectedOrder.shipping_city, selectedOrder.shipping_postal_code]
                      .filter(Boolean)
                      .join(', ')}
                  </p>
                  <p className="text-[#9BA4B8]">{selectedOrder.shipping_country || ''}</p>
                </div>
              </div>

              {/* Order Items */}
              <div>
                <p className="mb-2.5 font-mono-archive text-[10px] tracking-[0.18em] text-[#8B94A6] uppercase">
                  Order Items (public.order_items)
                </p>
                {itemsLoading ? (
                  <p className="border border-[#2C313E] bg-[#0D0F15] p-5 text-center text-xs text-[#9BA4B8]">
                    Loading line items…
                  </p>
                ) : itemsError ? (
                  <p className="border border-[#752F42] bg-[#461C28]/35 p-4 text-xs text-[#F5DCE2]">
                    {itemsError}
                  </p>
                ) : orderItems.length === 0 ? (
                  <p className="border border-[#2C313E] bg-[#0D0F15] p-5 text-center text-xs text-[#8B94A6]">
                    No line items linked to this order.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#252A36] border border-[#2C313E] bg-[#0D0F15]">
                    {orderItems.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-3 p-4 text-xs">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-[#F5F7FA]">{item.product_name}</p>
                          <p className="mt-0.5 font-mono-archive text-[10.5px] text-[#8B94A6]">
                            {item.sku} · Qty {item.quantity} × {formatPrice(item.unit_price)}
                          </p>
                        </div>
                        <span className="shrink-0 font-mono-archive text-[#F5F7FA] tabular-nums">
                          {formatPrice(item.line_total)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Monetary Totals */}
              <dl className="space-y-2 border border-[#2C313E] bg-[#0D0F15] p-4 text-xs">
                <div className="flex justify-between text-[#9BA4B8]">
                  <dt>Subtotal</dt>
                  <dd className="font-mono-archive tabular-nums">
                    {formatPrice(selectedOrder.subtotal ?? 0)}
                  </dd>
                </div>
                <div className="flex justify-between text-[#9BA4B8]">
                  <dt>Delivery Charge (per order)</dt>
                  <dd className="font-mono-archive tabular-nums">
                    {formatPrice(selectedOrder.shipping_total ?? 0)}
                  </dd>
                </div>
                {(selectedOrder.discount_total ?? 0) > 0 && (
                  <div className="flex justify-between text-[#C6D8FA]">
                    <dt>Discount</dt>
                    <dd className="font-mono-archive tabular-nums">
                      -{formatPrice(selectedOrder.discount_total ?? 0)}
                    </dd>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#2C313E] pt-2 text-sm font-medium text-[#F5F7FA]">
                  <dt>Total Amount</dt>
                  <dd className="font-mono-archive tabular-nums">
                    {formatPrice(selectedOrder.total_amount)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-[#252A36] pt-2 text-[11px] text-[#8B94A6]">
                  <dt>Payment State (Read-Only)</dt>
                  <dd className="font-mono-archive uppercase text-[#DCE2EE]">
                    {selectedOrder.payment_method} · {selectedOrder.payment_status}
                  </dd>
                </div>
              </dl>

              {/* Fulfillment Update Form */}
              <form
                onSubmit={handleSaveFulfillment}
                className="space-y-4 border border-[#B8C4DA]/20 bg-[#10131C] p-4"
              >
                <p className="font-mono-archive text-[10px] tracking-[0.18em] text-[#C8CDD6] uppercase">
                  Update Fulfillment
                </p>
                <label className="block">
                  <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                    Order Status
                  </span>
                  <select
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value)}
                    className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 text-xs text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                  >
                    {ORDER_STATUS_OPTIONS.map((status) => (
                      <option key={status} value={status}>
                        {formatStatusLabel(status)}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                    Tracking Number
                  </span>
                  <input
                    type="text"
                    value={draftTracking}
                    onChange={(e) => setDraftTracking(e.target.value)}
                    placeholder="Optional courier tracking ID"
                    className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-xs text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
                  />
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] w-full cursor-pointer border border-[#E8EBF0] bg-[#E8EBF0] text-xs font-semibold tracking-[0.16em] text-[#090A0D] uppercase hover:bg-[#1E2534] hover:text-[#FFFFFF] disabled:opacity-50"
                >
                  {saving ? 'Updating…' : 'Save Fulfillment Update'}
                </button>
              </form>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
