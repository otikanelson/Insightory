import Link from "next/link";
import { ACTIVITY, toneVar } from "@/lib/activity";
import { when } from "@/lib/format";
import type { Activity } from "@/lib/types";
import { Icon } from "./Icon";

/** A feed of activity entries: who did what, and when. */
export function ActivityList({
  items,
  showPerson = true,
  timeOnly = false,
  empty,
}: {
  items: Activity[];
  showPerson?: boolean;
  /** The list sits under a day heading, so show the time without the date. */
  timeOnly?: boolean;
  empty?: string;
}) {
  if (items.length === 0) return <div className="empty">{empty || "Nothing yet."}</div>;
  return (
    <ul className="list">
      {items.map((a) => {
        const meta = ACTIVITY[a.type] || { label: a.type, icon: "pulse", tone: "neutral" };
        const [bg, fg] = toneVar(meta.tone);
        const who = a.role === "admin" ? "You" : a.userName || "Someone";
        return (
          <li className="list-item" key={a._id}>
            <span className="icon-tile" style={{ background: bg, color: fg }}>
              <Icon name={meta.icon} size={16} />
            </span>
            <div className="main-text">
              <div className="t">{a.summary || meta.label}</div>
              <div className="s">
                {showPerson ? (
                  a.role !== "admin" && a.userId ? (
                    <Link href={`/team/${a.userId}`} style={{ color: "var(--accent-ink)", fontWeight: 700 }}>
                      {who}
                    </Link>
                  ) : (
                    who
                  )
                ) : null}
                {showPerson ? ", " : null}
                {timeOnly
                  ? new Date(a.createdAt).toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit", hour12: true }).toLowerCase()
                  : when(a.createdAt)}
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
