import { useMemo, useState } from "react";
import { BarList, ColumnChart } from "@/components/charts/Charts";
import { Shell } from "@/components/Shell";
import { count, naira, nairaShort, startOfDay } from "@/lib/format";
import type { ProductAnalytics } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const DAY = 86400000;
type Trends = {
  // The backend calls the day's revenue `sales` (older versions: `totalSales`).
  chartData: { date: string; sales?: number; totalSales?: number; units?: number; transactions?: number }[];
  summary: { totalSales: number; totalUnits: number; totalTransactions: number; averageDailySales: number };
};
type Dashboard = {
  summary: { highRiskProducts: number; mediumRiskProducts: number; lowRiskProducts: number; totalProducts: number };
  productAnalytics: ProductAnalytics[];
};
type CategoryRow = { category: string; sales: number; units: number; transactions: number };
type Forecast = {
  days: { date: string; value: number; isActual: boolean }[];
  totalDailyRevenue: number;
  confidence: "high" | "medium" | "low";
  productBreakdown: { productName: string; velocity: number; avgPrice: number; dailyRevenue: number }[];
};

const SECTIONS = [
  { anchor: "sales", label: "Sales", icon: "chart" },
  { anchor: "products", label: "Products", icon: "box" },
  { anchor: "categories", label: "Categories", icon: "tag" },
  { anchor: "forecast", label: "Next 7 days", icon: "spark" },
  { anchor: "risk", label: "Expiry risk", icon: "hourglass" },
];

