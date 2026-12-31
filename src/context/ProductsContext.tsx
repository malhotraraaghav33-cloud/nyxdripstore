import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { SAMPLE_PRODUCTS } from '../data/inventory';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { AccessoryCategoryId, AdminProductRow, Product } from '../types/store';

interface PublicProductRow {
  id: string;
  slug: string;
  sku: string;
  name: string;
  subtitle: string | null;
  category: Exclude<AccessoryCategoryId, 'all'>;
  price: number;
  original_price: number | null;
  currency: 'INR' | 'USD';
  in_stock: boolean;
  is_featured: boolean;
  is_best_seller: boolean;
  is_new_arrival: boolean;
  release_order: number;
  images: unknown;
  description: string | null;
  care: string | null;
}

const VALID_CATEGORIES = new Set<Exclude<AccessoryCategoryId, 'all'>>([
  'necklaces',
  'cross-pendants',
  'bracelets',
  'rings',
  'earrings',
  'glasses',
  'wallets',
  'caps',
  'other-accessories',
]);

const LOCAL_PRODUCT_BY_ID = new Map(SAMPLE_PRODUCTS.map((p) => [p.id, p]));
const LOCAL_PRODUCT_BY_SLUG = new Map(SAMPLE_PRODUCTS.map((p) => [p.slug, p]));

function safeImageUrls(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.filter((item): item is string => {
    if (typeof item !== 'string') return false;
    const trimmed = item.trim();
    if (!trimmed) return false;
    if (trimmed.startsWith('/')) {
      return !trimmed.startsWith('//') && !trimmed.startsWith('/\\');
    }
    try {
      return new URL(trimmed).protocol === 'https:';
    } catch {
      return false;
    }
  });
}

function mapRowToProduct(row: PublicProductRow): Product {
  const localMatch =
    LOCAL_PRODUCT_BY_ID.get(row.id) || LOCAL_PRODUCT_BY_SLUG.get(row.slug);
  const category = VALID_CATEGORIES.has(row.category)
    ? row.category
    : localMatch?.category || 'other-accessories';

  const dbImages = safeImageUrls(row.images);
  const useDbImages = dbImages.length > 0;
  const hasLocalGallery = Boolean(!useDbImages && localMatch && localMatch.gallery.length > 0);
  const primaryImage = useDbImages ? dbImages[0] : localMatch?.image || '';
  const thumbnail = useDbImages ? dbImages[0] : localMatch?.thumbnail || primaryImage;
  const gallery = hasLocalGallery
    ? localMatch!.gallery
    : dbImages.map((url, idx) => ({
        id: `img-${idx + 1}`,
        label: row.name,
        image: url,
        thumbnail: url,
        fullImage: url,
        surface: 'dark' as const,
        fit: 'contain' as const,
        objectPosition: '50% 50%',
      }));

  const computedInStock = Boolean(row.in_stock);

  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    subtitle: row.subtitle ?? localMatch?.subtitle ?? '',
    category,
    price: Number(row.price),
    originalPrice:
      typeof row.original_price === 'number' && row.original_price > Number(row.price)
        ? row.original_price
        : undefined,
    currency: row.currency === 'USD' ? 'USD' : 'INR',
    inStock: computedInStock,
    // Public catalog NEVER receives raw stock_quantity from Supabase.
    // Use safe boolean availability for UI and neutral cap for cart quantity steppers.
    sampleStock: computedInStock ? 10 : 0,
    isFeatured: Boolean(row.is_featured),
    isBestSeller: Boolean(row.is_best_seller),
    isNewArrival: Boolean(row.is_new_arrival),
    releaseOrder: Number(row.release_order) || localMatch?.releaseOrder || 0,
    image: primaryImage,
    thumbnail,
    imagePosition: localMatch?.imagePosition || '50% 50%',
    gallery,
    variants: localMatch?.variants?.length ? localMatch.variants : ['One Size'],
    description: row.description || localMatch?.description || `${row.name} from the NYXDRIPSTORE collection.`,
    materials: localMatch?.materials || [],
    care: row.care || localMatch?.care || 'Keep dry and wipe gently with a soft cloth after wear.',
    origin: localMatch?.origin || 'NYXDRIPSTORE Collection',
    sampleLabel: localMatch?.sampleLabel || 'Collection',
  };
}

function deduplicateProducts(list: Product[]): Product[] {
  const seenIds = new Set<string>();
  const seenSlugs = new Set<string>();
  const out: Product[] = [];
  for (const item of list) {
    if (seenIds.has(item.id) || seenSlugs.has(item.slug)) continue;
    seenIds.add(item.id);
    seenSlugs.add(item.slug);
    out.push(item);
  }
  return out;
}

export function isProductInStock(product: Product): boolean {
  if (typeof product.inStock === 'boolean') return product.inStock;
  return product.sampleStock > 0;
}

interface ProductsContextValue {
  products: Product[];
  loading: boolean;
  source: 'supabase' | 'local-fallback';
  error: string | null;
  refreshProducts: () => Promise<void>;
  getProductById: (id: string) => Product | undefined;
  getRelatedProducts: (product: Product, limit?: number) => Product[];
  fetchAdminProducts: () => Promise<{ data: AdminProductRow[]; error: string | null }>;
  updateAdminProduct: (
    id: string,
    updates: { price: number; stock_quantity: number; name?: string; description?: string },
  ) => Promise<{ ok: boolean; error: string | null }>;
}

