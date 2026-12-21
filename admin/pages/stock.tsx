import { useRouter } from "next/router";
import { useMemo, useState } from "react";
import { Icon } from "@/components/Icon";
import { Shell } from "@/components/Shell";
import { naira, nairaShort } from "@/lib/format";
import { isExpired, isExpiring, isLow, isOut, soonestExpiry, stockCounts, stockValue } from "@/lib/stock";
import type { Product } from "@/lib/types";
import { useApi } from "@/lib/useApi";

type View = "all" | "expiring" | "low" | "out";
const VIEWS: { key: View; label: string; icon: string }[] = [
  { key: "all", label: "All products", icon: "list" },
  { key: "expiring", label: "Expiring", icon: "hourglass" },
  { key: "low", label: "Running low", icon: "down" },
  { key: "out", label: "Out of stock", icon: "empty" },
];

export default function Stock() {
  const router = useRouter();
  const products = useApi<Product[]>("/products");
  const [q, setQ] = useState("");
  const view = (VIEWS.some((v) => v.key === router.query.view) ? router.query.view : "all") as View;
  const cat = typeof router.query.cat === "string" ? router.query.cat : null;

  const list = products.data ?? [];
  const counts = stockCounts(list);
  const categories = useMemo(() => {
    const m = new Map<string, number>();
    for (const p of list) m.set(p.category || "Uncategorised", (m.get(p.category || "Uncategorised") || 0) + 1);
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  }, [list]);

  const setFilter = (next: { view?: View; cat?: string | null }) => {
    const query: Record<string, string> = {};
    const v = next.view ?? view;
    const c = next.cat === undefined ? cat : next.cat;
    if (v !== "all") query.view = v;
    if (c) query.cat = c;
    router.replace({ pathname: "/stock", query }, undefined, { shallow: true, scroll: false });
  };

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return list
      .filter((p) => (view === "expiring" ? isExpiring(p) || isExpired(p) : view === "low" ? isLow(p) : view === "out" ? isOut(p) : true))
      .filter((p) => (cat ? (p.category || "Uncategorised") === cat : true))
      .filter((p) => (needle ? p.name.toLowerCase().includes(needle) || (p.barcode || "").includes(needle) : true))
      .sort((a, b) => {
        if (view === "expiring") return (soonestExpiry(a) ?? 1e9) - (soonestExpiry(b) ?? 1e9);
        if (view === "low") return a.totalQuantity - b.totalQuantity;
        return a.name.localeCompare(b.name);
      });
  }, [list, view, cat, q]);

  const current = VIEWS.find((v) => v.key === view)!;

  return (
    <Shell
      title="Stock"
      crumbs={[{ label: "Stock", href: "/stock" }, ...(view !== "all" || cat ? [{ label: [view !== "all" ? current.label : null, cat].filter(Boolean).join(", ") }] : [])]}
      side={{
        key: "stock",
        back: { label: "Shop", href: "/" },
        kicker: "Stock",
        title: `${counts.total} products`,
        sub: `${counts.units.toLocaleString("en-NG")} units, worth ${nairaShort(stockValue(list))}`,
        groups: [
          {
            label: "Show",
            links: VIEWS.map((v) => ({
              label: v.label,
              icon: v.icon,
              active: view === v.key,
              onClick: () => setFilter({ view: v.key }),
              count: v.key === "all" ? counts.total : v.key === "expiring" ? counts.expiring + counts.expired : v.key === "low" ? counts.low : counts.out,
              alert: (v.key === "out" && counts.out > 0) || (v.key === "expiring" && counts.expired > 0),
            })),
          },
          {
            label: "Category",
            links: [
              { label: "Every category", active: !cat, onClick: () => setFilter({ cat: null }) },
              ...categories.map(([name, n]) => ({ label: name, count: n, active: cat === name, onClick: () => setFilter({ cat: name }) })),
            ],
          },
        ],
      }}
    >
      <div className="page-head">
        <div>
          <h1 className="page-title">{current.label}</h1>
          <p className="page-sub">
            {rows.length} {rows.length === 1 ? "product" : "products"}
            {cat ? ` in ${cat}` : ""}
            {view === "expiring" ? ", soonest first" : ""}
          </p>
        </div>
        <div className="page-actions" style={{ width: 280 }}>
          <div className="search" style={{ width: "100%" }}>
            <Icon name="search" size={16} />
            <input className="input" placeholder="Search by name or barcode" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" />
          </div>
        </div>
      </div>

      <div className="card">
        {products.loading && !products.data ? (
          <div className="card-pad">
            <div className="skeleton" style={{ height: 18, marginBottom: 12 }} />
            <div className="skeleton" style={{ height: 18, marginBottom: 12, width: "80%" }} />
            <div className="skeleton" style={{ height: 18, width: "60%" }} />
          </div>
        ) : rows.length === 0 ? (
          <div className="empty">{q ? `Nothing matches “${q}”.` : view === "all" ? "No products yet. Add them in the app." : "Nothing here. That's good news."}</div>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th className="num">In stock</th>
                  <th>Next expiry</th>
                  <th className="num">Batches</th>
                  <th className="num">Value</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((p) => {
                  const d = soonestExpiry(p);
                  const value = (p.batches || []).reduce((s, b) => s + (b.quantity || 0) * (b.price ?? p.genericPrice ?? 0), 0);
                  return (
                    <tr key={p._id}>
                      <td>
                        <div className="strong">{p.name}</div>
                        {p.barcode ? <div className="muted mono" style={{ fontSize: 12 }}>{p.barcode}</div> : null}
                      </td>
                      <td className="muted">{p.category || "—"}</td>
                      <td className="num">
                        {isOut(p) ? <span className="badge bad">Out</span> : isLow(p) ? <span className="badge warn">{p.totalQuantity}</span> : p.totalQuantity}
                      </td>
                      <td>
                        {d === null ? (
                          <span className="muted">—</span>
                        ) : d <= 0 ? (
                          <span className="badge bad">Expired</span>
                        ) : d <= 7 ? (
                          <span className="badge bad">{d === 1 ? "Tomorrow" : `In ${d} days`}</span>
                        ) : d <= 30 ? (
                          <span className="badge warn">In {d} days</span>
                        ) : (
                          <span className="muted">In {d} days</span>
                        )}
                      </td>
                      <td className="num">{(p.batches || []).filter((b) => b.quantity > 0).length}</td>
                      <td className="num">{value ? naira(value) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Shell>
  );
}
