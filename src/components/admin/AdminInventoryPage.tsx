import {
  AlertCircle,
  CheckCircle2,
  Minus,
  Plus,
  RefreshCw,
  Save,
  Search,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getCategoryLabel } from '../../data/inventory';
import { batchUpdateStockQuantities, fetchAllAdminProducts } from '../../lib/adminService';
import type { AdminProductFullRow } from '../../types/admin';
import type { AccessoryCategoryId } from '../../types/store';

export function AdminInventoryPage() {
  const [rows, setRows] = useState<AdminProductFullRow[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const [query, setQuery] = useState('');
  const [stockView, setStockView] = useState<'all' | 'low' | 'out' | 'in'>('all');

  const loadInventory = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const { data, error } = await fetchAllAdminProducts();
    setLoading(false);
    if (error) {
      setLoadError(error);
      setRows([]);
      return;
    }
    setRows(data);
    const nextDrafts: Record<string, string> = {};
    for (const row of data) {
      nextDrafts[row.id] = String(row.stock_quantity);
    }
    setDrafts(nextDrafts);
  }, []);

  useEffect(() => {
    void loadInventory();
  }, [loadInventory]);

  const metrics = useMemo(() => {
    let totalUnits = 0;
    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    for (const row of rows) {
      const qty = Math.max(0, Number(row.stock_quantity) || 0);
      totalUnits += qty;
      if (qty === 0) outOfStock += 1;
      else {
        inStock += 1;
        if (qty <= 2) lowStock += 1;
      }
    }
    return { totalSkus: rows.length, totalUnits, inStock, lowStock, outOfStock };
  }, [rows]);

  const dirtyRows = useMemo(() => {
    return rows.filter((row) => {
      const raw = drafts[row.id];
      if (raw === undefined) return false;
      const parsed = Math.max(0, Math.floor(Number(raw)));
      return Number.isFinite(parsed) && parsed !== row.stock_quantity;
    });
  }, [rows, drafts]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (stockView === 'out' && row.stock_quantity !== 0) return false;
      if (stockView === 'low' && !(row.stock_quantity > 0 && row.stock_quantity <= 2)) return false;
      if (stockView === 'in' && row.stock_quantity <= 0) return false;
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.sku.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q)
      );
    });
  }, [rows, query, stockView]);

  const adjustDraft = (row: AdminProductFullRow, delta: number) => {
    const current = Number(drafts[row.id] ?? row.stock_quantity);
    const next = Math.max(0, Math.floor((Number.isFinite(current) ? current : 0) + delta));
    setDrafts((prev) => ({ ...prev, [row.id]: String(next) }));
  };

  const handleSaveSingle = async (row: AdminProductFullRow) => {
    const parsed = Math.floor(Number(drafts[row.id]));
    if (!Number.isFinite(parsed) || parsed < 0) {
      setBanner({ ok: false, text: 'Stock quantity must be a valid non-negative integer.' });
      return;
    }
    setSavingId(row.id);
    setBanner(null);
    const res = await batchUpdateStockQuantities([{ id: row.id, stock_quantity: parsed }]);
    setSavingId(null);
    if (!res.ok) {
      setBanner({ ok: false, text: res.error || 'Failed to save stock quantity.' });
      return;
    }
    setBanner({ ok: true, text: `Updated ${row.name} stock to ${parsed}.` });
    await loadInventory();
  };

  const handleBulkSave = async () => {
    if (dirtyRows.length === 0) return;
    setBulkSaving(true);
    setBanner(null);
    const updates = dirtyRows.map((row) => ({
      id: row.id,
      stock_quantity: Math.max(0, Math.floor(Number(drafts[row.id]))),
    }));
    const res = await batchUpdateStockQuantities(updates);
    setBulkSaving(false);
    if (!res.ok) {
      setBanner({ ok: false, text: res.error || 'Bulk update stopped with an error.' });
    } else {
      setBanner({ ok: true, text: `Saved stock updates for ${res.updatedCount} SKU(s).` });
    }
    await loadInventory();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 border border-[#B8C4DA]/16 bg-[#0D0F15] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono-archive text-[10px] tracking-[0.2em] text-[#9BA4B8] uppercase">
            Internal Only · public.products
          </p>
          <h1 className="font-display mt-1 text-2xl font-normal tracking-[0.06em] text-[#F5F7FA]">
            Inventory Control
          </h1>
          <p className="mt-1 text-xs text-[#8B94A6]">
            Raw unit counts stay strictly private to admins. Bulk saves run in a single atomic database transaction once the pre-deployment migration is applied, and order confirmations deduct stock automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadInventory()}
            disabled={loading || bulkSaving}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 border border-[#343844] px-3.5 text-[11px] tracking-[0.14em] text-[#DCE2EE] uppercase hover:border-[#C8CDD6] disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => void handleBulkSave()}
            disabled={dirtyRows.length === 0 || bulkSaving}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 border border-[#E8EBF0] bg-[#E8EBF0] px-4 text-[11px] font-semibold tracking-[0.14em] text-[#090A0D] uppercase hover:bg-[#1E2534] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Save size={13} strokeWidth={1.8} />
            <span>{bulkSaving ? 'Saving…' : `Save All (${dirtyRows.length})`}</span>
          </button>
        </div>
      </div>

      {/* Live Inventory Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { label: 'Total SKUs', value: metrics.totalSkus },
          { label: 'Total Units', value: metrics.totalUnits },
          { label: 'In Stock', value: metrics.inStock },
          { label: 'Low Stock (1–2)', value: metrics.lowStock },
          { label: 'Out of Stock', value: metrics.outOfStock },
        ].map((stat) => (
          <div key={stat.label} className="border border-[#B8C4DA]/14 bg-[#0D0F15] p-4">
            <p className="font-mono-archive text-[10px] tracking-[0.14em] text-[#8B94A6] uppercase">
              {stat.label}
            </p>
            <p className="mt-2 font-mono-archive text-2xl text-[#F5F7FA] tabular-nums">
              {loading ? '—' : stat.value}
            </p>
          </div>
        ))}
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

      {/* Search & Stock Filters */}
      <div className="flex flex-col gap-3 border border-[#B8C4DA]/14 bg-[#0D0F15] p-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative flex-1 sm:max-w-sm">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#7E8799]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search SKU or product…"
            className="min-h-[40px] w-full border border-[#343844] bg-[#08090D] pr-3 pl-9 text-xs text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
          />
        </label>

        <div className="flex flex-wrap gap-1.5">
          {[
            { id: 'all', label: 'All' },
            { id: 'in', label: 'In Stock' },
            { id: 'low', label: 'Low Stock' },
            { id: 'out', label: 'Out of Stock' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStockView(tab.id as 'all' | 'low' | 'out' | 'in')}
              className={`min-h-[38px] cursor-pointer border px-3 text-[10.5px] tracking-[0.14em] uppercase transition-colors ${
                stockView === tab.id
                  ? 'border-[#E8EBF0] bg-[#E8EBF0] font-semibold text-[#090A0D]'
                  : 'border-[#343844] bg-[#08090D] text-[#9BA4B8] hover:border-[#C8CDD6] hover:text-[#F5F7FA]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Inventory Table */}
      <section className="border border-[#B8C4DA]/16 bg-[#0D0F15]">
        {loading ? (
          <p className="px-6 py-16 text-center font-mono-archive text-xs tracking-[0.2em] text-[#9BA4B8] uppercase">
            Loading inventory…
          </p>
        ) : loadError ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <AlertCircle size={20} className="text-[#D692A4]" />
            <p className="text-sm text-[#F5DCE2]">Unable to load inventory</p>
            <p className="max-w-md text-xs text-[#9BA4B8]">{loadError}</p>
          </div>
        ) : filteredRows.length === 0 ? (
          <p className="px-6 py-14 text-center text-xs text-[#8B94A6]">
            No inventory items match the selected filter.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#2C313E] font-mono-archive text-[10px] tracking-[0.14em] text-[#8B94A6] uppercase">
                  <th className="px-5 py-3.5 font-normal">Product</th>
                  <th className="px-3 py-3.5 font-normal">SKU</th>
                  <th className="px-3 py-3.5 font-normal">Category</th>
                  <th className="px-3 py-3.5 font-normal">Stock Qty</th>
                  <th className="px-3 py-3.5 font-normal">Storefront Status</th>
                  <th className="px-5 py-3.5 text-right font-normal">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252A36]">
                {filteredRows.map((row) => {
                  const raw = drafts[row.id] ?? String(row.stock_quantity);
                  const qtyNum = Math.max(0, Math.floor(Number(raw) || 0));
                  const isDirty = qtyNum !== row.stock_quantity;
                  return (
                    <tr key={row.id} className={isDirty ? 'bg-[#141925]' : 'hover:bg-[#12151E]'}>
                      <td className="px-5 py-3 font-medium text-[#F5F7FA]">{row.name}</td>
                      <td className="px-3 py-3 font-mono-archive text-[#9BA4B8]">{row.sku}</td>
                      <td className="px-3 py-3 text-[#C8CDD6]">
                        {getCategoryLabel(row.category as AccessoryCategoryId)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adjustDraft(row, -1)}
                            aria-label={`Decrease stock for ${row.name}`}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#343844] bg-[#08090D] text-[#C8CDD6] hover:border-[#C8CDD6]"
                          >
                            <Minus size={12} />
                          </button>
                          <input
                            type="number"
                            min={0}
                            value={raw}
                            aria-label={`Stock quantity for ${row.name}`}
                            onChange={(e) => {
                              const rawVal = e.target.value;
                              if (rawVal !== '' && Number(rawVal) < 0) return;
                              setDrafts((prev) => ({ ...prev, [row.id]: rawVal }));
                            }}
                            className="h-8 w-16 border border-[#343844] bg-[#08090D] px-2 text-center font-mono-archive text-xs text-[#F5F7FA] focus:border-[#E8EBF0] focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => adjustDraft(row, 1)}
                            aria-label={`Increase stock for ${row.name}`}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#343844] bg-[#08090D] text-[#C8CDD6] hover:border-[#C8CDD6]"
                          >
                            <Plus size={12} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDrafts((prev) => ({ ...prev, [row.id]: '0' }))}
                            className="ml-1 h-8 cursor-pointer border border-[#343844] px-2 font-mono-archive text-[9.5px] text-[#9BA4B8] uppercase hover:border-[#9E465E] hover:text-[#F5DCE2]"
                          >
                            Zero
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span
                          className={`font-mono-archive text-[10px] tracking-[0.12em] uppercase ${
                            qtyNum > 0 ? 'text-[#C6D8FA]' : 'text-[#D692A4]'
                          }`}
                        >
                          {qtyNum > 0 ? 'IN STOCK' : 'OUT OF STOCK'}
                        </span>
                        {isDirty && (
                          <span className="ml-2 font-mono-archive text-[9.5px] text-[#E6C98F] uppercase">
                            Unsaved
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          disabled={!isDirty || savingId === row.id || bulkSaving}
                          onClick={() => void handleSaveSingle(row)}
                          className="min-h-[34px] cursor-pointer border border-[#E8EBF0] bg-[#E8EBF0] px-3.5 text-[10px] font-semibold tracking-[0.14em] text-[#090A0D] uppercase hover:bg-[#1E2534] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          {savingId === row.id ? 'Saving…' : 'Save'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
