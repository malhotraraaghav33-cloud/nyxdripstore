import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  LayoutGrid,
  List,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { SAMPLE_PRODUCTS, formatPrice, getCategoryLabel } from '../../data/inventory';
import {
  ALLOWED_PRODUCT_IMAGE_TYPES,
  MAX_PRODUCT_IMAGE_BYTES,
  PRODUCT_CATEGORIES,
  createAdminProduct,
  deleteAdminProduct,
  deleteProductImageByUrl,
  fetchAllAdminProducts,
  isValidImageUrl,
  slugifyText,
  updateAdminProductFull,
  uploadProductImage,
} from '../../lib/adminService';
import type { AdminProductFullRow, AdminProductPayload } from '../../types/admin';
import type { AccessoryCategoryId } from '../../types/store';

interface FormState {
  id: string;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  category: string;
  price: string;
  original_price: string;
  currency: 'INR' | 'USD';
  stock_quantity: string;
  release_order: string;
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  is_visible: boolean;
  images: string[];
  description: string;
  care: string;
}

const EMPTY_FORM: FormState = {
  id: '',
  slug: '',
  sku: '',
  name: '',
  subtitle: '',
  category: 'necklaces',
  price: '',
  original_price: '',
  currency: 'INR',
  stock_quantity: '0',
  release_order: '0',
  is_featured: false,
  is_best_seller: false,
  is_new_arrival: false,
  is_visible: true,
  images: [],
  description: '',
  care: 'Keep dry and wipe gently with a soft cloth after wear.',
};

function rowToForm(row: AdminProductFullRow): FormState {
  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    subtitle: row.subtitle || '',
    category: row.category,
    price: String(row.price),
    original_price: row.original_price ? String(row.original_price) : '',
    currency: row.currency === 'USD' ? 'USD' : 'INR',
    stock_quantity: String(row.stock_quantity),
    release_order: String(row.release_order ?? 0),
    is_featured: Boolean(row.is_featured),
    is_best_seller: Boolean(row.is_best_seller),
    is_new_arrival: Boolean(row.is_new_arrival),
    is_visible: row.is_visible !== false,
    images: Array.isArray(row.images) ? [...row.images] : [],
    description: row.description || '',
    care: row.care || '',
  };
}

const BUNDLED_FALLBACK_IDS = new Set(SAMPLE_PRODUCTS.filter((p) => p.gallery.length > 0).map((p) => p.id));
const BUNDLED_FALLBACK_SLUGS = new Set(SAMPLE_PRODUCTS.filter((p) => p.gallery.length > 0).map((p) => p.slug));

function generateUniqueSku(slug: string, existingRows: AdminProductFullRow[]): string {
  const existingSkus = new Set(existingRows.map((r) => r.sku.toUpperCase()));
  const base = slug.slice(0, 6).replace(/[^a-z0-9]/gi, '').toUpperCase() || 'ITEM';
  for (let attempt = 0; attempt < 10; attempt += 1) {
    let suffix = '';
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(2);
      crypto.getRandomValues(bytes);
      suffix = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    } else {
      suffix = Math.random().toString(36).slice(2, 6).toUpperCase().padStart(4, '0');
    }
    const candidate = `NYX-${base}-${suffix}`;
    if (!existingSkus.has(candidate)) return candidate;
  }
  return `NYX-${base}-${Date.now().toString(36).slice(-5).toUpperCase()}`;
}

