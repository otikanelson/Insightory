import { useRouter } from "next/router";
import { useMemo, useState } from "react";
import { ActivityList } from "@/components/ActivityList";
import { ColumnChart } from "@/components/charts/Charts";
import { Icon } from "@/components/Icon";
import { Shell } from "@/components/Shell";
import { api, ApiError } from "@/lib/api";
import { count, initials, naira, nairaShort, startOfDay, when } from "@/lib/format";
import type { Activity, PermissionKey, Staff } from "@/lib/types";
import { useApi } from "@/lib/useApi";

type StaffActivity = {
  staffInfo: { id: string; name: string; permissions?: Partial<Record<PermissionKey, boolean>>; isActive: boolean; lastLogin: string | null; createdAt: string };
  summary: { totalLogins: number; lastActivity: string | null; salesCount: number; unitsSold: number; revenue: number };
  recent: Activity[];
};

const PERMS: { key: PermissionKey; label: string; help: string }[] = [
  { key: "viewProducts", label: "See products", help: "Browse products, prices and stock levels." },
  { key: "processSales", label: "Sell", help: "Record sales from the home screen." },
  { key: "scanProducts", label: "Scan barcodes", help: "Use the camera to find products." },
  { key: "addProducts", label: "Add stock", help: "Add new batches of products you already sell." },
  { key: "registerProducts", label: "Register new products", help: "Create products the shop hasn't sold before." },
];

const DAY = 86400000;