export default function Analytics() {
  const [days, setDays] = useState<7 | 30 | 90>(30);
  const trends = useApi<Trends>(`/analytics/sales-trends?days=${days}`);
  const dash = useApi<Dashboard>("/analytics/dashboard");
  const cats = useApi<CategoryRow[]>(`/analytics/by-category?days=${days}`);
  const forecast = useApi<Forecast>("/analytics/velocity-predictions");

  // One column per day, including days with no sales.
  const salesDays = useMemo(() => {
    const byDate = new Map((trends.data?.chartData ?? []).map((d) => [d.date, d.sales ?? d.totalSales ?? 0]));
    const today = startOfDay().getTime();
    return Array.from({ length: days }, (_, i) => {
      const d = new Date(today - (days - 1 - i) * DAY);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
      return {
        label: i === days - 1 ? "Today" : d.toLocaleDateString("en-NG", days > 7 ? { day: "numeric", month: "short" } : { weekday: "short" }),
        sub: d.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" }),
        value: byDate.get(key) || 0,
      };
    });
  }, [trends.data, days]);

  const products = useMemo(
    () => [...(dash.data?.productAnalytics ?? [])].sort((a, b) => b.velocity - a.velocity),
    [dash.data]
  );
  const risky = useMemo(
    () => [...(dash.data?.productAnalytics ?? [])].filter((p) => p.riskScore >= 40).sort((a, b) => b.riskScore - a.riskScore),
    [dash.data]
  );

  const fc = forecast.data;
  const fcDays = (fc?.days ?? []).map((d) => ({
    label: new Date(d.date).toLocaleDateString("en-NG", { weekday: "short" }),
    sub: `${new Date(d.date).toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" })}${d.isActual ? ", sold" : ", expected"}`,
    value: d.value,
  }));
  const expected = new Set((fc?.days ?? []).map((d, i) => (d.isActual ? -1 : i)).filter((i) => i >= 0));
  const s = trends.data?.summary;

  return (
    <Shell
      title="Analytics"
      crumbs={[{ label: "Analytics", href: "/analytics" }]}
      side={{
        key: "analytics",
        back: { label: "Shop", href: "/" },
        kicker: "Analytics",
        title: "How the shop is doing",
        sub: `Last ${days} days`,
        groups: [{ label: "On this page", links: SECTIONS.map((x) => ({ ...x })) }],
      }}
    >
      <div className="page-head">
        <div>
          <h1 className="page-title">Analytics</h1>
          <p className="page-sub">Sales, products and predictions for the last {days} days.</p>
        </div>
        <div className="page-actions">
          <div className="seg" role="group" aria-label="Period">
            {([7, 30, 90] as const).map((d) => (
              <button key={d} aria-pressed={days === d} onClick={() => setDays(d)}>
                {d} days
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sales */}
      <section id="sales" className="section">
        <div className="section-head">
          <h2 className="section-title">Sales</h2>
        </div>
        <div className="grid grid-4" style={{ marginBottom: 16 }}>
          <Stat label="Revenue" value={naira(s?.totalSales)} />
          <Stat label="Sales" value={(s?.totalTransactions ?? 0).toLocaleString("en-NG")} />
          <Stat label="Units sold" value={(s?.totalUnits ?? 0).toLocaleString("en-NG")} />
          <Stat label="Average a day" value={nairaShort((s?.totalSales ?? 0) / days)} foot="Over every day, including quiet ones" />
        </div>
        <div className="card">
          <div className="card-head">
            <h3 className="card-title">Revenue per day</h3>
          </div>
          <ColumnChart data={salesDays} format={naira} axisFormat={nairaShort} ariaLabel={`Revenue per day, last ${days} days`} />
        </div>
      </section>

      {/* Products */}
      <section id="products" className="section">
        <div className="section-head">
          <h2 className="section-title">Products</h2>
          <span className="section-note">Last 30 days, fastest sellers first</span>
        </div>
        <div className="card">
          {products.length === 0 ? (
            <div className="empty">{dash.loading ? "Loading…" : "No products yet."}</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th className="num">In stock</th>
                    <th className="num">Sold a day</th>
                    <th className="num">Sales</th>
                    <th>Expiry risk</th>
                  </tr>
                </thead>
                <tbody>
                  {products.slice(0, 25).map((p) => (
                    <tr key={p.productId}>
                      <td className="strong">{p.productName}</td>
                      <td className="muted">{p.category || "—"}</td>
                      <td className="num">{p.currentStock}</td>
                      <td className="num">{p.velocity.toFixed(1)}</td>
                      <td className="num">{p.salesCount}</td>
                      <td>
                        <RiskBadge score={p.riskScore} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Categories */}
      <section id="categories" className="section">
        <div className="section-head">
          <h2 className="section-title">Categories</h2>
          <span className="section-note">Revenue by category</span>
        </div>
        <div className="grid grid-2">
          <div className="card">
            <div className="card-head">
              <h3 className="card-title">Revenue</h3>
            </div>
            {(cats.data ?? []).length === 0 ? (
              <div className="empty">{cats.loading ? "Loading…" : "No sales in this period."}</div>
            ) : (
              <BarList data={(cats.data ?? []).map((c) => ({ label: c.category, value: c.sales }))} format={nairaShort} ariaLabel="Revenue by category" />
            )}
          </div>
          <div className="card">
            <div className="card-head">
              <h3 className="card-title">Units and sales</h3>
            </div>
            {(cats.data ?? []).length === 0 ? (
              <div className="empty">—</div>
            ) : (
              <div className="table-wrap" style={{ marginTop: 8 }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th className="num">Units</th>
                      <th className="num">Sales</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...(cats.data ?? [])].sort((a, b) => b.sales - a.sales).map((c) => (
                      <tr key={c.category}>
                        <td className="strong">{c.category}</td>
                        <td className="num">{c.units}</td>
                        <td className="num">{c.transactions}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Forecast */}
      <section id="forecast" className="section">
        <div className="section-head">
          <h2 className="section-title">Next 7 days</h2>
          <span className="section-note">From how fast each product has been selling</span>
          {fc ? (
            <span className="right">
              <span className={`badge ${fc.confidence === "high" ? "good" : fc.confidence === "medium" ? "warn" : "neutral"}`}>
                {fc.confidence === "high" ? "Fairly sure" : fc.confidence === "medium" ? "Rough guess" : "Not enough sales yet"}
              </span>
            </span>
          ) : null}
        </div>
        <div className="grid grid-main">
          <div className="card">
            <div className="card-head">
              <h3 className="card-title">Revenue a day</h3>
              <span className="card-note">about {nairaShort(fc?.totalDailyRevenue)} a day</span>
            </div>
            <div className="legend" style={{ marginTop: 10 }}>
              <span>
                <i style={{ background: "var(--series-1)" }} /> Sold
              </span>
              <span>
                <i style={{ background: "var(--series-2)" }} /> Expected
              </span>
            </div>
            {fcDays.length ? (
              <ColumnChart data={fcDays} format={naira} axisFormat={nairaShort} highlightLast={false} secondary={expected} ariaLabel="Revenue sold over the last days and expected over the next days" height={200} />
            ) : (
              <div className="empty">{forecast.loading ? "Loading…" : "Record some sales to see a forecast."}</div>
            )}
          </div>
          <div className="card">
            <div className="card-head">
              <h3 className="card-title">What drives it</h3>
            </div>
            {(fc?.productBreakdown ?? []).length === 0 ? (
              <div className="empty">—</div>
            ) : (
              <BarList
                data={(fc?.productBreakdown ?? []).map((p) => ({ label: p.productName, value: p.dailyRevenue, sub: `${p.velocity.toFixed(1)} a day at ${naira(p.avgPrice)}` }))}
                format={nairaShort}
                ariaLabel="Expected revenue a day by product"
                max={6}
              />
            )}
          </div>
        </div>
      </section>

      {/* Risk */}
      <section id="risk" className="section">
        <div className="section-head">
          <h2 className="section-title">Expiry risk</h2>
          <span className="section-note">Products likely to expire before they sell</span>
        </div>
        <div className="grid grid-3" style={{ marginBottom: 16 }}>
          <Stat label="High risk" value={String(dash.data?.summary.highRiskProducts ?? 0)} tone="var(--bad)" foot="Act now: discount or move them" />
          <Stat label="Medium risk" value={String(dash.data?.summary.mediumRiskProducts ?? 0)} tone="var(--warn)" foot="Sell these first" />
          <Stat label="Low risk" value={String(dash.data?.summary.lowRiskProducts ?? 0)} tone="var(--good)" foot="On track" />
        </div>
        <div className="card">
          {risky.length === 0 ? (
            <div className="empty">No product is at risk. {count(dash.data?.summary.totalProducts ?? 0, "product")} checked.</div>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th className="num">In stock</th>
                    <th className="num">Sold a day</th>
                    <th>Risk</th>
                  </tr>
                </thead>
                <tbody>
                  {risky.slice(0, 15).map((p) => (
                    <tr key={p.productId}>
                      <td className="strong">{p.productName}</td>
                      <td className="num">{p.currentStock}</td>
                      <td className="num">{p.velocity.toFixed(1)}</td>
                      <td>
                        <RiskBadge score={p.riskScore} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </Shell>
  );
}

function Stat({ label, value, foot, tone }: { label: string; value: string; foot?: string; tone?: string }) {
  return (
    <div className="card stat">
      <div className="stat-label" style={tone ? { display: "flex", alignItems: "center", gap: 6 } : undefined}>
        {tone ? <span className="dot" style={{ background: tone }} /> : null}
        {label}
      </div>
      <div className="stat-value">{value}</div>
      {foot ? <div className="stat-foot">{foot}</div> : null}
    </div>
  );
}

function RiskBadge({ score }: { score: number }) {
  if (score >= 70) return <span className="badge bad">High, {Math.round(score)}</span>;
  if (score >= 40) return <span className="badge warn">Medium, {Math.round(score)}</span>;
  return <span className="badge good">Low, {Math.round(score)}</span>;
}
