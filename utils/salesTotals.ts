import { API_BASE } from "@/config/api";
import axios from "axios";

export interface DaySales {
  date: Date;
  total: number;
  count: number;
}

export interface SalesTotals {
  today: number;
  todayCount: number;
  /** Today and the six days before it. */
  week: number;
  /** Since the 1st of this month. */
  month: number;
  /** Oldest first, today last. Days without sales are included as zero. */
  last7: DaySales[];
}

interface TrendDay {
  date: string; // "2026-12-30"
  sales: number;
  transactions: number;
}

export const EMPTY_TOTALS: SalesTotals = { today: 0, todayCount: 0, week: 0, month: 0, last7: [] };

/** "2026-12-30" for a date on this phone's clock, the way the server names each day. */
const dayKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function deviceTimeZone(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || undefined;
  } catch {
    return undefined;
  }
}

export function totalsFromDays(days: TrendDay[], now = new Date()): SalesTotals {
  const byDay = new Map(days.map((d) => [d.date, d]));

  const last7: DaySales[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const day = byDay.get(dayKey(date));
    last7.push({ date, total: day?.sales || 0, count: day?.transactions || 0 });
  }

  const thisMonth = dayKey(now).slice(0, 7);
  return {
    today: last7[6].total,
    todayCount: last7[6].count,
    week: last7.reduce((sum, d) => sum + d.total, 0),
    month: days.filter((d) => d.date.startsWith(thisMonth)).reduce((sum, d) => sum + (d.sales || 0), 0),
    last7,
  };
}

/**
 * Sales totals for the home screens, added up by the server.
 *
 * Don't add these up from /all-sales: that list is cut off at its `limit`, so a busy shop's week and
 * month come out far too low.
 */
export async function fetchSalesTotals(): Promise<SalesTotals> {
  // 31 days always reaches back to the 1st of this month.
  const res = await axios.get(`${API_BASE}/analytics/sales-trends`, {
    params: { days: 31, tz: deviceTimeZone() },
  });
  return totalsFromDays(res.data?.data?.chartData ?? []);
}
