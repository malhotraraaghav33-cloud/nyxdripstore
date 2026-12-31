import { AlertCircle, BarChart3, RefreshCw } from 'lucide-react';
import { formatPrice, getCategoryLabel } from '../../data/inventory';
import type { AdminDashboardSnapshot } from '../../types/admin';
import type { AccessoryCategoryId } from '../../types/store';

interface AdminReportsPageProps {
  snapshot: AdminDashboardSnapshot | null;
  loading: boolean;
  onRefresh: () => void;
}

export function AdminReportsPage({ snapshot, loading, onRefresh }: AdminReportsPageProps) {
  const products = snapshot?.products;
  const orders = snapshot?.orders;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border border-[#B8C4DA]/16 bg-[#0D0F15] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono-archive text-[10px] tracking-[0.2em] text-[#9BA4B8] uppercase">
            Live Calculated · Zero Estimated Trends
          </p>
          <h1 className="font-display mt-1 text-2xl font-normal tracking-[0.06em] text-[#F5F7FA]">
            Reports
          </h1>
          <p className="mt-1 text-xs text-[#8B94A6]">
            Direct aggregates computed from Supabase tables. Historical time-series charts will be added once live orders accumulate.
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 self-start border border-[#343844] px-3.5 text-[11px] tracking-[0.14em] text-[#DCE2EE] uppercase hover:border-[#C8CDD6] disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Valuation & Revenue Totals */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
          <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
            Inventory Retail Value
          </p>
          <p className="mt-3 font-mono-archive text-2xl text-[#F5F7FA] tabular-nums">
            {products?.data ? formatPrice(products.data.inventoryValue) : '—'}
          </p>
          <p className="mt-1.5 text-[11px] text-[#8B94A6]">Sum of price × stock_quantity</p>
        </article>
        <article className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
          <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
            Verified Paid Revenue
          </p>
          <p className="mt-3 font-mono-archive text-2xl text-[#F5F7FA] tabular-nums">
            {orders?.data ? formatPrice(orders.data.paidRevenue) : '—'}
          </p>
          <p className="mt-1.5 text-[11px] text-[#8B94A6]">
            {orders?.data ? `${orders.data.paidOrderCount} paid order(s)` : 'From public.orders'}
          </p>
        </article>
        <article className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
          <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
            Pending Payment Orders
          </p>
          <p className="mt-3 font-mono-archive text-2xl text-[#F5F7FA] tabular-nums">
            {orders?.data ? orders.data.pendingOrderCount : '—'}
          </p>
          <p className="mt-1.5 text-[11px] text-[#8B94A6]">order_status = pending_payment</p>
        </article>
        <article className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
          <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
            Cancelled Orders
          </p>
          <p className="mt-3 font-mono-archive text-2xl text-[#F5F7FA] tabular-nums">
            {orders?.data ? orders.data.cancelledOrderCount : '—'}
          </p>
          <p className="mt-1.5 text-[11px] text-[#8B94A6]">order_status = cancelled</p>
        </article>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Category Inventory Valuation */}
        <section className="border border-[#B8C4DA]/16 bg-[#0D0F15] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#B8C4DA]/12 px-5 py-4">
            <h2 className="font-display text-lg tracking-[0.06em] text-[#F5F7FA]">
              Inventory Value by Category
            </h2>
            <BarChart3 size={15} className="text-[#9BA4B8]" />
          </div>

          {products?.error ? (
            <div className="flex items-start gap-2 px-5 py-6 text-xs text-[#E8C2CC]">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{products.error}</span>
            </div>
          ) : !products?.data || products.data.categoryCounts.length === 0 ? (
            <p className="px-5 py-12 text-center text-xs text-[#8B94A6]">
              No inventory records available yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[460px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#2C313E] font-mono-archive text-[10px] tracking-[0.14em] text-[#8B94A6] uppercase">
                    <th className="px-5 py-3 font-normal">Category</th>
                    <th className="px-3 py-3 text-right font-normal">SKUs</th>
                    <th className="px-3 py-3 text-right font-normal">Units</th>
                    <th className="px-5 py-3 text-right font-normal">Stock Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252A36]">
                  {products.data.categoryCounts.map((cat) => (
                    <tr key={cat.category} className="hover:bg-[#12151E]">
                      <td className="px-5 py-3 text-[#DCE2EE]">
                        {getCategoryLabel(cat.category as AccessoryCategoryId)}
                      </td>
                      <td className="px-3 py-3 text-right font-mono-archive text-[#9BA4B8] tabular-nums">
                        {cat.count}
                      </td>
                      <td className="px-3 py-3 text-right font-mono-archive text-[#DCE2EE] tabular-nums">
                        {cat.units}
                      </td>
                      <td className="px-5 py-3 text-right font-mono-archive text-[#F5F7FA] tabular-nums">
                        {formatPrice(cat.value)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Payment Method & Order Status Breakdown */}
        <section className="border border-[#B8C4DA]/16 bg-[#0D0F15] lg:col-span-5">
          <div className="border-b border-[#B8C4DA]/12 px-5 py-4">
            <h2 className="font-display text-lg tracking-[0.06em] text-[#F5F7FA]">
              Orders Breakdown
            </h2>
          </div>

          {orders?.error ? (
            <div className="flex items-start gap-2 px-5 py-6 text-xs text-[#E8C2CC]">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span>{orders.error}</span>
            </div>
          ) : !orders?.data || orders.data.totalOrders === 0 ? (
            <p className="px-5 py-12 text-center text-xs text-[#8B94A6]">
              No orders recorded yet. Breakdowns populate automatically from real order data.
            </p>
          ) : (
            <div className="space-y-6 p-5 text-xs">
              <div>
                <p className="mb-2 font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
                  By Payment Method
                </p>
                <ul className="divide-y divide-[#252A36] border border-[#2C313E]">
                  {orders.data.paymentMethodBreakdown.map((m) => (
                    <li key={m.method} className="flex justify-between px-3.5 py-2.5">
                      <span className="font-mono-archive uppercase text-[#DCE2EE]">{m.method}</span>
                      <span className="font-mono-archive text-[#F5F7FA] tabular-nums">{m.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
                  By Order Status
                </p>
                <ul className="divide-y divide-[#252A36] border border-[#2C313E]">
                  {orders.data.statusBreakdown.map((s) => (
                    <li key={s.status} className="flex justify-between px-3.5 py-2.5">
                      <span className="text-[#DCE2EE]">{s.status}</span>
                      <span className="font-mono-archive text-[#F5F7FA] tabular-nums">{s.count}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
