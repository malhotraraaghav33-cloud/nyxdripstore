import {
  AlertCircle,
  CheckCircle2,
  History,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { formatPrice } from '../../data/inventory';
import {
  createAdminCoupon,
  deleteAdminCoupon,
  fetchAllAdminCoupons,
  fetchCouponRedemptions,
  getCouponComputedStatus,
  normalizeCouponCode,
  toggleAdminCouponActive,
  updateAdminCoupon,
} from '../../lib/adminService';
import type {
  AdminCouponComputedStatus,
  AdminCouponDiscountType,
  AdminCouponPayload,
  AdminCouponRedemptionRow,
  AdminCouponRow,
} from '../../types/admin';

interface CouponFormState {
  code: string;
  description: string;
  discount_type: AdminCouponDiscountType;
  discount_value: string;
  min_order_amount: string;
  max_discount_amount: string;
  total_usage_limit: string;
  per_customer_usage_limit: string;
  starts_at: string;
  expires_at: string;
  is_active: boolean;
}

const EMPTY_FORM: CouponFormState = {
  code: '',
  description: '',
  discount_type: 'percentage',
  discount_value: '10',
  min_order_amount: '0',
  max_discount_amount: '',
  total_usage_limit: '',
  per_customer_usage_limit: '1',
  starts_at: '',
  expires_at: '',
  is_active: true,
};

function toDateTimeLocal(iso: string | null): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function fromDateTimeLocal(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

function getLocalTimezoneLabel(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
    const offsetMin = -new Date().getTimezoneOffset();
    const sign = offsetMin >= 0 ? '+' : '-';
    const abs = Math.abs(offsetMin);
    const hrs = String(Math.floor(abs / 60)).padStart(2, '0');
    const mins = String(abs % 60).padStart(2, '0');
    return `${tz} · UTC${sign}${hrs}:${mins}`;
  } catch {
    return 'Local time (stored as UTC)';
  }
}

function formatShortDate(iso: string | null): string {
  if (!iso) return '—';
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

function statusBadgeClasses(status: AdminCouponComputedStatus): string {
  switch (status) {
    case 'active':
      return 'border-[#B8C4DA]/45 bg-[#141C2B] text-[#E6EEFF]';
    case 'scheduled':
      return 'border-[#7E8799]/50 bg-[#14161D] text-[#C8CDD6]';
    case 'expired':
    case 'exhausted':
      return 'border-[#752F42]/70 bg-[#2A141B] text-[#E8C2CC]';
    case 'disabled':
    default:
      return 'border-[#343844] bg-[#0B0D12] text-[#8B94A6]';
  }
}

function rowToForm(row: AdminCouponRow): CouponFormState {
  return {
    code: row.code,
    description: row.description || '',
    discount_type: row.discount_type,
    discount_value: String(row.discount_value),
    min_order_amount: String(row.min_order_amount ?? 0),
    max_discount_amount: row.max_discount_amount !== null ? String(row.max_discount_amount) : '',
    total_usage_limit: row.total_usage_limit !== null ? String(row.total_usage_limit) : '',
    per_customer_usage_limit:
      row.per_customer_usage_limit !== null ? String(row.per_customer_usage_limit) : '',
    starts_at: toDateTimeLocal(row.starts_at),
    expires_at: toDateTimeLocal(row.expires_at),
    is_active: Boolean(row.is_active),
  };
}

export function AdminCouponsPage() {
  const { admin } = useAdminAuth();
  const localTimezoneLabel = useMemo(() => getLocalTimezoneLabel(), []);

  const [rows, setRows] = useState<AdminCouponRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [schemaMissing, setSchemaMissing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | AdminCouponComputedStatus>('all');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<AdminCouponRow | null>(null);
  const [form, setForm] = useState<CouponFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<AdminCouponRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [usageModalCoupon, setUsageModalCoupon] = useState<AdminCouponRow | null>(null);
  const [redemptions, setRedemptions] = useState<AdminCouponRedemptionRow[]>([]);
  const [loadingRedemptions, setLoadingRedemptions] = useState(false);
  const [redemptionsError, setRedemptionsError] = useState<string | null>(null);

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const res = await fetchAllAdminCoupons();
    setLoading(false);
    setSchemaMissing(res.schemaMissing);
    if (res.error) {
      setLoadError(res.error);
      setRows([]);
      return;
    }
    setRows(res.data);
  }, []);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  useEffect(() => {
    if (!drawerOpen && !usageModalCoupon && !confirmDelete) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !deleting) {
        setDrawerOpen(false);
        setUsageModalCoupon(null);
        setConfirmDelete(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen, usageModalCoupon, confirmDelete, saving, deleting]);

  const metrics = useMemo(() => {
    let active = 0;
    let disabled = 0;
    let expired = 0;
    let totalUses = 0;
    for (const row of rows) {
      totalUses += Math.max(0, Number(row.used_count) || 0);
      const st = getCouponComputedStatus(row);
      if (st === 'active') active += 1;
      else if (st === 'disabled') disabled += 1;
      else if (st === 'expired' || st === 'exhausted') expired += 1;
    }
    return { total: rows.length, active, disabled, expired, totalUses };
  }, [rows]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      const status = getCouponComputedStatus(row);
      if (statusFilter !== 'all' && status !== statusFilter) return false;
      if (!q) return true;
      return (
        row.code.toLowerCase().includes(q) ||
        (row.description || '').toLowerCase().includes(q)
      );
    });
  }, [rows, query, statusFilter]);

  const openCreate = () => {
    setEditingRow(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setDrawerOpen(true);
  };

  const openEdit = (row: AdminCouponRow) => {
    setEditingRow(row);
    setForm(rowToForm(row));
    setFormError(null);
    setDrawerOpen(true);
  };

  const openUsageHistory = async (row: AdminCouponRow) => {
    setUsageModalCoupon(row);
    setRedemptions([]);
    setRedemptionsError(null);
    setLoadingRedemptions(true);
    const res = await fetchCouponRedemptions(row.id);
    setLoadingRedemptions(false);
    if (res.error) {
      setRedemptionsError(res.error);
      return;
    }
    setRedemptions(res.data);
  };

  const handleToggleActive = async (row: AdminCouponRow) => {
    setTogglingId(row.id);
    setBanner(null);
    const nextActive = !row.is_active;
    const res = await toggleAdminCouponActive(row.id, nextActive);
    setTogglingId(null);
    if (!res.ok) {
      setBanner({ ok: false, text: res.error || 'Failed to update code status.' });
      return;
    }
    setBanner({
      ok: true,
      text: `Code "${row.code}" is now ${nextActive ? 'active' : 'disabled'}.`,
    });
    await loadCoupons();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const code = normalizeCouponCode(form.code);
    if (!/^[A-Z0-9_-]{3,32}$/.test(code)) {
      setFormError('Discount code must be 3–32 characters (letters, numbers, hyphen, underscore).');
      return;
    }

    const discountValue = Number(form.discount_value);
    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      setFormError('Discount value must be greater than 0.');
      return;
    }
    if (form.discount_type === 'percentage' && discountValue > 100) {
      setFormError('Percentage discount must be between 1 and 100.');
      return;
    }

    const minOrder = Number(form.min_order_amount || '0');
    if (!Number.isFinite(minOrder) || minOrder < 0) {
      setFormError('Minimum order amount must be 0 or greater.');
      return;
    }

    const maxDiscount = form.max_discount_amount.trim() ? Number(form.max_discount_amount) : null;
    if (maxDiscount !== null && (!Number.isFinite(maxDiscount) || maxDiscount < 0)) {
      setFormError('Maximum discount must be a valid non-negative number or blank.');
      return;
    }

    const totalLimit = form.total_usage_limit.trim() ? Number(form.total_usage_limit) : null;
    if (totalLimit !== null && (!Number.isFinite(totalLimit) || totalLimit < 1)) {
      setFormError('Total usage limit must be at least 1 or left blank for unlimited.');
      return;
    }

    const perCustomerLimit = form.per_customer_usage_limit.trim()
      ? Number(form.per_customer_usage_limit)
      : null;
    if (perCustomerLimit !== null && (!Number.isFinite(perCustomerLimit) || perCustomerLimit < 1)) {
      setFormError('Per-customer usage limit must be at least 1 or left blank.');
      return;
    }

    const startsAtIso = fromDateTimeLocal(form.starts_at);
    const expiresAtIso = fromDateTimeLocal(form.expires_at);
    if (startsAtIso && expiresAtIso && Date.parse(expiresAtIso) <= Date.parse(startsAtIso)) {
      setFormError('Expiry date must be later than start date.');
      return;
    }

    const payload: AdminCouponPayload = {
      code,
      description: form.description.trim(),
      discount_type: form.discount_type,
      discount_value: Math.round(discountValue),
      min_order_amount: Math.round(minOrder),
      max_discount_amount: maxDiscount !== null ? Math.round(maxDiscount) : null,
      total_usage_limit: totalLimit !== null ? Math.floor(totalLimit) : null,
      per_customer_usage_limit: perCustomerLimit !== null ? Math.floor(perCustomerLimit) : null,
      starts_at: startsAtIso,
      expires_at: expiresAtIso,
      is_active: form.is_active,
    };

    setSaving(true);
    try {
      const res = editingRow
        ? await updateAdminCoupon(editingRow.id, payload)
        : await createAdminCoupon(payload, admin?.userId);
      if (!res.ok) {
        setFormError(res.error || 'Unable to save discount code.');
        return;
      }
      setDrawerOpen(false);
      setBanner({
        ok: true,
        text: editingRow ? `Updated code "${code}".` : `Created code "${code}".`,
      });
      await loadCoupons();
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      const res = await deleteAdminCoupon(confirmDelete.id);
      if (!res.ok) {
        setBanner({ ok: false, text: res.error || 'Unable to delete code.' });
      } else {
        setBanner({ ok: true, text: `Deleted code "${confirmDelete.code}".` });
        await loadCoupons();
      }
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <div className="flex flex-col gap-4 border border-[#B8C4DA]/16 bg-[#0D0F15] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono-archive text-[10px] tracking-[0.2em] text-[#9BA4B8] uppercase">
            Live Module · public.coupons &amp; Server Validation RPC
          </p>
          <h1 className="font-display mt-1 text-2xl font-normal tracking-[0.06em] text-[#F5F7FA]">
            Discount &amp; Referral Codes
          </h1>
          <p className="mt-1 text-xs text-[#8B94A6]">
            Create, configure, activate, deactivate, or retire codes without editing code or SQL. Checkout validates every code server-side.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadCoupons()}
            disabled={loading}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 border border-[#343844] px-3.5 text-[11px] tracking-[0.14em] text-[#DCE2EE] uppercase hover:border-[#C8CDD6] disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={schemaMissing}
            onClick={openCreate}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 border border-[#E8EBF0] bg-[#E8EBF0] px-4 text-[11px] font-semibold tracking-[0.14em] text-[#090A0D] uppercase hover:bg-[#1E2534] hover:text-[#FFFFFF] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Plus size={14} strokeWidth={2} />
            <span>Create Code</span>
          </button>
        </div>
      </div>

      {/* Live Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          { label: 'Total Codes', value: metrics.total },
          { label: 'Active Now', value: metrics.active },
          { label: 'Disabled', value: metrics.disabled },
          { label: 'Expired / Used Up', value: metrics.expired },
          { label: 'Total Redemptions', value: metrics.totalUses },
        ].map((stat) => (
          <div key={stat.label} className="border border-[#B8C4DA]/14 bg-[#0D0F15] p-4">
            <p className="font-mono-archive text-[10px] tracking-[0.14em] text-[#8B94A6] uppercase">
              {stat.label}
            </p>
            <p className="mt-2 font-mono-archive text-2xl text-[#F5F7FA] tabular-nums">
              {loading || schemaMissing ? '—' : stat.value}
            </p>
          </div>
        ))}
      </div>

      {schemaMissing && (
        <div className="border border-[#B8C4DA]/28 bg-[#121622] p-5 text-xs leading-relaxed text-[#DCE2EE]">
          <p className="font-mono-archive text-[10.5px] tracking-[0.18em] text-[#F5F7FA] uppercase">
            Migration Required
          </p>
          <p className="mt-1.5">
            The <span className="font-mono-archive">public.coupons</span> and{' '}
            <span className="font-mono-archive">public.coupon_redemptions</span> tables are not installed in this Supabase project yet. Run{' '}
            <span className="font-mono-archive text-[#FFFFFF]">
              supabase/migrations/20261231_admin_upgrade_storage_coupons.sql
            </span>{' '}
            inside <span className="text-[#F5F7FA]">Supabase Dashboard → SQL Editor → New Query</span>, then click Refresh.
          </p>
        </div>
      )}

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

      {/* Search & Status Filter */}
      <div className="grid grid-cols-1 gap-3 border border-[#B8C4DA]/14 bg-[#0D0F15] p-4 sm:grid-cols-12">
        <label className="relative sm:col-span-8">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#7E8799]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search discount code or note…"
            className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] pr-3 pl-9 text-xs text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
          />
        </label>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | AdminCouponComputedStatus)}
          aria-label="Filter by code status"
          className="min-h-[42px] border border-[#343844] bg-[#08090D] px-3 text-xs text-[#ECEEF4] focus:border-[#C8CDD6] focus:outline-none sm:col-span-4"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="scheduled">Scheduled</option>
          <option value="expired">Expired</option>
          <option value="exhausted">Exhausted</option>
          <option value="disabled">Disabled</option>
        </select>
      </div>

      {/* Coupons Table */}
      <section className="border border-[#B8C4DA]/16 bg-[#0D0F15]">
        {loading ? (
          <p className="px-6 py-16 text-center font-mono-archive text-xs tracking-[0.2em] text-[#9BA4B8] uppercase">
            Loading discount codes…
          </p>
        ) : loadError && !schemaMissing ? (
          <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
            <AlertCircle size={20} className="text-[#D692A4]" />
            <p className="text-sm text-[#F5DCE2]">Unable to load discount codes</p>
            <p className="max-w-md text-xs text-[#9BA4B8]">{loadError}</p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Tag size={22} strokeWidth={1.3} className="mx-auto mb-3 text-[#666E80]" />
            <p className="text-sm text-[#DCE2EE]">
              {schemaMissing
                ? 'Run the database migration above to activate discount codes.'
                : rows.length === 0
                  ? 'No discount codes created yet.'
                  : 'No discount codes match your filter.'}
            </p>
            {!schemaMissing && rows.length === 0 && (
              <p className="mt-1.5 text-xs text-[#8B94A6]">
                Click Create Code to add your first custom promo or referral code.
              </p>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#2C313E] font-mono-archive text-[10px] tracking-[0.14em] text-[#8B94A6] uppercase">
                  <th className="px-5 py-3.5 font-normal">Code</th>
                  <th className="px-3 py-3.5 font-normal">Discount</th>
                  <th className="px-3 py-3.5 font-normal">Rules</th>
                  <th className="px-3 py-3.5 font-normal">Usage</th>
                  <th className="px-3 py-3.5 font-normal">Window</th>
                  <th className="px-3 py-3.5 font-normal">Status</th>
                  <th className="px-5 py-3.5 text-right font-normal">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252A36]">
                {filteredRows.map((row) => {
                  const status = getCouponComputedStatus(row);
                  return (
                    <tr key={row.id} className="hover:bg-[#12151E]">
                      <td className="px-5 py-3.5">
                        <p className="font-mono-archive text-sm font-medium tracking-[0.08em] text-[#F5F7FA]">
                          {row.code}
                        </p>
                        {row.description && (
                          <p className="mt-0.5 text-[11px] text-[#7E8799]">{row.description}</p>
                        )}
                      </td>
                      <td className="px-3 py-3.5 font-mono-archive text-[#F5F7FA] tabular-nums">
                        {row.discount_type === 'percentage'
                          ? `${row.discount_value}% OFF`
                          : `${formatPrice(row.discount_value)} OFF`}
                        {row.max_discount_amount !== null && row.discount_type === 'percentage' && (
                          <span className="block text-[10px] text-[#8B94A6]">
                            Cap {formatPrice(row.max_discount_amount)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-[11px] text-[#C8CDD6]">
                        <div>Min: {row.min_order_amount > 0 ? formatPrice(row.min_order_amount) : 'None'}</div>
                        <div className="text-[#8B94A6]">
                          Per customer: {row.per_customer_usage_limit ?? 'Unlimited'}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-mono-archive tabular-nums text-[#DCE2EE]">
                        {row.used_count} / {row.total_usage_limit ?? '∞'}
                      </td>
                      <td className="px-3 py-3.5 text-[11px] text-[#9BA4B8]">
                        <div>From: {formatShortDate(row.starts_at)}</div>
                        <div>Until: {formatShortDate(row.expires_at)}</div>
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`inline-block border px-2 py-0.5 font-mono-archive text-[9.5px] tracking-[0.12em] uppercase ${statusBadgeClasses(status)}`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={togglingId === row.id}
                            onClick={() => void handleToggleActive(row)}
                            title={row.is_active ? 'Deactivate code' : 'Activate code'}
                            aria-label={row.is_active ? `Deactivate ${row.code}` : `Activate ${row.code}`}
                            className={`inline-flex h-8 w-8 cursor-pointer items-center justify-center border transition-colors disabled:opacity-45 ${
                              row.is_active
                                ? 'border-[#B8C4DA]/45 text-[#E6EEFF] hover:border-[#9E465E] hover:text-[#F5DCE2]'
                                : 'border-[#343844] text-[#8B94A6] hover:border-[#E8EBF0] hover:text-[#FFFFFF]'
                            }`}
                          >
                            <Power size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => void openUsageHistory(row)}
                            title="View redemptions"
                            aria-label={`View usage for ${row.code}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#343844] text-[#C8CDD6] hover:border-[#E8EBF0] hover:text-[#FFFFFF]"
                          >
                            <History size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            title="Edit code"
                            aria-label={`Edit ${row.code}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#343844] text-[#C8CDD6] hover:border-[#E8EBF0] hover:text-[#FFFFFF]"
                          >
                            <Pencil size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(row)}
                            title="Delete code"
                            aria-label={`Delete ${row.code}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#343844] text-[#9BA4B8] hover:border-[#9E465E] hover:text-[#F5DCE2]"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Create / Edit Code Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close code editor"
            onClick={() => !saving && setDrawerOpen(false)}
            className="fixed inset-0 bg-black/75"
          />
          <aside className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-[#B8C4DA]/20 bg-[#0B0D12] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#B8C4DA]/14 px-5 py-4 sm:px-6 sm:py-5">
              <div>
                <p className="font-mono-archive text-[10px] tracking-[0.2em] text-[#9BA4B8] uppercase">
                  {editingRow ? 'Edit Code' : 'New Discount Code'}
                </p>
                <h2 className="font-display mt-0.5 text-xl font-normal tracking-[0.05em] text-[#F5F7FA] sm:text-2xl">
                  {editingRow ? editingRow.code : 'Create Code'}
                </h2>
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setDrawerOpen(false)}
                aria-label="Close drawer"
                className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#343844] text-[#C8CDD6] hover:border-[#FFFFFF]"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5 sm:px-6">
                {formError && (
                  <p
                    role="alert"
                    className="border border-[#752F42] bg-[#461C28]/35 px-3.5 py-2.5 text-xs text-[#F5DCE2]"
                  >
                    {formError}
                  </p>
                )}

                <label className="block">
                  <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                    Discount Code *
                  </span>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: normalizeCouponCode(e.target.value) })}
                    placeholder="e.g. NYX10"
                    maxLength={32}
                    className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-sm tracking-[0.1em] text-[#F5F7FA] uppercase placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Discount Type *
                    </span>
                    <select
                      value={form.discount_type}
                      onChange={(e) =>
                        setForm({ ...form, discount_type: e.target.value as AdminCouponDiscountType })
                      }
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 text-xs text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    >
                      <option value="percentage">Percentage (%)</option>
                      <option value="fixed">Fixed Amount (₹)</option>
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Discount Value {form.discount_type === 'percentage' ? '(%)' : '(₹)'} *
                    </span>
                    <input
                      type="number"
                      min={1}
                      max={form.discount_type === 'percentage' ? 100 : undefined}
                      value={form.discount_value}
                      onChange={(e) => setForm({ ...form, discount_value: e.target.value })}
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-sm text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Minimum Order Amount (₹)
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={form.min_order_amount}
                      onChange={(e) => setForm({ ...form, min_order_amount: e.target.value })}
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-sm text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Maximum Discount (₹, Optional)
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={form.max_discount_amount}
                      onChange={(e) => setForm({ ...form, max_discount_amount: e.target.value })}
                      placeholder="No cap"
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-sm text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Total Usage Limit (Optional)
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={form.total_usage_limit}
                      onChange={(e) => setForm({ ...form, total_usage_limit: e.target.value })}
                      placeholder="Unlimited"
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-sm text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Per Customer Usage Limit (Optional)
                    </span>
                    <input
                      type="number"
                      min={1}
                      value={form.per_customer_usage_limit}
                      onChange={(e) => setForm({ ...form, per_customer_usage_limit: e.target.value })}
                      placeholder="Unlimited"
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-sm text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Start Date · {localTimezoneLabel} (Optional)
                    </span>
                    <input
                      type="datetime-local"
                      value={form.starts_at}
                      onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 text-xs text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Expiry Date · {localTimezoneLabel} (Optional)
                    </span>
                    <input
                      type="datetime-local"
                      value={form.expires_at}
                      onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 text-xs text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>
                  <p className="text-[11px] text-[#7E8799] sm:col-span-2">
                    Entered dates use your browser timezone ({localTimezoneLabel}) and are converted to UTC when saved.
                  </p>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                    Internal Note (Optional)
                  </span>
                  <input
                    type="text"
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="Creator campaign or launch promo note"
                    className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 text-xs text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
                  />
                </label>

                <label className="flex cursor-pointer items-center justify-between border border-[#2C313E] bg-[#08090D] px-4 py-3 text-xs">
                  <div>
                    <p className="font-medium text-[#F5F7FA]">Active Status</p>
                    <p className="mt-0.5 text-[11px] text-[#7E8799]">
                      When inactive, checkout rejects this code immediately.
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={form.is_active}
                    onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                    className="h-4 w-4 accent-[#E8EBF0]"
                  />
                </label>

                <p className="border border-[#252A36] bg-[#090B10] px-3.5 py-2.5 text-[11px] leading-relaxed text-[#8B94A6]">
                  Discounts apply to the product subtotal only. The fixed ₹99 per-unit delivery charge remains preserved on every order. Usage counts are updated strictly server-side.
                </p>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#B8C4DA]/14 px-5 py-4 sm:px-6">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setDrawerOpen(false)}
                  className="min-h-[42px] cursor-pointer border border-[#343844] px-5 text-xs tracking-[0.14em] text-[#C8CDD6] uppercase hover:border-[#C8CDD6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] cursor-pointer border border-[#E8EBF0] bg-[#E8EBF0] px-6 text-xs font-semibold tracking-[0.14em] text-[#090A0D] uppercase hover:bg-[#1E2534] hover:text-[#FFFFFF] disabled:opacity-50"
                >
                  {saving ? 'Saving…' : editingRow ? 'Save Code' : 'Create Code'}
                </button>
              </div>
            </form>
          </aside>
        </div>
      )}

      {/* Usage / Redemptions Modal */}
      {usageModalCoupon && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Close usage modal"
            onClick={() => setUsageModalCoupon(null)}
            className="fixed inset-0 bg-black/80"
          />
          <div className="relative z-10 flex max-h-[82vh] w-full max-w-2xl flex-col border border-[#B8C4DA]/20 bg-[#0D0F15] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#2C313E] px-5 py-4">
              <div>
                <p className="font-mono-archive text-[10px] tracking-[0.18em] text-[#9BA4B8] uppercase">
                  Redemption Ledger
                </p>
                <h3 className="font-display mt-0.5 text-xl text-[#F5F7FA]">
                  {usageModalCoupon.code} ({usageModalCoupon.used_count} /{' '}
                  {usageModalCoupon.total_usage_limit ?? '∞'})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setUsageModalCoupon(null)}
                className="flex h-8 w-8 cursor-pointer items-center justify-center border border-[#343844] text-[#C8CDD6]"
              >
                <X size={15} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {loadingRedemptions ? (
                <p className="py-10 text-center text-xs text-[#9BA4B8]">Loading redemptions…</p>
              ) : redemptionsError ? (
                <p className="border border-[#752F42] bg-[#461C28]/35 p-3 text-xs text-[#F5DCE2]">
                  {redemptionsError}
                </p>
              ) : redemptions.length === 0 ? (
                <p className="py-10 text-center text-xs text-[#8B94A6]">
                  No orders have redeemed this code yet.
                </p>
              ) : (
                <ul className="divide-y divide-[#252A36] border border-[#2C313E] bg-[#08090D]">
                  {redemptions.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-center justify-between gap-2 p-3.5 text-xs"
                    >
                      <div>
                        <p className="text-[#F5F7FA]">
                          {entry.customer_email || entry.user_id || 'Customer'}
                        </p>
                        <p className="mt-0.5 font-mono-archive text-[10px] text-[#7E8799]">
                          {formatShortDate(entry.redeemed_at)}
                        </p>
                      </div>
                      <div className="text-right font-mono-archive tabular-nums">
                        <p className="text-[#C6D8FA]">-{formatPrice(entry.discount_amount)}</p>
                        <p className="text-[10px] text-[#8B94A6]">
                          on {formatPrice(entry.subtotal_amount)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <button
            type="button"
            aria-label="Cancel deletion"
            onClick={() => !deleting && setConfirmDelete(null)}
            className="fixed inset-0 bg-black/80"
          />
          <div className="relative z-10 w-full max-w-md border border-[#752F42]/70 bg-[#0D0F15] p-6 shadow-2xl">
            <h3 className="font-display text-xl text-[#F5F7FA]">Delete Discount Code</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A8B2C6]">
              Delete code{' '}
              <span className="font-mono-archive font-medium text-[#F5F7FA]">
                {confirmDelete.code}
              </span>
              ? Codes that already have order redemptions are protected and should be deactivated instead.
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(null)}
                className="min-h-[40px] cursor-pointer border border-[#343844] px-4 text-xs tracking-[0.14em] text-[#C8CDD6] uppercase"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => void handleConfirmDelete()}
                className="min-h-[40px] cursor-pointer border border-[#9E465E] bg-[#461C28] px-5 text-xs font-semibold tracking-[0.14em] text-[#FFFFFF] uppercase hover:bg-[#5E2435] disabled:opacity-50"
              >
                {deleting ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