export function AdminProductsPage() {
  const [rows, setRows] = useState<AdminProductFullRow[]>([]);
  const [visibilitySupported, setVisibilitySupported] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ ok: boolean; text: string } | null>(null);

  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in-stock' | 'out-of-stock'>('all');
  const [visibilityFilter, setVisibilityFilter] = useState<'all' | 'visible' | 'hidden'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [uploadingImages, setUploadingImages] = useState(false);
  const [replacingIdx, setReplacingIdx] = useState<number | null>(null);
  const [pendingDeletes, setPendingDeletes] = useState<string[]>([]);
  const [sessionUploadedUrls, setSessionUploadedUrls] = useState<string[]>([]);
  const [imageError, setImageError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<AdminProductFullRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const replaceInputRef = useRef<HTMLInputElement | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    const { data, visibilitySupported: hasVis, error } = await fetchAllAdminProducts();
    setLoading(false);
    setVisibilitySupported(hasVis);
    if (error) {
      setLoadError(error);
      setRows([]);
      return;
    }
    setRows(data);
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const handleCancelDrawer = useCallback(() => {
    if (saving || uploadingImages) return;
    const orphanedUploads = [...sessionUploadedUrls];
    setPendingDeletes([]);
    setSessionUploadedUrls([]);
    setDrawerOpen(false);
    // Clean up newly uploaded files that were never saved; NEVER delete pre-existing DB images on cancel.
    if (orphanedUploads.length > 0) {
      void Promise.allSettled(orphanedUploads.map((url) => deleteProductImageByUrl(url)));
    }
  }, [saving, uploadingImages, sessionUploadedUrls]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving && !uploadingImages) handleCancelDrawer();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerOpen, saving, uploadingImages, handleCancelDrawer]);

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return rows.filter((row) => {
      if (categoryFilter !== 'all' && row.category !== categoryFilter) return false;
      if (stockFilter === 'in-stock' && row.stock_quantity <= 0) return false;
      if (stockFilter === 'out-of-stock' && row.stock_quantity > 0) return false;
      if (visibilityFilter === 'visible' && row.is_visible === false) return false;
      if (visibilityFilter === 'hidden' && row.is_visible !== false) return false;
      if (!q) return true;
      return (
        row.name.toLowerCase().includes(q) ||
        row.sku.toLowerCase().includes(q) ||
        row.id.toLowerCase().includes(q) ||
        row.slug.toLowerCase().includes(q)
      );
    });
  }, [rows, query, categoryFilter, stockFilter, visibilityFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, release_order: String(rows.length + 1) });
    setPendingDeletes([]);
    setSessionUploadedUrls([]);
    setImageUrlInput('');
    setImageError(null);
    setFormError(null);
    setDrawerOpen(true);
  };

  const openEdit = (row: AdminProductFullRow) => {
    setEditingId(row.id);
    setForm(rowToForm(row));
    setPendingDeletes([]);
    setSessionUploadedUrls([]);
    setImageUrlInput('');
    setImageError(null);
    setFormError(null);
    setDrawerOpen(true);
  };

  const hasBundledFallback = useMemo(() => {
    if (!editingId) return false;
    return BUNDLED_FALLBACK_IDS.has(editingId) || BUNDLED_FALLBACK_SLUGS.has(form.slug);
  }, [editingId, form.slug]);

  const validateClientImageFile = (file: File): string | null => {
    if (!ALLOWED_PRODUCT_IMAGE_TYPES[file.type]) {
      return `"${file.name}" is not a supported image. Use JPG, PNG, WebP, or AVIF.`;
    }
    if (file.size <= 0 || file.size > MAX_PRODUCT_IMAGE_BYTES) {
      return `"${file.name}" exceeds the 5 MB limit.`;
    }
    return null;
  };

  const handleUploadFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    setImageError(null);
    for (const f of files) {
      const err = validateClientImageFile(f);
      if (err) {
        setImageError(err);
        return;
      }
    }

    setUploadingImages(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const res = await uploadProductImage(file, form.slug || form.name || form.sku || 'product');
        if (!res.ok || !res.publicUrl) {
          setImageError(res.error || `Failed to upload ${file.name}.`);
          break;
        }
        uploadedUrls.push(res.publicUrl);
      }
      if (uploadedUrls.length > 0) {
        setSessionUploadedUrls((prev) => [...prev, ...uploadedUrls]);
        setForm((prev) => ({ ...prev, images: [...prev.images, ...uploadedUrls] }));
      }
    } finally {
      setUploadingImages(false);
    }
  };

  const handleReplaceFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const targetIdx = replacingIdx;
    e.target.value = '';
    setReplacingIdx(null);
    if (!file || targetIdx === null) return;

    const err = validateClientImageFile(file);
    if (err) {
      setImageError(err);
      return;
    }

    setImageError(null);
    setUploadingImages(true);
    try {
      const previousUrl = form.images[targetIdx];
      const res = await uploadProductImage(file, form.slug || form.name || form.sku || 'product');
      if (!res.ok || !res.publicUrl) {
        setImageError(res.error || 'Failed to upload replacement image.');
        return;
      }
      setSessionUploadedUrls((prev) => [...prev, res.publicUrl!]);
      if (previousUrl) {
        setPendingDeletes((prev) => (prev.includes(previousUrl) ? prev : [...prev, previousUrl]));
      }
      setForm((prev) => {
        const next = [...prev.images];
        next[targetIdx] = res.publicUrl!;
        return { ...prev, images: next };
      });
    } finally {
      setUploadingImages(false);
    }
  };

  const handleAddImageUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (!isValidImageUrl(trimmed)) {
      setImageError('Enter a valid HTTPS image URL (https://...) or safe local path (/assets/...).');
      return;
    }
    if (form.images.includes(trimmed)) {
      setImageError('That image URL is already added.');
      return;
    }
    setImageError(null);
    setForm((prev) => ({ ...prev, images: [...prev.images, trimmed] }));
    setImageUrlInput('');
  };

  const handleMoveImage = (index: number, direction: -1 | 1) => {
    setForm((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.images.length) return prev;
      const next = [...prev.images];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return { ...prev, images: next };
    });
  };

  const handleSetPrimaryImage = (index: number) => {
    if (index === 0) return;
    setForm((prev) => {
      const next = [...prev.images];
      const [moved] = next.splice(index, 1);
      next.unshift(moved);
      return { ...prev, images: next };
    });
  };

  const handleRemoveImage = (index: number) => {
    const targetUrl = form.images[index];
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));
    if (targetUrl) {
      // Defer Storage deletion until Save Product succeeds so Cancel never breaks live links.
      setPendingDeletes((prev) => (prev.includes(targetUrl) ? prev : [...prev, targetUrl]));
    }
  };

  const handleQuickToggleVisibility = async (row: AdminProductFullRow) => {
    if (!visibilitySupported) {
      setBanner({
        ok: false,
        text: 'Run supabase/migrations/20261231_admin_upgrade_storage_coupons.sql to enable storefront visibility toggles.',
      });
      return;
    }
    const nextVisible = row.is_visible === false;
    setTogglingId(row.id);
    setBanner(null);
    const res = await updateAdminProductFull(row.id, { is_visible: nextVisible }, true);
    setTogglingId(null);
    if (!res.ok) {
      setBanner({ ok: false, text: res.error || 'Failed to update product visibility.' });
      return;
    }
    setBanner({
      ok: true,
      text: `${row.name} is now ${nextVisible ? 'visible on the storefront' : 'hidden from the storefront'}.`,
    });
    await loadProducts();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const name = form.name.trim();
    const slug = (form.slug.trim() || slugifyText(name)).toLowerCase();
    const id = (form.id.trim() || `nyx-${slug}`).toLowerCase();
    const sku = (form.sku.trim() || generateUniqueSku(slug, rows)).toUpperCase();
    const price = Number(form.price);
    const originalPrice = form.original_price.trim() ? Number(form.original_price) : null;
    const stockQty = Number(form.stock_quantity);
    const releaseOrder = Number(form.release_order || '0');

    if (name.length < 2) {
      setFormError('Enter a valid product name.');
      return;
    }
    if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
      setFormError('Slug must contain only lowercase letters, numbers, and hyphens.');
      return;
    }
    if (!id || !/^[a-z0-9-_]+$/.test(id)) {
      setFormError('Product ID must contain only lowercase letters, numbers, hyphens, or underscores.');
      return;
    }
    if (!sku) {
      setFormError('Enter a unique SKU.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Selling price must be a valid non-negative number.');
      return;
    }
    if (originalPrice !== null && (!Number.isFinite(originalPrice) || originalPrice < 0)) {
      setFormError('Original price must be a valid non-negative number or blank.');
      return;
    }
    if (!Number.isFinite(stockQty) || stockQty < 0) {
      setFormError('Stock quantity must be 0 or greater.');
      return;
    }

    const invalidImage = form.images.find((u) => !isValidImageUrl(u));
    if (invalidImage) {
      setFormError(`Invalid image URL: "${invalidImage}". Use https:// or a safe local /path.`);
      return;
    }

    const payload: AdminProductPayload = {
      id,
      slug,
      sku,
      name,
      subtitle: form.subtitle.trim(),
      category: form.category,
      price: Math.round(price),
      original_price: originalPrice !== null ? Math.round(originalPrice) : null,
      currency: form.currency,
      stock_quantity: Math.floor(stockQty),
      is_featured: form.is_featured,
      is_best_seller: form.is_best_seller,
      is_new_arrival: form.is_new_arrival,
      is_visible: form.is_visible,
      release_order: Number.isFinite(releaseOrder) ? Math.max(0, Math.floor(releaseOrder)) : 0,
      images: form.images,
      description: form.description.trim(),
      care: form.care.trim(),
    };

    setSaving(true);
    try {
      const res = editingId
        ? await updateAdminProductFull(editingId, payload, visibilitySupported)
        : await createAdminProduct(payload, visibilitySupported);
      if (!res.ok) {
        setFormError(res.error || 'Unable to save product.');
        return;
      }

      // Only execute queued Storage deletions after the DB update succeeds.
      const finalImages = new Set(form.images);
      const urlsToDelete = pendingDeletes.filter((url) => !finalImages.has(url));
      let cleanupErrors = 0;
      for (const oldUrl of urlsToDelete) {
        const del = await deleteProductImageByUrl(oldUrl);
        if (!del.ok && !del.skipped) {
          cleanupErrors += 1;
        }
      }

      setPendingDeletes([]);
      setSessionUploadedUrls([]);
      setDrawerOpen(false);
      setBanner({
        ok: true,
        text: `${
          editingId ? `Updated "${payload.name}"` : `Created "${payload.name}"`
        } in Supabase.${
          cleanupErrors > 0
            ? ` (${cleanupErrors} replaced image file(s) could not be removed from storage.)`
            : ''
        }`,
      });
      await loadProducts();
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    setDeleting(true);
    try {
      const res = await deleteAdminProduct(confirmDelete.id);
      if (!res.ok) {
        setBanner({ ok: false, text: res.error || 'Unable to delete product.' });
      } else {
        for (const imgUrl of confirmDelete.images || []) {
          await deleteProductImageByUrl(imgUrl);
        }
        setBanner({ ok: true, text: `Deleted "${confirmDelete.name}".` });
        await loadProducts();
      }
      setConfirmDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hidden replace input */}
      <input
        ref={replaceInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        onChange={(e) => void handleReplaceFile(e)}
        className="hidden"
      />

      {/* Header Toolbar */}
      <div className="flex flex-col gap-4 border border-[#B8C4DA]/16 bg-[#0D0F15] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono-archive text-[10px] tracking-[0.2em] text-[#9BA4B8] uppercase">
            Live Module · public.products &amp; Storage
          </p>
          <h1 className="font-display mt-1 text-2xl font-normal tracking-[0.06em] text-[#F5F7FA]">
            Products Management
          </h1>
          <p className="mt-1 text-xs text-[#8B94A6]">
            Add, edit, price, reorder images, control visibility, and delete catalog items. Raw stock stays admin-only.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex border border-[#343844] bg-[#08090D]">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Card grid view"
              className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[#E8EBF0] text-[#090A0D]'
                  : 'text-[#9BA4B8] hover:text-[#F5F7FA]'
              }`}
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              className={`inline-flex h-10 w-10 cursor-pointer items-center justify-center border-l border-[#343844] transition-colors ${
                viewMode === 'table'
                  ? 'bg-[#E8EBF0] text-[#090A0D]'
                  : 'text-[#9BA4B8] hover:text-[#F5F7FA]'
              }`}
            >
              <List size={14} />
            </button>
          </div>
          <button
            type="button"
            onClick={() => void loadProducts()}
            disabled={loading}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 border border-[#343844] px-3.5 text-[11px] tracking-[0.14em] text-[#DCE2EE] uppercase transition-colors hover:border-[#C8CDD6] disabled:opacity-50"
          >
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 border border-[#E8EBF0] bg-[#E8EBF0] px-4 text-[11px] font-semibold tracking-[0.14em] text-[#090A0D] uppercase transition-colors hover:bg-[#1E2534] hover:text-[#FFFFFF]"
          >
            <Plus size={14} strokeWidth={2} />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Pre-migration Notice (only shown when DB lacks is_visible column) */}
      {!loading && !loadError && !visibilitySupported && (
        <div className="border border-[#B8C4DA]/25 bg-[#121622] px-4 py-3 text-xs text-[#DCE2EE]">
          Visibility column and <span className="font-mono-archive">product-images</span> bucket require running{' '}
          <span className="font-mono-archive text-[#F5F7FA]">
            supabase/migrations/20261231_admin_upgrade_storage_coupons.sql
          </span>{' '}
          in Supabase SQL Editor. All other product fields remain fully operational.
        </div>
      )}

      {/* Feedback Banner */}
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
            aria-label="Dismiss message"
            className="cursor-pointer opacity-75 hover:opacity-100"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 border border-[#B8C4DA]/14 bg-[#0D0F15] p-4 sm:grid-cols-12">
        <label className="relative sm:col-span-5">
          <Search
            size={14}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#7E8799]"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, SKU, slug, or ID…"
            aria-label="Search products"
            className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] pr-3.5 pl-9 text-xs text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
          />
        </label>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by category"
          className="min-h-[42px] border border-[#343844] bg-[#08090D] px-3 text-xs text-[#ECEEF4] focus:border-[#C8CDD6] focus:outline-none sm:col-span-3"
        >
          <option value="all">All Categories</option>
          {PRODUCT_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {getCategoryLabel(cat as AccessoryCategoryId)}
            </option>
          ))}
        </select>
        <select
          value={stockFilter}
          onChange={(e) => setStockFilter(e.target.value as 'all' | 'in-stock' | 'out-of-stock')}
          aria-label="Filter by availability"
          className="min-h-[42px] border border-[#343844] bg-[#08090D] px-3 text-xs text-[#ECEEF4] focus:border-[#C8CDD6] focus:outline-none sm:col-span-2"
        >
          <option value="all">All Stock</option>
          <option value="in-stock">In Stock</option>
          <option value="out-of-stock">Out of Stock</option>
        </select>
        <select
          value={visibilityFilter}
          onChange={(e) => setVisibilityFilter(e.target.value as 'all' | 'visible' | 'hidden')}
          aria-label="Filter by visibility"
          className="min-h-[42px] border border-[#343844] bg-[#08090D] px-3 text-xs text-[#ECEEF4] focus:border-[#C8CDD6] focus:outline-none sm:col-span-2"
        >
          <option value="all">All Visibility</option>
          <option value="visible">Visible</option>
          <option value="hidden">Hidden</option>
        </select>
      </div>

      {/* Product Listing */}
      <section className={viewMode === 'table' ? 'border border-[#B8C4DA]/16 bg-[#0D0F15]' : ''}>
        {loading ? (
          <div className="border border-[#B8C4DA]/16 bg-[#0D0F15] px-6 py-16 text-center">
            <p className="font-mono-archive text-xs tracking-[0.2em] text-[#9BA4B8] uppercase">
              Loading products from Supabase…
            </p>
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center justify-center gap-3 border border-[#B8C4DA]/16 bg-[#0D0F15] px-6 py-14 text-center">
            <AlertCircle size={20} className="text-[#D692A4]" />
            <p className="text-sm text-[#F5DCE2]">Unable to load products</p>
            <p className="max-w-md text-xs text-[#9BA4B8]">{loadError}</p>
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="border border-[#B8C4DA]/16 bg-[#0D0F15] px-6 py-14 text-center">
            <p className="text-sm text-[#DCE2EE]">
              {rows.length === 0
                ? 'No products found in public.products.'
                : 'No products match the current filters.'}
            </p>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredRows.map((row) => {
              const primaryImage = row.images?.[0] || '';
              const isVisible = row.is_visible !== false;
              const isOut = row.stock_quantity <= 0;
              const isLow = row.stock_quantity > 0 && row.stock_quantity <= 2;

              return (
                <article
                  key={row.id}
                  className={`flex flex-col border bg-[#0D0F15] transition-colors ${
                    isVisible ? 'border-[#B8C4DA]/16 hover:border-[#C8CDD6]/40' : 'border-[#752F42]/50 opacity-85'
                  }`}
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-[#252A36] bg-[#07080B]">
                    {primaryImage ? (
                      <img
                        src={primaryImage}
                        alt={row.name}
                        loading="lazy"
                        className="h-full w-full object-contain p-2"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-[#5D6678]">
                        <ImagePlus size={20} strokeWidth={1.4} />
                        <span className="font-mono-archive text-[9.5px] uppercase tracking-[0.14em]">
                          No Image
                        </span>
                      </div>
                    )}
                    <div className="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
                      {!isVisible && (
                        <span className="border border-[#9E465E] bg-[#090A0D]/90 px-2 py-0.5 font-mono-archive text-[9px] text-[#F5DCE2] uppercase">
                          Hidden
                        </span>
                      )}
                      {row.images.length > 1 && (
                        <span className="border border-[#B8C4DA]/30 bg-[#090A0D]/90 px-1.5 py-0.5 font-mono-archive text-[9px] text-[#DCE2EE]">
                          {row.images.length} imgs
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-mono-archive text-[10px] text-[#8B94A6] uppercase">
                        {row.sku} · {getCategoryLabel(row.category as AccessoryCategoryId)}
                      </p>
                      <span
                        className={`shrink-0 font-mono-archive text-[10px] tabular-nums uppercase ${
                          isOut ? 'text-[#D692A4]' : isLow ? 'text-[#E6C98F]' : 'text-[#C6D8FA]'
                        }`}
                      >
                        {isOut ? 'OUT' : `${row.stock_quantity} qty`}
                      </span>
                    </div>

                    <h3 className="mt-1.5 line-clamp-2 text-sm font-medium text-[#F5F7FA]">
                      {row.name}
                    </h3>

                    <div className="mt-2 flex items-baseline gap-2 font-mono-archive tabular-nums">
                      <span className="text-base text-[#F5F7FA]">{formatPrice(row.price)}</span>
                      {row.original_price && row.original_price > row.price && (
                        <span className="text-[11px] text-[#7E8799] line-through">
                          {formatPrice(row.original_price)}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5 font-mono-archive text-[9px] uppercase">
                      {row.is_featured && (
                        <span className="border border-[#B8C4DA]/30 px-1.5 py-0.5 text-[#DCE2EE]">
                          Featured
                        </span>
                      )}
                      {row.is_best_seller && (
                        <span className="border border-[#C8CDD6]/40 bg-[#1B1F2B] px-1.5 py-0.5 text-[#F5F7FA]">
                          Best Seller
                        </span>
                      )}
                      {row.is_new_arrival && (
                        <span className="border border-[#752F42]/55 bg-[#2A141B] px-1.5 py-0.5 text-[#E8C2CC]">
                          New
                        </span>
                      )}
                    </div>

                    <div className="mt-auto pt-4">
                      <div className="flex items-center gap-2 border-t border-[#252A36] pt-3.5">
                      <button
                        type="button"
                        onClick={() => openEdit(row)}
                        className="inline-flex min-h-[34px] flex-1 cursor-pointer items-center justify-center gap-1.5 border border-[#343844] text-[10.5px] tracking-[0.12em] text-[#DCE2EE] uppercase transition-colors hover:border-[#E8EBF0] hover:text-[#FFFFFF]"
                      >
                        <Pencil size={12} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        disabled={togglingId === row.id}
                        onClick={() => void handleQuickToggleVisibility(row)}
                        title={isVisible ? 'Hide from storefront' : 'Show on storefront'}
                        aria-label={isVisible ? `Hide ${row.name}` : `Show ${row.name}`}
                        className="inline-flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center border border-[#343844] text-[#9BA4B8] transition-colors hover:border-[#C8CDD6] hover:text-[#FFFFFF] disabled:opacity-45"
                      >
                        {isVisible ? <Eye size={13} /> : <EyeOff size={13} />}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(row)}
                        aria-label={`Delete ${row.name}`}
                        className="inline-flex h-[34px] w-[34px] shrink-0 cursor-pointer items-center justify-center border border-[#343844] text-[#9BA4B8] transition-colors hover:border-[#9E465E] hover:text-[#F5DCE2]"
                      >
                        <Trash2 size={13} />
                      </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#2C313E] font-mono-archive text-[10px] tracking-[0.14em] text-[#8B94A6] uppercase">
                  <th className="px-5 py-3.5 font-normal">Product</th>
                  <th className="px-3 py-3.5 font-normal">SKU</th>
                  <th className="px-3 py-3.5 font-normal">Category</th>
                  <th className="px-3 py-3.5 font-normal">Price</th>
                  <th className="px-3 py-3.5 font-normal">Stock</th>
                  <th className="px-3 py-3.5 font-normal">Visibility</th>
                  <th className="px-3 py-3.5 font-normal">Flags</th>
                  <th className="px-5 py-3.5 text-right font-normal">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#252A36]">
                {filteredRows.map((row) => {
                  const thumb = row.images?.[0] || '';
                  const isVisible = row.is_visible !== false;
                  return (
                    <tr key={row.id} className="hover:bg-[#12151E]">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="aspect-[4/3] w-12 shrink-0 overflow-hidden border border-[#2C313E] bg-[#07080B]">
                            {thumb ? (
                              <img
                                src={thumb}
                                alt={row.name}
                                loading="lazy"
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center text-[#5D6678]">
                                <ImagePlus size={12} />
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium text-[#F5F7FA]">{row.name}</p>
                            <p className="mt-0.5 font-mono-archive text-[10.5px] text-[#7E8799]">
                              {row.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-mono-archive text-[#9BA4B8]">{row.sku}</td>
                      <td className="px-3 py-3.5 text-[#C8CDD6]">
                        {getCategoryLabel(row.category as AccessoryCategoryId)}
                      </td>
                      <td className="px-3 py-3.5 font-mono-archive text-[#F5F7FA] tabular-nums">
                        {formatPrice(row.price)}
                        {row.original_price && row.original_price > row.price && (
                          <span className="ml-1.5 text-[10px] text-[#7E8799] line-through">
                            {formatPrice(row.original_price)}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3.5">
                        <span
                          className={`font-mono-archive text-[10.5px] tabular-nums ${
                            row.stock_quantity > 0 ? 'text-[#DCE2EE]' : 'text-[#D692A4]'
                          }`}
                        >
                          {row.stock_quantity} · {row.stock_quantity > 0 ? 'IN' : 'OUT'}
                        </span>
                      </td>
                      <td className="px-3 py-3.5">
                        <button
                          type="button"
                          disabled={togglingId === row.id}
                          onClick={() => void handleQuickToggleVisibility(row)}
                          className={`inline-flex cursor-pointer items-center gap-1.5 border px-2 py-1 font-mono-archive text-[9.5px] uppercase transition-colors disabled:opacity-45 ${
                            isVisible
                              ? 'border-[#B8C4DA]/30 text-[#DCE2EE] hover:border-[#FFFFFF]'
                              : 'border-[#752F42]/70 bg-[#2A141B] text-[#E8C2CC]'
                          }`}
                        >
                          {isVisible ? <Eye size={11} /> : <EyeOff size={11} />}
                          <span>{isVisible ? 'Visible' : 'Hidden'}</span>
                        </button>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="flex flex-wrap gap-1.5 font-mono-archive text-[9.5px] uppercase">
                          {row.is_featured && (
                            <span className="border border-[#B8C4DA]/30 px-1.5 py-0.5 text-[#DCE2EE]">
                              Featured
                            </span>
                          )}
                          {row.is_best_seller && (
                            <span className="border border-[#C8CDD6]/40 bg-[#1B1F2B] px-1.5 py-0.5 text-[#F5F7FA]">
                              Best
                            </span>
                          )}
                          {row.is_new_arrival && (
                            <span className="border border-[#752F42]/55 bg-[#2A141B] px-1.5 py-0.5 text-[#E8C2CC]">
                              New
                            </span>
                          )}
                          {!row.is_featured && !row.is_best_seller && !row.is_new_arrival && (
                            <span className="text-[#666E80]">—</span>
                          )}
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(row)}
                            aria-label={`Edit ${row.name}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#343844] text-[#C8CDD6] transition-colors hover:border-[#E8EBF0] hover:text-[#FFFFFF]"
                          >
                            <Pencil size={13} strokeWidth={1.6} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete(row)}
                            aria-label={`Delete ${row.name}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center border border-[#343844] text-[#9BA4B8] transition-colors hover:border-[#9E465E] hover:text-[#F5DCE2]"
                          >
                            <Trash2 size={13} strokeWidth={1.6} />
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

      {/* Create / Edit Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button
            type="button"
            aria-label="Close product editor"
            onClick={handleCancelDrawer}
            className="fixed inset-0 bg-black/75"
          />
          <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-[#B8C4DA]/20 bg-[#0B0D12] shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#B8C4DA]/14 px-5 py-4 sm:px-6 sm:py-5">
              <div>
                <p className="font-mono-archive text-[10px] tracking-[0.2em] text-[#9BA4B8] uppercase">
                  {editingId ? 'Edit Product' : 'New Product'}
                </p>
                <h2 className="font-display mt-0.5 text-xl font-normal tracking-[0.05em] text-[#F5F7FA] sm:text-2xl">
                  {editingId ? form.name || editingId : 'Add Catalog Entry'}
                </h2>
              </div>
              <button
                type="button"
                disabled={saving || uploadingImages}
                onClick={handleCancelDrawer}
                aria-label="Close drawer"
                className="flex h-9 w-9 cursor-pointer items-center justify-center border border-[#343844] text-[#C8CDD6] hover:border-[#FFFFFF]"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
              <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
                {formError && (
                  <p
                    role="alert"
                    className="border border-[#752F42] bg-[#461C28]/35 px-3.5 py-2.5 text-xs text-[#F5DCE2]"
                  >
                    {formError}
                  </p>
                )}

                {/* Product Image Manager */}
                <section className="space-y-3 border border-[#2C313E] bg-[#090B10] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-[10.5px] tracking-[0.16em] text-[#DCE2EE] uppercase">
                        Product Images
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#7E8799]">
                        First image is the main storefront photo. JPG, PNG, WebP, or AVIF up to 5 MB.
                      </p>
                    </div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={(e) => void handleUploadFiles(e)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingImages}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex min-h-[36px] cursor-pointer items-center gap-2 border border-[#E8EBF0] bg-[#E8EBF0] px-3.5 text-[10.5px] font-semibold tracking-[0.12em] text-[#090A0D] uppercase hover:bg-[#1E2534] hover:text-[#FFFFFF] disabled:opacity-50"
                    >
                      {uploadingImages ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Upload size={13} />
                      )}
                      <span>{uploadingImages ? 'Uploading…' : 'Upload Photos'}</span>
                    </button>
                  </div>

                  {imageError && (
                    <p
                      role="alert"
                      className="border border-[#752F42] bg-[#461C28]/30 px-3 py-2 text-[11px] text-[#F5DCE2]"
                    >
                      {imageError}
                    </p>
                  )}

                  {form.images.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {form.images.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className="group relative border border-[#2C313E] bg-[#06070A]"
                        >
                          <div className="relative aspect-[4/3] w-full overflow-hidden">
                            <img
                              src={url}
                              alt={`Product preview ${idx + 1}`}
                              className="h-full w-full object-contain p-1.5"
                            />
                            {idx === 0 && (
                              <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-1 border border-[#C8CDD6]/50 bg-[#090A0D]/90 px-1.5 py-0.5 font-mono-archive text-[8.5px] text-[#F5F7FA] uppercase">
                                <Star size={8} fill="currentColor" />
                                Main
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-1 border-t border-[#252A36] p-1.5">
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => handleMoveImage(idx, -1)}
                                title="Move left"
                                aria-label="Move image left"
                                className="flex h-6 w-6 cursor-pointer items-center justify-center border border-[#343844] text-[#C8CDD6] hover:border-[#FFFFFF] disabled:opacity-30"
                              >
                                <ArrowLeft size={11} />
                              </button>
                              <button
                                type="button"
                                disabled={idx === form.images.length - 1}
                                onClick={() => handleMoveImage(idx, 1)}
                                title="Move right"
                                aria-label="Move image right"
                                className="flex h-6 w-6 cursor-pointer items-center justify-center border border-[#343844] text-[#C8CDD6] hover:border-[#FFFFFF] disabled:opacity-30"
                              >
                                <ArrowRight size={11} />
                              </button>
                              {idx > 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleSetPrimaryImage(idx)}
                                  title="Set as main image"
                                  className="h-6 cursor-pointer border border-[#343844] px-1.5 font-mono-archive text-[8.5px] text-[#C8CDD6] uppercase hover:border-[#FFFFFF]"
                                >
                                  Main
                                </button>
                              )}
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={uploadingImages}
                                onClick={() => {
                                  setReplacingIdx(idx);
                                  replaceInputRef.current?.click();
                                }}
                                title="Replace image"
                                aria-label="Replace image"
                                className="flex h-6 w-6 cursor-pointer items-center justify-center border border-[#343844] text-[#C8CDD6] hover:border-[#FFFFFF] disabled:opacity-35"
                              >
                                <RefreshCw size={10} />
                              </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveImage(idx)}
                                  title="Delete image"
                                  aria-label="Delete image"
                                  className="flex h-6 w-6 cursor-pointer items-center justify-center border border-[#343844] text-[#9BA4B8] hover:border-[#9E465E] hover:text-[#F5DCE2]"
                                >
                                  <Trash2 size={10} />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-1.5 border border-dashed border-[#343844] px-4 py-6 text-center text-xs text-[#7E8799]">
                        <p>No custom images saved in Supabase yet. Upload photos directly or paste an HTTPS/local image URL below.</p>
                        {hasBundledFallback && (
                          <p className="text-[11px] text-[#B8C4DA]">
                            This existing product currently displays bundled fallback studio images on the storefront until custom photos are uploaded and saved.
                          </p>
                        )}
                      </div>
                    )}
                    {pendingDeletes.length > 0 && (
                      <p className="border border-[#2C313E] bg-[#0B0D12] px-3 py-2 text-[11px] text-[#9BA4B8]">
                        {pendingDeletes.length} removed/replaced image file(s) will be deleted from storage only after you click Save Product. Cancel discards this queue.
                      </p>
                    )}

                  {/* Add additional image URL */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddImageUrl();
                        }
                      }}
                      placeholder="Add image URL (https://... or /assets/...)"
                      className="min-h-[38px] flex-1 border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-[11px] text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="min-h-[38px] shrink-0 cursor-pointer border border-[#343844] px-3.5 text-[10.5px] tracking-[0.12em] text-[#DCE2EE] uppercase hover:border-[#C8CDD6]"
                    >
                      Add URL
                    </button>
                  </div>
                </section>

                {/* Core Fields */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block sm:col-span-2">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Product Name *
                    </span>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => {
                        const nextName = e.target.value;
                        const nextSlug = slugifyText(nextName);
                        setForm((prev) => ({
                          ...prev,
                          name: nextName,
                          slug: editingId ? prev.slug : nextSlug,
                          id: editingId ? prev.id : nextSlug ? `nyx-${nextSlug}` : '',
                        }));
                      }}
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 text-sm text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Selling Price (₹) *
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={form.price}
                      onChange={(e) => setForm({ ...form, price: e.target.value })}
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-sm text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Original / MRP Price (₹)
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={form.original_price}
                      onChange={(e) => setForm({ ...form, original_price: e.target.value })}
                      placeholder="Optional"
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-sm text-[#F5F7FA] placeholder:text-[#666E80] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Category *
                    </span>
                    <select
                      value={form.category}
                      onChange={(e) => setForm({ ...form, category: e.target.value })}
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 text-xs text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    >
                      {PRODUCT_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {getCategoryLabel(cat as AccessoryCategoryId)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <div className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Stock Quantity *
                    </span>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={0}
                        value={form.stock_quantity}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (v !== '' && Number(v) < 0) return;
                          setForm({ ...form, stock_quantity: v });
                        }}
                        className="min-h-[42px] flex-1 border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-sm text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setForm({ ...form, stock_quantity: '0' })}
                        className="min-h-[42px] shrink-0 cursor-pointer border border-[#343844] px-3 font-mono-archive text-[10px] text-[#D692A4] uppercase hover:border-[#9E465E]"
                      >
                        Out of Stock
                      </button>
                    </div>
                  </div>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      SKU *
                    </span>
                    <input
                      type="text"
                      value={form.sku}
                      onChange={(e) => setForm({ ...form, sku: e.target.value })}
                      placeholder="NYX-N10"
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-xs text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Release Order
                    </span>
                    <input
                      type="number"
                      min={0}
                      value={form.release_order}
                      onChange={(e) => setForm({ ...form, release_order: e.target.value })}
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-sm text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Product ID *
                    </span>
                    <input
                      type="text"
                      disabled={Boolean(editingId)}
                      value={form.id}
                      onChange={(e) => setForm({ ...form, id: e.target.value })}
                      placeholder="nyx-necklace-example"
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-xs text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none disabled:opacity-55"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Slug *
                    </span>
                    <input
                      type="text"
                      value={form.slug}
                      onChange={(e) => setForm({ ...form, slug: e.target.value })}
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 font-mono-archive text-xs text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                    Product Description
                  </span>
                  <textarea
                    rows={3}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    className="w-full border border-[#343844] bg-[#08090D] p-3 text-sm text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                  />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Subtitle (Optional)
                    </span>
                    <input
                      type="text"
                      value={form.subtitle}
                      onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 text-sm text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[10.5px] tracking-[0.14em] text-[#9BA4B8] uppercase">
                      Care Instructions
                    </span>
                    <input
                      type="text"
                      value={form.care}
                      onChange={(e) => setForm({ ...form, care: e.target.value })}
                      className="min-h-[42px] w-full border border-[#343844] bg-[#08090D] px-3 text-sm text-[#F5F7FA] focus:border-[#C8CDD6] focus:outline-none"
                    />
                  </label>
                </div>

                {/* Visibility & Collection Toggles */}
                <div className="grid grid-cols-2 gap-3 border-t border-[#252A36] pt-4 text-xs text-[#DCE2EE] sm:grid-cols-4">
                  <label className="inline-flex cursor-pointer items-center gap-2 border border-[#2C313E] bg-[#08090D] px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={form.is_featured}
                      onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
                      className="accent-[#E8EBF0]"
                    />
                    <span>Featured</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 border border-[#2C313E] bg-[#08090D] px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={form.is_best_seller}
                      onChange={(e) => setForm({ ...form, is_best_seller: e.target.checked })}
                      className="accent-[#E8EBF0]"
                    />
                    <span>Bestseller</span>
                  </label>
                  <label className="inline-flex cursor-pointer items-center gap-2 border border-[#2C313E] bg-[#08090D] px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={form.is_new_arrival}
                      onChange={(e) => setForm({ ...form, is_new_arrival: e.target.checked })}
                      className="accent-[#E8EBF0]"
                    />
                    <span>New Arrival</span>
                  </label>
                  <label
                    className={`inline-flex cursor-pointer items-center gap-2 border px-3 py-2.5 ${
                      form.is_visible
                        ? 'border-[#B8C4DA]/35 bg-[#121622] text-[#F5F7FA]'
                        : 'border-[#752F42]/70 bg-[#2A141B] text-[#E8C2CC]'
                    } ${!visibilitySupported ? 'opacity-55' : ''}`}
                  >
                    <input
                      type="checkbox"
                      disabled={!visibilitySupported}
                      checked={form.is_visible}
                      onChange={(e) => setForm({ ...form, is_visible: e.target.checked })}
                      className="accent-[#E8EBF0]"
                    />
                    <span>{form.is_visible ? 'Visible' : 'Hidden'}</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 border-t border-[#B8C4DA]/14 px-5 py-4 sm:px-6">
                <button
                  type="button"
                  disabled={saving || uploadingImages}
                  onClick={handleCancelDrawer}
                  className="min-h-[42px] cursor-pointer border border-[#343844] px-5 text-xs tracking-[0.14em] text-[#C8CDD6] uppercase hover:border-[#C8CDD6]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingImages}
                  className="min-h-[42px] cursor-pointer border border-[#E8EBF0] bg-[#E8EBF0] px-6 text-xs font-semibold tracking-[0.14em] text-[#090A0D] uppercase hover:bg-[#1E2534] hover:text-[#FFFFFF] disabled:opacity-50"
                >
                  {saving ? 'Saving…' : 'Save Product'}
                </button>
              </div>
            </form>
          </aside>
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
            <h3 className="font-display text-xl text-[#F5F7FA]">Delete Product</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#A8B2C6]">
              Permanently delete{' '}
              <span className="font-medium text-[#F5F7FA]">{confirmDelete.name}</span> (
              <span className="font-mono-archive">{confirmDelete.sku}</span>) from{' '}
              <span className="font-mono-archive">public.products</span>? Existing orders retain
              their item snapshot.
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
