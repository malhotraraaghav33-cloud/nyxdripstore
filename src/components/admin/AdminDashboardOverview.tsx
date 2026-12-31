import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Database,
  Layers,
  Package,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { formatPrice, getCategoryLabel } from '../../data/inventory';
import { ADMIN_MODULE_CATALOG } from '../../lib/adminService';
import type { AccessoryCategoryId } from '../../types/store';
import type { AdminDashboardSnapshot, AdminRouteId } from '../../types/admin';

interface AdminDashboardOverviewProps {
  snapshot: AdminDashboardSnapshot | null;
  loading: boolean;
  onNavigateModule: (route: AdminRouteId, path: string) => void;
  verifiedRpc: boolean;
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function AdminDashboardOverview({
  snapshot,
  loading,
  onNavigateModule,
  verifiedRpc,
}: AdminDashboardOverviewProps) {
  if (loading && !snapshot) {
    return (
      <div className="border border-[#B8C4DA]/16 bg-[#0D0F15] px-6 py-16 text-center">
        <p className="font-mono-archive text-xs tracking-[0.2em] text-[#9BA4B8] uppercase">
          Loading verified database records…
        </p>
      </div>
    );
  }

  const productsRes = snapshot?.products;
  const profilesRes = snapshot?.profiles;
  const ordersRes = snapshot?.orders;

  const productsData = productsRes?.data;
  const profilesData = profilesRes?.data;
  const ordersData = ordersRes?.data;

  const tierTone = (tier: string) => {
    if (tier === 'live') return 'border-[#C8CDD6]/45 bg-[#1B1F2B] text-[#F5F7FA]';
    if (tier === 'partial') return 'border-[#8B94A6]/40 bg-[#141720] text-[#C8CDD6]';
    return 'border-[#752F42]/55 bg-[#2A141B] text-[#E8C2CC]';
  };

  const tierLabel = (tier: string) => {
    if (tier === 'live') return 'Live';
    if (tier === 'partial') return 'Partial DB';
    return 'Schema Needed';
  };

  return (
    <div className="space-y-8">
      {/* Live DB Verification Strip */}
      <section className="flex flex-col gap-3 border border-[#B8C4DA]/16 bg-[#0D0F15] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Database size={16} strokeWidth={1.6} className="mt-0.5 shrink-0 text-[#C8CDD6]" />
          <div>
            <p className="text-xs font-medium text-[#F5F7FA]">
              Verified Supabase Readout
            </p>
            <p className="mt-0.5 text-[11.5px] text-[#9BA4B8]">
              Every statistic below comes strictly from Supabase PostgreSQL. No fake analytics or sample orders are displayed.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3 font-mono-archive text-[10px] tracking-[0.14em] text-[#9BA4B8] uppercase">
          <span className="inline-flex items-center gap-1.5 border border-[#343844] bg-[#08090D] px-2.5 py-1 text-[#DCE2EE]">
            <CheckCircle2 size={11} strokeWidth={1.7} className="text-[#E8EBF0]" />
            {verifiedRpc ? 'Profile + RPC Verified' : 'Profile Role Verified'}
          </span>
          {snapshot?.fetchedAt && <span>Synced {formatDateTime(snapshot.fetchedAt)}</span>}
        </div>
      </section>

      {/* Primary KPI Cards */}
      <section aria-label="Verified Database Statistics" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateModule('products', '/admin/products')}
          className="cursor-pointer border border-[#B8C4DA]/16 bg-[#0D0F15] p-5 text-left transition-colors hover:border-[#C8CDD6]/50"
        >
          <div className="flex items-center justify-between">
            <p className="font-mono-archive text-[10px] tracking-[0.18em] text-[#8B94A6] uppercase">
              Catalog Products
            </p>
            <Package size={15} strokeWidth={1.5} className="text-[#C8CDD6]" />
          </div>
          {productsRes?.error ? (
            <p className="mt-3 text-xs text-[#E8C2CC]">Query error: {productsRes.error}</p>
          ) : (
            <>
              <p className="mt-3 font-mono-archive text-3xl font-medium text-[#F5F7FA] tabular-nums">
                {productsData ? productsData.totalCount : '—'}
              </p>
              <p className="mt-2 text-xs text-[#9BA4B8]">
                {productsData
                  ? `${productsData.inStockCount} in stock · ${productsData.outOfStockCount} out of stock`
                  : 'Waiting for database'}
              </p>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('inventory', '/admin/inventory')}
          className="cursor-pointer border border-[#B8C4DA]/16 bg-[#0D0F15] p-5 text-left transition-colors hover:border-[#C8CDD6]/50"
        >
          <div className="flex items-center justify-between">
            <p className="font-mono-archive text-[10px] tracking-[0.18em] text-[#8B94A6] uppercase">
              Internal Stock Units
            </p>
            <Layers size={15} strokeWidth={1.5} className="text-[#C8CDD6]" />
          </div>
          {productsRes?.error ? (
            <p className="mt-3 text-xs text-[#E8C2CC]">Query error: {productsRes.error}</p>
          ) : (
            <>
              <p className="mt-3 font-mono-archive text-3xl font-medium text-[#F5F7FA] tabular-nums">
                {productsData ? productsData.totalUnits : '—'}
              </p>
              <p className="mt-2 text-xs text-[#9BA4B8]">
                {productsData
                  ? `${productsData.lowStockCount} low-stock SKU (1–2 units)`
                  : 'Admin-only inventory data'}
              </p>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('customers', '/admin/customers')}
          className="cursor-pointer border border-[#B8C4DA]/16 bg-[#0D0F15] p-5 text-left transition-colors hover:border-[#C8CDD6]/50"
        >
          <div className="flex items-center justify-between">
            <p className="font-mono-archive text-[10px] tracking-[0.18em] text-[#8B94A6] uppercase">
              Registered Profiles
            </p>
            <Users size={15} strokeWidth={1.5} className="text-[#C8CDD6]" />
          </div>
          {profilesRes?.error ? (
            <p className="mt-3 text-xs text-[#E8C2CC]">Query error: {profilesRes.error}</p>
          ) : (
            <>
              <p className="mt-3 font-mono-archive text-3xl font-medium text-[#F5F7FA] tabular-nums">
                {profilesData ? profilesData.totalAccounts : '—'}
              </p>
              <p className="mt-2 text-xs text-[#9BA4B8]">
                {profilesData
                  ? `${profilesData.customerCount} customers · ${profilesData.adminCount} admin`
                  : 'From public.profiles'}
              </p>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onNavigateModule('orders', '/admin/orders')}
          className="cursor-pointer border border-[#B8C4DA]/16 bg-[#0D0F15] p-5 text-left transition-colors hover:border-[#C8CDD6]/50"
        >
          <div className="flex items-center justify-between">
            <p className="font-mono-archive text-[10px] tracking-[0.18em] text-[#8B94A6] uppercase">
              Recorded Orders
            </p>
            <ShoppingBag size={15} strokeWidth={1.5} className="text-[#C8CDD6]" />
          </div>
          {ordersRes?.error ? (
            <p className="mt-3 text-xs text-[#E8C2CC]">Query error: {ordersRes.error}</p>
          ) : (
            <>
              <p className="mt-3 font-mono-archive text-3xl font-medium text-[#F5F7FA] tabular-nums">
                {ordersData ? ordersData.totalOrders : '—'}
              </p>
              <p className="mt-2 text-xs text-[#9BA4B8]">
                {ordersData
                  ? `Paid revenue: ${formatPrice(ordersData.paidRevenue)} (${ordersData.paidOrderCount} paid)`
                  : 'From public.orders'}
              </p>
            </>
          )}
        </button>
      </section>

      {/* Live Tables Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="border border-[#B8C4DA]/16 bg-[#0D0F15] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#B8C4DA]/12 px-5 py-4">
            <div>
              <h2 className="font-display text-lg tracking-[0.06em] text-[#F5F7FA]">
                Recently Updated Products
              </h2>
              <p className="text-[11px] text-[#8B94A6]">Source: public.products</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateModule('products', '/admin/products')}
              className="cursor-pointer font-mono-archive text-[10px] tracking-[0.16em] text-[#C8CDD6] uppercase hover:text-[#FFFFFF]"
            >
              Manage →
            </button>
          </div>

          {productsRes?.error ? (
            <div className="flex items-start gap-2.5 px-5 py-6 text-xs text-[#E8C2CC]">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{productsRes.error}</span>
            </div>
          ) : !productsData || productsData.recentUpdates.length === 0 ? (
            <p className="px-5 py-10 text-center text-xs text-[#8B94A6]">
              No products found in <span className="font-mono-archive">public.products</span>.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#2C313E] font-mono-archive text-[10px] tracking-[0.14em] text-[#8B94A6] uppercase">
                    <th className="px-5 py-3 font-normal">Product</th>
                    <th className="px-3 py-3 font-normal">SKU</th>
                    <th className="px-3 py-3 font-normal">Price</th>
                    <th className="px-3 py-3 font-normal">Stock</th>
                    <th className="px-5 py-3 text-right font-normal">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#252A36]">
                  {productsData.recentUpdates.map((row) => (
                    <tr key={row.id} className="hover:bg-[#12151E]">
                      <td className="px-5 py-3 font-medium text-[#F5F7FA]">{row.name}</td>
                      <td className="px-3 py-3 font-mono-archive text-[#9BA4B8]">{row.sku}</td>
                      <td className="px-3 py-3 font-mono-archive text-[#ECEEF4] tabular-nums">
                        {formatPrice(row.price)}
                      </td>
                      <td className="px-3 py-3 font-mono-archive text-[#ECEEF4] tabular-nums">
                        {row.stock_quantity}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <span
                          className={`font-mono-archive text-[10px] tracking-[0.12em] uppercase ${
                            row.stock_quantity > 0 ? 'text-[#E8EBF0]' : 'text-[#D692A4]'
                          }`}
                        >
                          {row.stock_quantity > 0 ? 'In Stock' : 'Out of Stock'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="border border-[#B8C4DA]/16 bg-[#0D0F15] lg:col-span-5">
          <div className="border-b border-[#B8C4DA]/12 px-5 py-4">
            <h2 className="font-display text-lg tracking-[0.06em] text-[#F5F7FA]">
              Category Distribution
            </h2>
            <p className="text-[11px] text-[#8B94A6]">Grouped from public.products</p>
          </div>

          {productsRes?.error ? (
            <div className="flex items-start gap-2.5 px-5 py-6 text-xs text-[#E8C2CC]">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              <span>{productsRes.error}</span>
            </div>
          ) : !productsData || productsData.categoryCounts.length === 0 ? (
            <p className="px-5 py-10 text-center text-xs text-[#8B94A6]">
              No category records available yet.
            </p>
          ) : (
            <ul className="divide-y divide-[#252A36]">
              {productsData.categoryCounts.map((item) => (
                <li key={item.category} className="flex items-center justify-between px-5 py-3 text-xs">
                  <span className="text-[#DCE2EE]">
                    {getCategoryLabel(item.category as AccessoryCategoryId)}
                  </span>
                  <span className="font-mono-archive text-[#9BA4B8] tabular-nums">
                    {item.count} {item.count === 1 ? 'item' : 'items'} · {item.units} units
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Recent Orders */}
      <section className="border border-[#B8C4DA]/16 bg-[#0D0F15]">
        <div className="flex items-center justify-between border-b border-[#B8C4DA]/12 px-5 py-4">
          <div>
            <h2 className="font-display text-lg tracking-[0.06em] text-[#F5F7FA]">Recent Orders</h2>
            <p className="text-[11px] text-[#8B94A6]">Source: public.orders</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateModule('orders', '/admin/orders')}
            className="cursor-pointer font-mono-archive text-[10px] tracking-[0.16em] text-[#C8CDD6] uppercase hover:text-[#FFFFFF]"
          >
            View All →
          </button>
        </div>

        {ordersRes?.error ? (
          <div className="flex items-start gap-2.5 px-5 py-6 text-xs text-[#E8C2CC]">
            <AlertCircle size={15} className="mt-0.5 shrink-0" />
            <span>{ordersRes.error}</span>
          </div>
        ) : !ordersData || ordersData.recentOrders.length === 0 ? (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-[#DCE2EE]">No orders recorded in the database yet.</p>
            <p className="mt-1.5 text-xs text-[#8B94A6]">
              Live orders will populate here once online payment integration goes live.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#2C313E] font-mono-archive text-[10px] tracking-[0.14em] text-[#8B94A6] uppercase">
                  <th className="px-5 py-3 font-normal">Order Ref</th>
                  <th className="px-3 py-3 font-normal">Customer</th>
                  <th className="px-3 py-3 font-normal">Method</th>
                  <th className="px-3 py-3 font-normal">Payment</th>
                  <th className="px-3 py-3 font-normal">Status</th>
                  <th className="px-5 py-3 text-right font-normal">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252A36]">
                {ordersData.recentOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-[#12151E]">
                    <td className="px-5 py-3 font-mono-archive text-[#F5F7FA]">{ord.order_ref}</td>
                    <td className="px-3 py-3 text-[#DCE2EE]">{ord.customer_name}</td>
                    <td className="px-3 py-3 font-mono-archive text-[10.5px] text-[#9BA4B8] uppercase">
                      {ord.payment_method}
                    </td>
                    <td className="px-3 py-3 font-mono-archive text-[10.5px] text-[#C8CDD6] uppercase">
                      {ord.payment_status}
                    </td>
                    <td className="px-3 py-3 text-[#C8CDD6]">{ord.order_status}</td>
                    <td className="px-5 py-3 text-right font-mono-archive text-[#F5F7FA] tabular-nums">
                      {formatPrice(ord.total_amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Complete Module Status Directory */}
      <section className="border border-[#B8C4DA]/16 bg-[#0D0F15]">
        <div className="border-b border-[#B8C4DA]/12 px-5 py-4">
          <h2 className="font-display text-lg tracking-[0.06em] text-[#F5F7FA]">
            Admin Modules Status
          </h2>
          <p className="text-[11px] text-[#8B94A6]">
            Direct status of every module backed by Supabase vs. awaiting new database migrations.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-px bg-[#252A36] md:grid-cols-2 xl:grid-cols-3">
          {ADMIN_MODULE_CATALOG.map((mod) => (
            <button
              key={mod.id}
              type="button"
              onClick={() => onNavigateModule(mod.id, mod.path)}
              className="group flex cursor-pointer flex-col justify-between bg-[#0D0F15] p-5 text-left transition-colors hover:bg-[#121620]"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-[#F5F7FA]">{mod.label}</p>
                  <ArrowUpRight
                    size={14}
                    strokeWidth={1.6}
                    className="shrink-0 text-[#6F788A] transition-colors group-hover:text-[#F5F7FA]"
                  />
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#8B94A6]">{mod.dbSummary}</p>
              </div>
              <div className="mt-4">
                <span
                  className={`inline-block border px-2 py-0.5 font-mono-archive text-[9.5px] tracking-[0.14em] uppercase ${tierTone(mod.tier)}`}
                >
                  {tierLabel(mod.tier)}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
