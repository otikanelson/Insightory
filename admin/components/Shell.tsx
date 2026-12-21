import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useTour } from "@/lib/tour";
import { initials } from "@/lib/format";
import { Icon } from "./Icon";

/*
 * The frame around every page.
 *
 * The sidebar is contextual. At the shop level it lists the shop's areas. Inside an area it becomes
 * that area's own navigation: section links that follow the scroll (Analytics, Team), filters that
 * change the view in place (Stock, Activity), or a person's own pages (a staff member). The top bar's
 * breadcrumb follows along, down to the section you're reading.
 */

export type SideLink = {
  label: string;
  icon?: string;
  count?: number | string;
  alert?: boolean;
  /** Another page. */
  href?: string;
  /** A section on this page; the link highlights while that section is on screen. */
  anchor?: string;
  /** A view of this page (filters); pass `active` yourself. */
  onClick?: () => void;
  active?: boolean;
  /** Lets the guided tour point at this link (data-tour). */
  tour?: string;
};
export type SideConfig = {
  /** Changes whenever the sidebar's context changes, which replays its entrance. */
  key: string;
  back?: { label: string; href: string };
  kicker?: string;
  title?: string;
  sub?: string;
  groups: { label?: string; links: SideLink[] }[];
  foot?: ReactNode;
};

type Crumb = { label: string; href?: string };

export function Shell({
  title,
  crumbs,
  side,
  children,
}: {
  title: string;
  crumbs: Crumb[];
  side: SideConfig;
  children: ReactNode;
}) {
  const { user, signOut } = useAuth();
  const tour = useTour();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Which on-page section is in view (for anchor links and the last breadcrumb).
  const anchors = useMemo(
    () => side.groups.flatMap((g) => g.links.filter((l) => l.anchor).map((l) => ({ id: l.anchor!, label: l.label }))),
    [side]
  );
  const [inView, setInView] = useState<string | null>(anchors[0]?.id ?? null);

  useEffect(() => {
    if (anchors.length === 0) return;
    setInView(anchors[0].id);
    const onScroll = () => {
      // The last section whose top has passed a line a third of the way down the screen.
      const line = window.innerHeight / 3;
      let current = anchors[0].id;
      for (const a of anchors) {
        const el = document.getElementById(a.id);
        if (el && el.getBoundingClientRect().top <= line) current = a.id;
      }
      // At the very bottom, the last section counts even if it's short.
      if (window.scrollY > 0 && window.innerHeight + window.scrollY >= document.body.scrollHeight - 4) current = anchors[anchors.length - 1].id;
      setInView(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [anchors]);

  useEffect(() => {
    if (!menuOpen) return;
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [menuOpen]);

  const goTo = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    history.replaceState(null, "", `#${id}`);
  };

  const sectionLabel = anchors.find((a) => a.id === inView)?.label;

  return (
    <>
      <Head>
        <title>{`${title} · Rotara`}</title>
      </Head>

      <header className="topbar">
        <Link href="/" className="brand" aria-label="Rotara, shop overview">
          <img src="/mark.png" alt="" />
          Rotara
        </Link>
        <nav className="crumbs" aria-label="Breadcrumb">
          <span className="sep">/</span>
          <Link href="/" className="hide-sm">
            {user?.storeName || "Your shop"}
          </Link>
          {crumbs.map((c, i) => (
            <span key={i} style={{ display: "contents" }}>
              <span className="sep hide-sm">/</span>
              {c.href ? (
                <Link href={c.href} className={i === crumbs.length - 1 && !sectionLabel ? "here" : "hide-sm"}>
                  {c.label}
                </Link>
              ) : (
                <span className="here">{c.label}</span>
              )}
            </span>
          ))}
          {sectionLabel ? (
            <>
              <span className="sep hide-sm">/</span>
              <span className="here live" aria-live="polite">
                {sectionLabel}
              </span>
            </>
          ) : null}
        </nav>
        <div className="topbar-right" ref={menuRef}>
          {user?.shopCode ? (
            <span className="code-pill" title="Your shop code" data-tour="shop-code">
              {user.shopCode}
            </span>
          ) : null}
          <button
            className="user-btn"
            data-tour="user-menu"
            onClick={() => setMenuOpen((v) => !v)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label="Your account"
          >
            <span className="avatar">{initials(user?.name)}</span>
          </button>
          {menuOpen ? (
            <div className="menu" role="menu">
              <div className="menu-head">
                <strong>{user?.name}</strong>
                <span>Owner of {user?.storeName || "this shop"}</span>
              </div>
              <button
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  tour.start();
                }}
              >
                Take the tour
              </button>
              <button role="menuitem" onClick={signOut}>
                Sign out
              </button>
            </div>
          ) : null}
        </div>
      </header>

      <aside className="sidebar" aria-label={side.title ? `${side.title} navigation` : "Navigation"}>
        <div className="side-panel" key={side.key}>
          {side.back ? (
            <Link href={side.back.href} className="side-back">
              <Icon name="back" size={16} />
              {side.back.label}
            </Link>
          ) : null}
          {side.title ? (
            <div className="side-context">
              {side.kicker ? <div className="kicker">{side.kicker}</div> : null}
              <div className="title">{side.title}</div>
              {side.sub ? <div className="sub">{side.sub}</div> : null}
            </div>
          ) : null}
          {side.groups.map((g, gi) => (
            <div className="side-group" key={gi}>
              {g.label ? <div className="side-group-label">{g.label}</div> : null}
              {g.links.map((l) => {
                const inner = (
                  <>
                    {l.icon ? <Icon name={l.icon} /> : null}
                    <span>{l.label}</span>
                    {l.count !== undefined && l.count !== null && l.count !== "" ? (
                      <span className={`count${l.alert ? " alert" : ""}`}>{l.count}</span>
                    ) : null}
                  </>
                );
                if (l.href) {
                  const active = l.active ?? (router.asPath.split(/[?#]/)[0] === l.href);
                  return (
                    <Link key={l.label} href={l.href} className="side-link" aria-current={active ? "page" : undefined} data-tour={l.tour}>
                      {inner}
                    </Link>
                  );
                }
                if (l.anchor) {
                  return (
                    <button
                      key={l.label}
                      className="side-link"
                      onClick={() => goTo(l.anchor!)}
                      aria-current={inView === l.anchor ? "location" : undefined}
                    >
                      {inner}
                    </button>
                  );
                }
                return (
                  <button key={l.label} className="side-link" onClick={l.onClick} aria-current={l.active ? "true" : undefined}>
                    {inner}
                  </button>
                );
              })}
            </div>
          ))}
          {side.foot ? <div className="side-foot">{side.foot}</div> : null}
        </div>
      </aside>

      <main className="main">
        <div className="page">{children}</div>
      </main>
    </>
  );
}

/** The shop-level sidebar: the shop's areas. Counts draw the eye to what needs doing. */
export function shopSide(counts: { requests?: number; stockIssues?: number } = {}): SideConfig {
  return {
    key: "shop",
    groups: [
      {
        label: "Shop",
        links: [
          { label: "Overview", icon: "home", href: "/" },
          { label: "Analytics", icon: "chart", href: "/analytics", tour: "nav-analytics" },
          { label: "Stock", icon: "box", href: "/stock", count: counts.stockIssues || undefined, alert: !!counts.stockIssues, tour: "nav-stock" },
          { label: "Team", icon: "people", href: "/team", count: counts.requests || undefined, alert: !!counts.requests, tour: "nav-team" },
          { label: "Activity", icon: "pulse", href: "/activity", tour: "nav-activity" },
        ],
      },
    ],
  };
}
