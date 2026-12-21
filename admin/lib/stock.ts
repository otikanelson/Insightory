import type { Product } from "./types";
import { daysUntil } from "./format";

// The same rules as the app, so the dashboard and the phone always agree.
export const LOW_STOCK_BELOW = 10;
export const EXPIRING_WITHIN_DAYS = 30;

export function soonestExpiry(p: Product): number | null {
  let best: number | null = null;
  for (const b of p.batches || []) {
    if (!b.expiryDate || !(b.quantity > 0)) continue;
    const d = daysUntil(b.expiryDate);
    if (best === null || d < best) best = d;
  }
  return best;
}

export const isOut = (p: Product) => (p.totalQuantity || 0) === 0;
export const isLow = (p: Product) => p.totalQuantity > 0 && p.totalQuantity < LOW_STOCK_BELOW;
export const isExpiring = (p: Product) => {
  const d = soonestExpiry(p);
  return d !== null && d > 0 && d <= EXPIRING_WITHIN_DAYS;
};
export const isExpired = (p: Product) => {
  const d = soonestExpiry(p);
  return d !== null && d <= 0;
};

export function stockCounts(products: Product[] = []) {
  return {
    total: products.length,
    units: products.reduce((s, p) => s + (p.totalQuantity || 0), 0),
    expiring: products.filter(isExpiring).length,
    expired: products.filter(isExpired).length,
    low: products.filter(isLow).length,
    out: products.filter(isOut).length,
  };
}

/** Money tied up in stock, using each batch's price (or the product's general price). */
export function stockValue(products: Product[] = []) {
  return products.reduce(
    (sum, p) => sum + (p.batches || []).reduce((s, b) => s + (b.quantity || 0) * (b.price ?? p.genericPrice ?? 0), 0),
    0
  );
}
