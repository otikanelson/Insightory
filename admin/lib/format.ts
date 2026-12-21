export const naira = (n: number | undefined | null) => `₦${Math.round(Number(n) || 0).toLocaleString("en-NG")}`;

/** ₦1.2M, ₦55.7K, ₦900 */
export function nairaShort(n: number | undefined | null) {
  const v = Number(n) || 0;
  const abs = Math.abs(v);
  const trim = (x: string) => x.replace(/\.0$/, "");
  if (abs >= 1_000_000) return `₦${trim((v / 1_000_000).toFixed(abs >= 10_000_000 ? 0 : 1))}M`;
  if (abs >= 1_000) return `₦${trim((v / 1_000).toFixed(abs >= 100_000 ? 0 : 1))}K`;
  return `₦${Math.round(v)}`;
}

export const count = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString("en-NG")} ${n === 1 ? one : many}`;

const DAY = 86400000;
export function startOfDay(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** "2:04 pm", "Yesterday, 6:10 pm", "12 Dec, 9:15 am" */
export function when(iso: string | Date | undefined | null, opts: { sayToday?: boolean } = {}) {
  if (!iso) return "";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "";
  const time = d.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase();
  const today = startOfDay();
  if (d >= today) return opts.sayToday ? `today, ${time}` : time;
  if (d >= new Date(today.getTime() - DAY)) return `${opts.sayToday ? "yesterday" : "Yesterday"}, ${time}`;
  return `${d.toLocaleDateString("en-NG", { day: "numeric", month: "short" })}, ${time}`;
}

export function shortDate(iso: string | Date) {
  return new Date(iso).toLocaleDateString("en-NG", { day: "numeric", month: "short" });
}

export function daysUntil(iso: string | Date) {
  return Math.round((startOfDay(new Date(iso)).getTime() - startOfDay().getTime()) / DAY);
}

export function initials(name = "") {
  return name.split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase() || "?";
}
