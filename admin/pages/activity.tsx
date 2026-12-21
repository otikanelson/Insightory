import { useRouter } from "next/router";
import { useEffect, useMemo, useState } from "react";
import { ActivityList } from "@/components/ActivityList";
import { Shell } from "@/components/Shell";
import { api } from "@/lib/api";
import { ACTIVITY, ACTIVITY_GROUPS } from "@/lib/activity";
import { useAuth } from "@/lib/auth";
import type { Activity, Staff } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const PAGE = 50;

/** Every activity type in a sidebar group, for the `type` filter. */
function typesFor(group: string) {
  if (group === "all") return "";
  return Object.entries(ACTIVITY)
    .filter(([, m]) => m.group === group)
    .map(([t]) => t)
    .join(",");
}

/** "Today", "Yesterday" or the date, for grouping the feed by day. */
function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date(today);
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Today";
  if (d.toDateString() === y.toDateString()) return "Yesterday";
  return d.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" });
}

export default function ActivityPage() {
  const router = useRouter();
  const { user } = useAuth();
  const staff = useApi<Staff[]>("/auth/staff");
  const group = typeof router.query.show === "string" && ACTIVITY_GROUPS.some((g) => g.key === router.query.show) ? router.query.show : "all";
  const person = typeof router.query.person === "string" ? router.query.person : null;

  const [items, setItems] = useState<Activity[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const query = useMemo(() => {
    const q = new URLSearchParams({ limit: String(PAGE) });
    const t = typesFor(group);
    if (t) q.set("type", t);
    if (person) q.set("userId", person);
    return q;
  }, [group, person]);

  useEffect(() => {
    if (!router.isReady) return;
    let live = true;
    setLoading(true);
    setError("");
    api<{ data: Activity[]; hasMore: boolean }>(`/activity?${query}`)
      .then((r) => {
        if (!live) return;
        setItems(r.data);
        setHasMore(r.hasMore);
      })
      .catch((e) => live && setError(e.message))
      .finally(() => live && setLoading(false));
    return () => {
      live = false;
    };
  }, [query, router.isReady]);

  async function older() {
    const last = items[items.length - 1];
    if (!last) return;
    setLoading(true);
    try {
      const q = new URLSearchParams(query);
      q.set("before", last.createdAt);
      const r = await api<{ data: Activity[]; hasMore: boolean }>(`/activity?${q}`);
      setItems([...items, ...r.data]);
      setHasMore(r.hasMore);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  const setFilter = (next: { show?: string; person?: string | null }) => {
    const q: Record<string, string> = {};
    const s = next.show ?? group;
    const p = next.person === undefined ? person : next.person;
    if (s !== "all") q.show = s;
    if (p) q.person = p;
    router.replace({ pathname: "/activity", query: q }, undefined, { shallow: true, scroll: false });
  };

  const days = useMemo(() => {
    const out: { label: string; items: Activity[] }[] = [];
    for (const a of items) {
      const label = dayLabel(a.createdAt);
      if (out.length && out[out.length - 1].label === label) out[out.length - 1].items.push(a);
      else out.push({ label, items: [a] });
    }
    return out;
  }, [items]);

  const groupLabel = ACTIVITY_GROUPS.find((g) => g.key === group)!.label;
  const personName = person ? (person === user?.id ? "You" : (staff.data ?? []).find((s) => s._id === person)?.name || "One person") : null;

  return (
    <Shell
      title="Activity"
      crumbs={[{ label: "Activity", href: "/activity" }, ...(group !== "all" || personName ? [{ label: [group !== "all" ? groupLabel : null, personName].filter(Boolean).join(", ") }] : [])]}
      side={{
        key: "activity",
        back: { label: "Shop", href: "/" },
        kicker: "Activity",
        title: "What's been happening",
        sub: "Kept for six months",
        groups: [
          { label: "Show", links: ACTIVITY_GROUPS.map((g) => ({ label: g.label, icon: g.icon, active: group === g.key, onClick: () => setFilter({ show: g.key }) })) },
          {
            label: "People",
            links: [
              { label: "Everyone", icon: "people", active: !person, onClick: () => setFilter({ person: null }) },
              ...(user ? [{ label: "You", icon: "user", active: person === user.id, onClick: () => setFilter({ person: user.id }) }] : []),
              ...(staff.data ?? []).map((s) => ({ label: s.name, icon: "user", active: person === s._id, onClick: () => setFilter({ person: s._id }) })),
            ],
          },
        ],
      }}
    >
      <div className="page-head">
        <div>
          <h1 className="page-title">{group === "all" ? "Activity" : groupLabel}</h1>
          <p className="page-sub">{personName ? `By ${personName === "You" ? "you" : personName}` : "Everyone in your shop, newest first"}</p>
        </div>
      </div>

      {error ? (
        <div className="notice bad" role="alert" style={{ marginBottom: 16 }}>
          {error}
        </div>
      ) : null}

      {loading && items.length === 0 ? (
        <div className="card">
          <div className="empty">Loading…</div>
        </div>
      ) : days.length === 0 ? (
        <div className="card">
          <div className="empty">
            Nothing here yet. Sales, stock changes, sign-ins and team changes made in the app show up here as they happen.
          </div>
        </div>
      ) : (
        <>
          {days.map((d) => (
            <section className="section" key={d.label} style={{ marginBottom: 20 }}>
              <div className="section-head">
                <h2 className="section-title" style={{ fontSize: 15 }}>
                  {d.label}
                </h2>
                <span className="section-note">{d.items.length}</span>
              </div>
              <div className="card">
                <ActivityList items={d.items} showPerson={!person} timeOnly />
              </div>
            </section>
          ))}
          {hasMore ? (
            <div style={{ display: "flex", justifyContent: "center" }}>
              <button className="btn" onClick={older} disabled={loading}>
                {loading ? "Loading…" : "Load older"}
              </button>
            </div>
          ) : null}
        </>
      )}
    </Shell>
  );
}
