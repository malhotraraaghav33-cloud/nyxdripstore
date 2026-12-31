import { AlertCircle, Info, RefreshCw, Search, ShieldCheck } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { formatPrice } from '../../data/inventory';
import { fetchAllAdminCustomers } from '../../lib/adminService';
import type { AdminCustomerRow } from '../../types/admin';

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

export function AdminCustomersPage() {
  const [rows, setRows] = useState<AdminCustomerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'customer' | 'admin'>('all');

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const { data, error } = await fetchAllAdminCustomers();
    setLoading(false);
    if (error) {
      setLoadError(error);
      setRows([]);
      return;
    }
    setRows(data);
  }, []);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (roleFilter !== 'all' && row.role !== roleFilter) return false;
      if (!q) return true;
      return (
        row.full_name.toLowerCase().includes(q) ||
        (row.email || '').toLowerCase().includes(q) ||
        row.phone.toLowerCase().includes(q)
      );
    });
  }, [rows, query, roleFilter]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border border-[#B8C4DA]/16 bg-[#0D0F15] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono-archive text-[10px] tracking-[0.2em] text-[#9BA4B8] uppercase">
            Read-Only Directory · public.profiles
          </p>
          <h1 className="font-display mt-1 text-2xl font-normal tracking-[0.06em] text-[#F5F7FA]">
            Customers
          </h1>
          <p className="mt-1 text-xs text-[#8B94A6]">
            Displays real registered Supabase profiles with aggregated order counts and paid spend. Account roles are managed strictly inside Supabase DB.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadCustomers()}
          disabled={loading}
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 self-start border border-[#343844] px-3.5 text-[11px] tracking-[0.14em] text-[#DCE2EE] uppercase hover:border-[#C8CDD6] disabled:opacity-50 sm:self-auto"
        >
          <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
          <span>Refresh</span>
        </button>
      </div>

      <div className="flex items-start gap-2.5 border border-[#B8C4DA]/16 bg-[#10131C] px-4 py-3 text-xs text-[#A8B2C6]">
        <Info size={14} className="mt-0.5 shrink-0 text-[#C8CDD6]" />
        <span>
          Saved delivery addresses currently live in customer browser localStorage. A{' '}
          <span className="font-mono-archive text-[#DCE2EE]">public.customer_addresses</span>{' '}
          migration is required to display saved addresses here.
        </span>
      </div>

      <div className="flex flex-col gap-3 border border-[#B8C4DA]/14 bg-[#0D0F15] p-4 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#7E8799]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, email, or phone…"
            className="min-h-[40px] w-full border border-[#343844] bg-[#08090D] pr-3 pl-9 text-xs text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
          />
        </label>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value as 'all' | 'customer' | 'admin')}
          aria-label="Filter by role"
          className="min-h-[40px] border border-[#343844] bg-[#08090D] px-3 text-xs text-[#ECEEF4] focus:border-[#C8CDD6] focus:outline-none sm:w-44"
        >
          <option value="all">All Roles</option>
          <option value="customer">Customers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <section className="border border-[#B8C4DA]/16 bg-[#0D0F15]">
        {loading ? (
          <p className="px-6 py-16 text-center font-mono-archive text-xs tracking-[0.2em] text-[#9BA4B8] uppercase">
            Loading profiles…
          </p>
        ) : loadError ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <AlertCircle size={20} className="text-[#D692A4]" />
            <p className="text-sm text-[#F5DCE2]">Unable to load customer profiles</p>
            <p className="max-w-md text-xs text-[#9BA4B8]">{loadError}</p>
          </div>
        ) : filtered.length === 0 ? (
          <p className="px-6 py-14 text-center text-xs text-[#8B94A6]">
            {rows.length === 0 ? 'No profiles found in public.profiles.' : 'No profiles match your search.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#2C313E] font-mono-archive text-[10px] tracking-[0.14em] text-[#8B94A6] uppercase">
                  <th className="px-5 py-3.5 font-normal">Customer</th>
                  <th className="px-3 py-3.5 font-normal">Phone</th>
                  <th className="px-3 py-3.5 font-normal">Role</th>
                  <th className="px-3 py-3.5 text-right font-normal">Orders</th>
                  <th className="px-3 py-3.5 text-right font-normal">Paid Spend</th>
                  <th className="px-5 py-3.5 text-right font-normal">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252A36]">
                {filtered.map((row) => (
                  <tr key={row.id} className="hover:bg-[#12151E]">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-[#F5F7FA]">{row.full_name || '—'}</p>
                      <p className="text-[11px] text-[#7E8799]">{row.email || '—'}</p>
                    </td>
                    <td className="px-3 py-3.5 font-mono-archive text-[#9BA4B8]">
                      {row.phone || '—'}
                    </td>
                    <td className="px-3 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono-archive text-[9.5px] tracking-[0.12em] uppercase ${
                          row.role === 'admin'
                            ? 'border-[#C8CDD6]/50 bg-[#1B1F2B] text-[#F5F7FA]'
                            : 'border-[#343844] text-[#9BA4B8]'
                        }`}
                      >
                        {row.role === 'admin' && <ShieldCheck size={10} />}
                        {row.role}
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono-archive text-[#DCE2EE] tabular-nums">
                      {row.order_count}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono-archive text-[#F5F7FA] tabular-nums">
                      {formatPrice(row.paid_spend)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-[#9BA4B8]">
                      {formatDate(row.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