const ProductsContext = createContext<ProductsContextValue | null>(null);

const FALLBACK_PRODUCTS: Product[] = SAMPLE_PRODUCTS.map((p) => ({
  ...p,
  inStock: p.sampleStock > 0,
}));

export function ProductsProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>(FALLBACK_PRODUCTS);
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [source, setSource] = useState<'supabase' | 'local-fallback'>('local-fallback');
  const [error, setError] = useState<string | null>(null);

  const refreshProducts = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) {
      setProducts(FALLBACK_PRODUCTS);
      setSource('local-fallback');
      setError('Supabase environment variables are not configured.');
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const { data, error: queryError } = await supabase
        .from('public_products')
        .select(
          'id, slug, sku, name, subtitle, category, price, original_price, currency, in_stock, is_featured, is_best_seller, is_new_arrival, release_order, images, description, care',
        )
        .order('release_order', { ascending: true });

      if (queryError) {
        setProducts(FALLBACK_PRODUCTS);
        setSource('local-fallback');
        setError(queryError.message);
        return;
      }

      if (!data || data.length === 0) {
        setProducts(FALLBACK_PRODUCTS);
        setSource('local-fallback');
        setError('Connected to Supabase, but no products have been seeded yet.');
        return;
      }

      const mapped = deduplicateProducts((data as PublicProductRow[]).map(mapRowToProduct));
      setProducts(mapped);
      setSource('supabase');
      setError(null);
    } catch (err) {
      setProducts(FALLBACK_PRODUCTS);
      setSource('local-fallback');
      setError(err instanceof Error ? err.message : 'Unable to reach Supabase.');
    } finally {
      setLoading(false);
    }
  }, []);

  const initialFetchDoneRef = useRef(false);

  useEffect(() => {
    if (initialFetchDoneRef.current) return;
    initialFetchDoneRef.current = true;
    void refreshProducts();
  }, [refreshProducts]);

  const getProductById = useCallback(
    (id: string) => products.find((p) => p.id === id),
    [products],
  );

  const getRelatedProducts = useCallback(
    (product: Product, limit = 3) =>
      products
        .filter((p) => p.id !== product.id)
        .sort((a, b) => {
          const sameCatA = a.category === product.category ? 1 : 0;
          const sameCatB = b.category === product.category ? 1 : 0;
          if (sameCatA !== sameCatB) return sameCatB - sameCatA;
          return (isProductInStock(b) ? 1 : 0) - (isProductInStock(a) ? 1 : 0);
        })
        .slice(0, limit),
    [products],
  );

  const fetchAdminProducts = useCallback(async (): Promise<{
    data: AdminProductRow[];
    error: string | null;
  }> => {
    if (!supabase || !isSupabaseConfigured) {
      return { data: [], error: 'Supabase is not configured.' };
    }
    const { data, error: queryError } = await supabase
      .from('products')
      .select(
        'id, slug, sku, name, subtitle, category, price, original_price, currency, stock_quantity, in_stock, is_featured, is_best_seller, is_new_arrival, release_order, description, care, images, created_at, updated_at',
      )
      .order('release_order', { ascending: true });

    if (queryError) {
      return { data: [], error: queryError.message };
    }
    return { data: (data as AdminProductRow[]) || [], error: null };
  }, []);

  const updateAdminProduct = useCallback(
    async (
      id: string,
      updates: { price: number; stock_quantity: number; name?: string; description?: string },
    ): Promise<{ ok: boolean; error: string | null }> => {
      if (!supabase || !isSupabaseConfigured) {
        return { ok: false, error: 'Supabase is not configured.' };
      }

      const safePrice = Math.max(0, Math.round(Number(updates.price)));
      const safeStock = Math.max(0, Math.floor(Number(updates.stock_quantity)));
      if (!Number.isFinite(safePrice) || !Number.isFinite(safeStock)) {
        return { ok: false, error: 'Price and stock quantity must be valid non-negative numbers.' };
      }

      const payload: Record<string, unknown> = {
        price: safePrice,
        stock_quantity: safeStock,
      };
      if (typeof updates.name === 'string' && updates.name.trim()) {
        payload.name = updates.name.trim();
      }
      if (typeof updates.description === 'string') {
        payload.description = updates.description.trim();
      }

      const { error: updateError } = await supabase
        .from('products')
        .update(payload)
        .eq('id', id);

      if (updateError) {
        return { ok: false, error: updateError.message };
      }

      await refreshProducts();
      return { ok: true, error: null };
    },
    [refreshProducts],
  );

  const value = useMemo<ProductsContextValue>(
    () => ({
      products,
      loading,
      source,
      error,
      refreshProducts,
      getProductById,
      getRelatedProducts,
      fetchAdminProducts,
      updateAdminProduct,
    }),
    [
      products,
      loading,
      source,
      error,
      refreshProducts,
      getProductById,
      getRelatedProducts,
      fetchAdminProducts,
      updateAdminProduct,
    ],
  );

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>;
}

export function useProducts(): ProductsContextValue {
  const ctx = useContext(ProductsContext);
  if (!ctx) throw new Error('useProducts must be used within ProductsProvider');
  return ctx;
}
