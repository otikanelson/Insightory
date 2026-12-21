import Link from "next/link";
import { useMemo } from "react";
import { ActivityList } from "@/components/ActivityList";
import { BarList, ColumnChart } from "@/components/charts/Charts";
import { Icon } from "@/components/Icon";
import { Shell, shopSide } from "@/components/Shell";
import { useAuth } from "@/lib/auth";
import { count, naira, nairaShort, startOfDay } from "@/lib/format";
import { useShopCounts } from "@/lib/shopData";
import { stockCounts, stockValue } from "@/lib/stock";
import type { Activity, Sale } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const DAY = 86400000;

export default function Overview() {
  const { user } = useAuth();
  const shop = useShopCounts();
  // A busy shop makes thousands of sale lines a month; a low limit cut the chart off after a few days.
  const sales = useApi<Sale[]>("/analytics/all-sales?limit=20000&days=31", (b) => b?.data?.sales ?? []);
  const activity = useApi<Activity[]>("/activity?limit=8");

  const products = shop.products.data ?? [];
  const stock = stockCounts(products);

  const figures = useMemo(() => {
    const list = sales.data ?? [];
    const today = startOfDay().getTime();
    const weekStart = today - 6 * DAY;
    const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).getTime();
    let t = 0, w = 0, m = 0, tCount = 0;
    const byDay = new Map<number, number>();
    const byProduct = new Map<string, number>();
    for (const s of list) {
      const at = new Date(s.saleDate).getTime();
      const day = startOfDay(new Date(s.saleDate)).getTime();
      byDay.set(day, (byDay.get(day) || 0) + (s.totalAmount || 0));
      if (at >= today) { t += s.totalAmount || 0; tCount++; }
      if (at >= weekStart) w += s.totalAmount || 0;
      if (at >= monthStart) {
        m += s.totalAmount || 0;
        byProduct.set(s.productName, (byProduct.get(s.productName) || 0) + (s.totalAmount || 0));
      }
    }
    const days = Array.from({ length: 30 }, (_, i) => {
      const d = today - (29 - i) * DAY;
      const date = new Date(d);
      return {
        label: i === 29 ? "Today" : date.toLocaleDateString("en-NG", { day: "numeric", month: "short" }),
        sub: date.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" }),
        value: byDay.get(d) || 0,
      };
    });
    const top = [...byProduct.entries()].map(([label, value]) => ({ label, value }));
    return { t, w, m, tCount, days, top, monthTotal: days.reduce((s, d) => s + d.value, 0) };
  }, [sales.data]);

  const attention: { key: string; icon: string; tone: string; text: string; href: string }[] = [];
  if (shop.requests > 0) attention.push({ key: "req", icon: "people", tone: "var(--accent)", text: `${count(shop.requests, "person", "people")} waiting to join`, href: "/team#requests" });
  if (stock.expired > 0) attention.push({ key: "expired", icon: "alert", tone: "var(--bad)", text: `${count(stock.expired, "product")} past expiry`, href: "/stock?view=expiring" });
  if (stock.expiring > 0) attention.push({ key: "exp", icon: "hourglass", tone: "var(--warn)", text: `${count(stock.expiring, "product")} expiring within 30 days`, href: "/stock?view=expiring" });
  if (stock.out > 0) attention.push({ key: "out", icon: "empty", tone: "var(--bad)", text: `${count(stock.out, "product")} out of stock`, href: "/stock?view=out" });
  if (stock.low > 0) attention.push({ key: "low", icon: "down", tone: "var(--warn)", text: `${count(stock.low, "product")} running low`, href: "/stock?view=low" });

  const dateLine = new Date().toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" });

  return (
    <Shell title="Overview" crumbs={[{ label: "Overview" }]} side={shopSide({ requests: shop.requests, stockIssues: shop.stockIssues })}>
      <div className="page-head">
        <div>
          <h1 className="page-title">Good {greetingPart()}, {user?.name?.split(" ")[0]}</h1>
          <p className="page-sub">{dateLine}</p>
        </div>
      </div>

      <div className="grid grid-4" style={{ marginBottom: 16 }}>
        <div className="card stat hero" data-tour="sold-today">
          <div className="stat-label">Sold today</div>
          <div className="stat-value">{sales.loading && !sales.data ? "…" : naira(figures.t)}</div>
          <div className="stat-foot">{figures.tCount === 0 ? "No sales yet today" : count(figures.tCount, "sale")}</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Last 7 days</div>
          <div className="stat-value">{nairaShort(figures.w)}</div>
          <div className="stat-foot">Including today</div>
        </div>
        <div className="card stat">
          <div className="stat-label">This month</div>
          <div className="stat-value">{nairaShort(figures.m)}</div>
          <div className="stat-foot">Since the 1st</div>
        </div>
        <div className="card stat">
          <div className="stat-label">Stock on the shelves</div>
          <div className="stat-value">{nairaShort(stockValue(products))}</div>
          <div className="stat-foot">{count(stock.units, "unit")} across {count(stock.total, "product")}</div>
        </div>
      </div>

      <div className="grid grid-main" style={{ marginBottom: 16 }}>
        <div className="card" data-tour="sales-chart">
          <div className="card-head">
            <h2 className="card-title">Sales, last 30 days</h2>
            <span className="card-note">{naira(figures.monthTotal)}</span>
            <Link href="/analytics" className="right card-note" style={{ color: "var(--accent-ink)", fontWeight: 700 }}>
              Analytics
            </Link>
          </div>
          <ColumnChart data={figures.days} format={naira} axisFormat={nairaShort} ariaLabel="Sales per day over the last 30 days" height={256} />
        </div>

        <div className="card" data-tour="attention">
          <div className="card-head">
            <h2 className="card-title">Needs attention</h2>
          </div>
          {attention.length === 0 ? (
            <div className="empty">
              <Icon name="check" size={22} />
              <div style={{ marginTop: 6 }}>Nothing needs attention right now.</div>
            </div>
          ) : (
            <ul className="list" style={{ marginTop: 8 }}>
              {attention.map((a) => (
                <li key={a.key} style={{ display: "contents" }}>
                  <Link href={a.href} className="list-item">
                    <span className="icon-tile" style={{ color: a.tone, background: "var(--sunken)" }}>
                      <Icon name={a.icon} size={16} />
                    </span>
                    <span className="main-text t">{a.text}</span>
                    <span className="muted" style={{ transform: "rotate(180deg)", display: "inline-flex" }}><Icon name="back" size={14} /></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="grid grid-2">
        <div className="card">
          <div className="card-head">
            <h2 className="card-title">Recent activity</h2>
            <Link href="/activity" className="right card-note" style={{ color: "var(--accent-ink)", fontWeight: 700 }}>
              All activity
            </Link>
          </div>
          <div style={{ marginTop: 8 }}>
            <ActivityList items={activity.data ?? []} empty={activity.loading ? "Loading…" : "Sales, stock changes and sign-ins show up here."} />
          </div>
        </div>
        <div className="card">
          <div className="card-head">
            <h2 className="card-title">Best sellers this month</h2>
            <span className="card-note">by sales</span>
          </div>
          {figures.top.length === 0 ? (
            <div className="empty">No sales this month yet.</div>
          ) : (
            <BarList data={figures.top} format={nairaShort} ariaLabel="Best sellers this month by sales" max={6} />
          )}
        </div>
      </div>
    </Shell>
  );
}

function greetingPart() {
  const h = new Date().getHours();
  return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening";
}
