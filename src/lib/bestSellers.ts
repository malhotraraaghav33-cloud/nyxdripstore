import { isProductInStock } from '../context/ProductsContext';
import type { Product } from '../types/store';

const MIN_CURATED_BEST_SELLERS = 5;
const MAX_CURATED_BEST_SELLERS = 7;

/**
 * Selects a dynamic, curated 5–7 piece Best Sellers list for the 3D rotating wheel.
 * - Excludes out-of-stock products (and hidden products, which are already excluded by `public_products`).
 * - Strictly prioritizes products manually marked `isBestSeller` by the admin, ordered by `releaseOrder`.
 * - Caps at `maxCount` (7). If fewer than 5 admin-marked best sellers are currently in stock,
 *   tops up gracefully from in-stock featured items (then remaining in-stock items) up to 5.
 */
export function selectCuratedBestSellers(
  products: Product[],
  maxCount: number = MAX_CURATED_BEST_SELLERS,
): Product[] {
  const safeMax = Math.max(1, Math.min(MAX_CURATED_BEST_SELLERS, maxCount));
  const targetMin = Math.min(MIN_CURATED_BEST_SELLERS, safeMax);

  const seen = new Set<string>();
  const eligible: Product[] = [];
  for (const product of products) {
    if (!product || seen.has(product.id)) continue;
    if (!isProductInStock(product)) continue;
    seen.add(product.id);
    eligible.push(product);
  }

  const byOrder = (a: Product, b: Product) => {
    const orderDiff = (a.releaseOrder || 0) - (b.releaseOrder || 0);
    if (orderDiff !== 0) return orderDiff;
    return a.name.localeCompare(b.name);
  };

  const bestSellers = eligible.filter((p) => p.isBestSeller === true).sort(byOrder);
  if (bestSellers.length >= targetMin) {
    return bestSellers.slice(0, safeMax);
  }

  const picked = [...bestSellers];
  const pickedIds = new Set(picked.map((p) => p.id));

  const featuredFallback = eligible
    .filter((p) => !pickedIds.has(p.id) && p.isFeatured === true)
    .sort(byOrder);
  for (const item of featuredFallback) {
    if (picked.length >= targetMin) break;
    picked.push(item);
    pickedIds.add(item.id);
  }

  if (picked.length < targetMin) {
    const remainingFallback = eligible.filter((p) => !pickedIds.has(p.id)).sort(byOrder);
    for (const item of remainingFallback) {
      if (picked.length >= targetMin) break;
      picked.push(item);
      pickedIds.add(item.id);
    }
  }

  return picked.slice(0, safeMax);
}
