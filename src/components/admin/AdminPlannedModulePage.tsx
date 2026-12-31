import { ArrowRight, CheckCircle2, Database, Lock, ServerCrash } from 'lucide-react';
import { DELIVERY_CHARGE_PER_PRODUCT } from '../../lib/pricing';
import { isSupabaseConfigured } from '../../lib/supabase';
import { formatPrice } from '../../data/inventory';
import type { AdminDashboardSnapshot, AdminModuleDescriptor, AdminRouteId } from '../../types/admin';

interface AdminPlannedModulePageProps {
  module: AdminModuleDescriptor;
  snapshot: AdminDashboardSnapshot | null;
  onNavigate: (route: AdminRouteId, path: string) => void;
}

export function AdminPlannedModulePage({
  module,
  snapshot,
  onNavigate,
}: AdminPlannedModulePageProps) {
  const isPartial = module.tier === 'partial';

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="flex flex-col gap-4 border border-[#B8C4DA]/18 bg-[#0D0F15] p-6 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span
            className={`inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono-archive text-[10px] tracking-[0.16em] uppercase ${
              isPartial
                ? 'border-[#C8CDD6]/40 bg-[#1B1F2B] text-[#E8EBF0]'
                : 'border-[#752F42]/60 bg-[#2A141B] text-[#F0C8D2]'
            }`}
          >
            {isPartial ? <Database size={11} /> : <Lock size={11} />}
            <span>{isPartial ? 'Partial DB Support' : 'Awaiting Database Migration'}</span>
          </span>
          <h1 className="font-display mt-3 text-3xl font-normal tracking-[0.06em] text-[#F5F7FA]">
            {module.label}
          </h1>
          <p className="mt-2 max-w-2xl text-xs leading-relaxed text-[#9BA4B8]">
            {module.dbSummary}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('dashboard', '/admin')}
          className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-2 border border-[#343844] px-4 text-[10.5px] tracking-[0.16em] text-[#C8CDD6] uppercase transition-colors hover:border-[#E8EBF0] hover:text-[#FFFFFF]"
        >
          <span>Dashboard</span>
        </button>
      </section>

      {/* Honest Module-Specific Read-Only Facts */}
      {module.id === 'shipping' && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
            <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
              Active Delivery Rate
            </p>
            <p className="mt-2 font-mono-archive text-2xl text-[#F5F7FA]">
              {formatPrice(DELIVERY_CHARGE_PER_PRODUCT)} / unit
            </p>
            <p className="mt-1.5 text-[11px] text-[#9BA4B8]">Enforced in checkout &amp; SQL triggers</p>
          </div>
          <div className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
            <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
              Example Calculation
            </p>
            <p className="mt-2 font-mono-archive text-sm leading-relaxed text-[#DCE2EE]">
              1 item = {formatPrice(99)}
              <br />2 items = {formatPrice(198)}
              <br />3 items = {formatPrice(297)}
            </p>
          </div>
          <div className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
            <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
              Rule Enforcement
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#E8EBF0]">
              <CheckCircle2 size={14} className="text-[#C8CDD6]" />
              calculate_order_totals() RPC
            </p>
            <p className="mt-1 text-[11px] text-[#9BA4B8]">Read-only until store_settings table exists.</p>
          </div>
        </section>
      )}

      {module.id === 'homepage' && (
        <section className="flex flex-col gap-4 border border-[#B8C4DA]/16 bg-[#0D0F15] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#9BA4B8] uppercase">
              Currently Editable via Products
            </p>
            <p className="mt-1 text-xs text-[#DCE2EE]">
              Featured, Best Seller, and New Arrival product flags are already live on{' '}
              <span className="font-mono-archive">public.products</span>. Use Products Management to toggle them right now.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('products', '/admin/products')}
            className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-2 border border-[#E8EBF0] bg-[#E8EBF0] px-4 text-[10.5px] font-semibold tracking-[0.14em] text-[#090A0D] uppercase hover:bg-[#1E2534] hover:text-[#FFFFFF]"
          >
            <span>Open Products</span>
            <ArrowRight size={13} />
          </button>
        </section>
      )}

      {module.id === 'payments' && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
            <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
              Checkout Display Methods
            </p>
            <p className="mt-2 text-sm text-[#F5F7FA]">UPI · Credit Card · Debit Card</p>
            <p className="mt-1 text-[11px] text-[#9BA4B8]">Cash on Delivery permanently disabled</p>
          </div>
          <div className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
            <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
              Paid Orders in DB
            </p>
            <p className="mt-2 font-mono-archive text-2xl text-[#F5F7FA] tabular-nums">
              {snapshot?.orders.data ? snapshot.orders.data.paidOrderCount : '—'}
            </p>
            <p className="mt-1 text-[11px] text-[#9BA4B8]">
              {snapshot?.orders.data
                ? formatPrice(snapshot.orders.data.paidRevenue)
                : 'Awaiting live DB read'}
            </p>
          </div>
          <div className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
            <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
              Gateway Status
            </p>
            <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#F0C8D2]">
              <ServerCrash size={14} />
              Not Integrated Yet
            </p>
            <p className="mt-1 text-[11px] text-[#9BA4B8]">No fake payments or confirmations enabled</p>
          </div>
        </section>
      )}

      {module.id === 'settings' && (
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
            <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
              Storefront Brand
            </p>
            <p className="mt-2 text-sm text-[#F5F7FA]">NYXDRIPSTORE</p>
            <p className="mt-1 text-[11px] text-[#9BA4B8]">Read-only config</p>
          </div>
          <div className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
            <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
              Supabase Env Status
            </p>
            <p className="mt-2 text-sm text-[#F5F7FA]">
              {isSupabaseConfigured ? 'Configured in Build' : 'Not Configured Yet'}
            </p>
            <p className="mt-1 font-mono-archive text-[10.5px] text-[#9BA4B8]">
              VITE_SUPABASE_URL / PUBLISHABLE_KEY
            </p>
          </div>
          <div className="border border-[#B8C4DA]/16 bg-[#0D0F15] p-5">
            <p className="font-mono-archive text-[10px] tracking-[0.16em] text-[#8B94A6] uppercase">
              Default Delivery Rule
            </p>
            <p className="mt-2 font-mono-archive text-sm text-[#F5F7FA]">
              {formatPrice(DELIVERY_CHARGE_PER_PRODUCT)} per product
            </p>
            <p className="mt-1 text-[11px] text-[#9BA4B8]">Backend enforced via SQL triggers</p>
          </div>
        </section>
      )}

      {/* Prepared Schema-Pending Table Shell (honestly disabled, zero fake records) */}
      <section className="border border-[#B8C4DA]/16 bg-[#0D0F15]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#B8C4DA]/12 px-5 py-4">
          <p className="font-mono-archive text-[10.5px] tracking-[0.18em] text-[#C8CDD6] uppercase">
            Prepared Workspace Preview (Not Operational)
          </p>
          <span className="font-mono-archive text-[10px] text-[#7E8799] uppercase">
            0 Records · DB Schema Pending
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#252A36] font-mono-archive text-[10px] tracking-[0.14em] text-[#6F788A] uppercase">
                {module.plannedColumns.map((col) => (
                  <th key={col} className="px-5 py-3 font-normal">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <td
                  colSpan={module.plannedColumns.length}
                  className="px-5 py-12 text-center text-xs text-[#8B94A6]"
                >
                  This workspace is prepared for future activation once the required Supabase migration is applied. No mock records or fake actions are shown.
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Required Migration Checklist */}
      <section className="grid grid-cols-1 gap-6 border border-[#B8C4DA]/16 bg-[#0D0F15] p-6 md:grid-cols-2">
        <div>
          <p className="inline-flex items-center gap-2 font-mono-archive text-[10.5px] tracking-[0.18em] text-[#DCE2EE] uppercase">
            <Database size={13} className="text-[#C8CDD6]" />
            <span>Existing Database Support</span>
          </p>
          {module.existingTables.length === 0 ? (
            <p className="mt-3 text-xs text-[#8B94A6]">
              No database tables currently exist for this module.
            </p>
          ) : (
            <ul className="mt-3 space-y-2 text-xs text-[#DCE2EE]">
              {module.existingTables.map((tbl) => (
                <li
                  key={tbl}
                  className="border border-[#2C313E] bg-[#08090D] px-3 py-2 font-mono-archive"
                >
                  {tbl}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <p className="font-mono-archive text-[10.5px] tracking-[0.18em] text-[#DCE2EE] uppercase">
            Required Migrations Before Activation
          </p>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-relaxed text-[#9BA4B8]">
            {module.requiredMigrations.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          {module.notes && (
            <p className="mt-4 border-l-2 border-[#C8CDD6]/40 pl-3 text-[11.5px] leading-relaxed text-[#C8CDD6]">
              {module.notes}
            </p>
          )}
        </div>
      </section>
    </div>
  );
}