export default function StaffMember() {
  const router = useRouter();
  const id = typeof router.query.id === "string" ? router.query.id : null;
  const [days, setDays] = useState<7 | 30>(30);
  const info = useApi<StaffActivity>(id ? `/auth/staff/${id}/activity?days=${days}` : null);
  const all = useApi<Staff[]>("/auth/staff");
  const [perms, setPerms] = useState<Partial<Record<PermissionKey, boolean>> | null>(null);
  const [saving, setSaving] = useState<PermissionKey | null>(null);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [filter, setFilter] = useState<"all" | "sale" | "sign_in" | "stock">("all");

  const person = info.data?.staffInfo;
  const current = perms ?? person?.permissions ?? {};
  const s = info.data?.summary;
  const recent = info.data?.recent ?? [];

  // Sales they made per day, from their activity log.
  const perDay = useMemo(() => {
    const today = startOfDay().getTime();
    const map = new Map<number, number>();
    for (const a of recent) {
      if (a.type !== "sale") continue;
      const d = startOfDay(new Date(a.createdAt)).getTime();
      map.set(d, (map.get(d) || 0) + (Number(a.details?.amount) || 0));
    }
    const n = days;
    return Array.from({ length: n }, (_, i) => {
      const d = new Date(today - (n - 1 - i) * DAY);
      return {
        label: i === n - 1 ? "Today" : d.toLocaleDateString("en-NG", n > 7 ? { day: "numeric", month: "short" } : { weekday: "short" }),
        sub: d.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" }),
        value: map.get(d.getTime()) || 0,
      };
    });
  }, [recent, days]);

  const shown = recent.filter((a) =>
    filter === "all" ? true : filter === "stock" ? !["sale", "sign_in"].includes(a.type) : a.type === filter
  );

  async function toggle(key: PermissionKey, value: boolean) {
    if (!id) return;
    const next = { ...current, [key]: value };
    setPerms(next);
    setSaving(key);
    setMessage(null);
    try {
      await api(`/auth/staff/${id}/permissions`, { method: "PATCH", json: { permissions: next } });
    } catch (e) {
      setPerms(current);
      setMessage({ tone: "bad", text: e instanceof ApiError ? e.message : "Couldn't save that change." });
    } finally {
      setSaving(null);
    }
  }

  async function remove() {
    if (!id || !person) return;
    if (!window.confirm(`Remove ${person.name} from your team? They won't be able to sign in any more. Their past sales stay in your records.`)) return;
    try {
      await api(`/auth/staff/${id}`, { method: "DELETE" });
      router.replace("/team");
    } catch (e) {
      setMessage({ tone: "bad", text: e instanceof ApiError ? e.message : "Couldn't remove them." });
    }
  }

  const others = (all.data ?? []).filter((m) => m._id !== id);
  const name = person?.name || "Staff member";

  return (
    <Shell
      title={name}
      crumbs={[{ label: "Team", href: "/team" }, { label: name, href: id ? `/team/${id}` : undefined }]}
      side={{
        key: `staff-${id}`,
        back: { label: "All staff", href: "/team" },
        kicker: "Staff member",
        title: name,
        sub: person?.lastLogin ? `Last signed in ${when(person.lastLogin, { sayToday: true })}` : "Hasn't signed in yet",
        groups: [
          {
            label: "On this page",
            links: [
              { label: "Overview", icon: "chart", anchor: "overview" },
              { label: "Activity", icon: "pulse", anchor: "activity", count: recent.length || undefined },
              { label: "Permissions", icon: "key", anchor: "permissions", count: `${Object.values(current).filter(Boolean).length}/5` },
            ],
          },
          ...(others.length ? [{ label: "Other staff", links: others.slice(0, 8).map((m) => ({ label: m.name, icon: "user", href: `/team/${m._id}` })) }] : []),
        ],
      }}
    >
      {info.error ? (
        <div className="card">
          <div className="empty">
            {/not found/i.test(info.error) ? "This person isn't on your team any more." : "Couldn't load this person. Refresh to try again."}
          </div>
        </div>
      ) : (
        <>
          <div className="page-head">
            <div className="person-head">
              <span className="avatar">{initials(name)}</span>
              <div>
                <h1 className="page-title">{name}</h1>
                <p className="page-sub">
                  {person ? `Joined ${new Date(person.createdAt).toLocaleDateString("en-NG", { day: "numeric", month: "long", year: "numeric" })}` : " "}
                </p>
              </div>
            </div>
            <div className="page-actions">
              <div className="seg" role="group" aria-label="Period">
                {([7, 30] as const).map((d) => (
                  <button key={d} aria-pressed={days === d} onClick={() => setDays(d)}>
                    {d} days
                  </button>
                ))}
              </div>
            </div>
          </div>

          {message ? (
            <div className={`notice ${message.tone}`} role="status" style={{ marginBottom: 16 }}>
              <Icon name="alert" size={16} /> <span>{message.text}</span>
            </div>
          ) : null}

          <section id="overview" className="section">
            <div className="grid grid-4" style={{ marginBottom: 16 }}>
              <div className="card stat hero">
                <div className="stat-label">Sold</div>
                <div className="stat-value">{naira(s?.revenue)}</div>
                <div className="stat-foot">Last {days} days</div>
              </div>
              <div className="card stat">
                <div className="stat-label">Sales</div>
                <div className="stat-value">{s?.salesCount ?? 0}</div>
                <div className="stat-foot">{count(s?.unitsSold ?? 0, "unit")}</div>
              </div>
              <div className="card stat">
                <div className="stat-label">Average sale</div>
                <div className="stat-value">{s?.salesCount ? nairaShort(s.revenue / s.salesCount) : "—"}</div>
              </div>
              <div className="card stat">
                <div className="stat-label">Sign-ins</div>
                <div className="stat-value">{s?.totalLogins ?? 0}</div>
                <div className="stat-foot">{s?.lastActivity ? `Last active ${when(s.lastActivity, { sayToday: true })}` : "No activity yet"}</div>
              </div>
            </div>
            <div className="card">
              <div className="card-head">
                <h2 className="card-title">What {name.split(" ")[0]} sold each day</h2>
              </div>
              <ColumnChart data={perDay} format={naira} axisFormat={nairaShort} ariaLabel={`Sales by ${name} per day`} height={180} />
            </div>
          </section>

          <section id="activity" className="section">
            <div className="section-head">
              <h2 className="section-title">Activity</h2>
              <span className="right">
                <div className="seg" role="group" aria-label="Show">
                  {(
                    [
                      ["all", "All"],
                      ["sale", "Sales"],
                      ["stock", "Stock"],
                      ["sign_in", "Sign-ins"],
                    ] as const
                  ).map(([k, l]) => (
                    <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>
                      {l}
                    </button>
                  ))}
                </div>
              </span>
            </div>
            <div className="card">
              <ActivityList items={shown} showPerson={false} empty={info.loading ? "Loading…" : `Nothing in the last ${days} days.`} />
            </div>
          </section>

          <section id="permissions" className="section">
            <div className="section-head">
              <h2 className="section-title">Permissions</h2>
              <span className="section-note">Changes apply next time they open the app</span>
            </div>
            <div className="card">
              {PERMS.map((p) => (
                <div className="perm-row" key={p.key}>
                  <div className="main-text">
                    <div className="t">{p.label}</div>
                    <div className="s">{p.help}</div>
                  </div>
                  <label className="switch">
                    <input
                      type="checkbox"
                      aria-label={p.label}
                      checked={!!current[p.key]}
                      disabled={!person || saving !== null}
                      onChange={(e) => toggle(p.key, e.target.checked)}
                    />
                    <span className="track" />
                  </label>
                </div>
              ))}
            </div>
            <div style={{ marginTop: 16 }}>
              <button className="btn danger" onClick={remove} disabled={!person}>
                <Icon name="trash" size={16} /> Remove from team
              </button>
            </div>
          </section>
        </>
      )}
    </Shell>
  );
}
