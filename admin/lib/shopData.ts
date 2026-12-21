import { useApi } from "./useApi";
import { stockCounts } from "./stock";
import type { Product } from "./types";

/** Numbers the shop-level sidebar shows next to its links. */
export function useShopCounts() {
  const products = useApi<Product[]>("/products");
  const pending = useApi<{ id: string }[]>("/auth/shop/pending");
  const c = stockCounts(products.data);
  return {
    requests: pending.data?.length ?? 0,
    stockIssues: c.out + c.expired,
    products,
    pending,
  };
}
