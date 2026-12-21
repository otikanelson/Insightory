import Link from "next/link";
import { FormEvent, useState } from "react";
import { Icon } from "@/components/Icon";
import { Shell } from "@/components/Shell";
import { api, ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { initials, when } from "@/lib/format";
import type { Staff } from "@/lib/types";
import { useApi } from "@/lib/useApi";

type Pending = { id: string; name: string; requestedAt: string };

export default function Team() {
  const { user } = useAuth();
  const staff = useApi<Staff[]>("/auth/staff");
  const pending = useApi<Pending[]>("/auth/shop/pending");
  const code = useApi<{ shopCode: string }>("/auth/shop/code");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const [adding, setAdding] = useState(false);

  const members = staff.data ?? [];
  const requests = pending.data ?? [];

  async function decide(p: Pending, approve: boolean) {
    setBusy(p.id);
    setMessage(null);
    try {
      if (approve) await api(`/auth/shop/pending/${p.id}/approve`, { method: "POST" });
      else await api(`/auth/shop/pending/${p.id}`, { method: "DELETE" });
      pending.setData(requests.filter((r) => r.id !== p.id));
      if (approve) staff.reload();
      setMessage({ tone: "good", text: approve ? `${p.name} can now sign in.` : `Declined ${p.name}'s request.` });
    } catch (e) {
      setMessage({ tone: "bad", text: e instanceof ApiError ? e.message : "That didn't go through. Try again." });
    } finally {
      setBusy(null);
    }
  }

  async function resetCode() {
    if (!window.confirm("Make a new shop code? The old code will stop working, so anyone joining will need the new one. People already in your team stay signed in.")) return;
    setBusy("code");
    try {
      const res = await api<{ data: { shopCode: string } }>("/auth/shop/code/reset", { method: "POST" });
      code.setData(res.data);
      setMessage({ tone: "good", text: "New shop code made. The old one no longer works." });
    } catch {
      setMessage({ tone: "bad", text: "Couldn't make a new code. Try again." });
    } finally {
      setBusy(null);
    }
  }

  const shopCode = code.data?.shopCode || user?.shopCode;

  return (
    <Shell
      title="Team"
      crumbs={[{ label: "Team", href: "/team" }]}
      side={{
        key: "team",
        back: { label: "Shop", href: "/" },
        kicker: "Team",
        title: user?.storeName || "Your team",
        sub: `${members.length} staff`,
        groups: [
          {
            label: "On this page",
            links: [
              { label: "Members", icon: "people", anchor: "members", count: members.length },
              { label: "Requests", icon: "user", anchor: "requests", count: requests.length || undefined, alert: requests.length > 0 },
              { label: "Shop code", icon: "key", anchor: "code" },
            ],
          },
          ...(members.length
            ? [{ label: "People", links: members.slice(0, 12).map((m) => ({ label: m.name, href: `/team/${m._id}`, icon: "user" })) }]
            : []),
        ],
      }}
    >
      <div className="page-head">
        <div>
          <h1 className="page-title">Team</h1>
          <p className="page-sub">Who works here, and what each person can do.</p>
        </div>
        <div className="page-actions">
          <button className="btn primary" onClick={() => setAdding((v) => !v)} aria-expanded={adding}>
            <Icon name="plus" size={16} /> Add staff
          </button>
        </div>
      </div>

      {message ? (
        <div className={`notice ${message.tone}`} role="status" style={{ marginBottom: 16 }}>
          <Icon name={message.tone === "good" ? "check" : "alert"} size={16} />
          <span>{message.text}</span>
        </div>
      ) : null}

      {adding ? (
        <AddStaff
          onDone={(name) => {
            setAdding(false);
            staff.reload();
            setMessage({ tone: "good", text: `${name} was added. They sign in with your shop code and their PIN.` });
          }}
          onCancel={() => setAdding(false)}
        />
      ) : null}

      <section id="members" className="section">
        <div className="section-head">
          <h2 className="section-title">Members</h2>
          <span className="section-note">Open someone to see what they've done and change what they can do</span>
        </div>
        <div className="card">
          {staff.loading && !staff.data ? (
            <div className="empty">Loading…</div>
          ) : members.length === 0 ? (
            <div className="empty">
              No staff yet. Share your shop code below, or add someone with <strong>Add staff</strong>.
            </div>
          ) : (
            <ul className="list">
              {members.map((m) => {
                const on = Object.values(m.permissions || {}).filter(Boolean).length;
                return (
                  <li key={m._id} style={{ display: "contents" }}>
                    <Link href={`/team/${m._id}`} className="list-item">
                      <span className="avatar">{initials(m.name)}</span>
                      <div className="main-text">
                        <div className="t">{m.name}</div>
                        <div className="s">{m.lastLogin ? `Last signed in ${when(m.lastLogin, { sayToday: true })}` : "Hasn't signed in yet"}</div>
                      </div>
                      <span className="muted hide-sm" style={{ fontSize: 13 }}>
                        {on} of 5 permissions
                      </span>
                      {m.isActive === false ? <span className="badge neutral">Inactive</span> : null}
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      <section id="requests" className="section">
        <div className="section-head">
          <h2 className="section-title">Requests to join</h2>
          <span className="section-note">People who used your shop code</span>
        </div>
        <div className="card">
          {requests.length === 0 ? (
            <div className="empty">No one is waiting.</div>
          ) : (
            <ul className="list">
              {requests.map((p) => (
                <li key={p.id} className="list-item">
                  <span className="avatar">{initials(p.name)}</span>
                  <div className="main-text">
                    <div className="t">{p.name}</div>
                    <div className="s">Asked {when(p.requestedAt, { sayToday: true })}</div>
                  </div>
                  <button className="btn small" disabled={busy === p.id} onClick={() => decide(p, false)}>
                    Decline
                  </button>
                  <button className="btn small primary" disabled={busy === p.id} onClick={() => decide(p, true)}>
                    Let in
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section id="code" className="section">
        <div className="section-head">
          <h2 className="section-title">Shop code</h2>
        </div>
        <div className="card card-pad code-card">
          <div>
            <div className="shop-code mono" aria-label={`Shop code ${shopCode?.split("").join(" ")}`}>
              {shopCode || "······"}
            </div>
            <p className="muted" style={{ margin: "8px 0 0", maxWidth: 460 }}>
              New staff type this code in the Rotara app to ask to join. You decide who gets in, under Requests.
            </p>
          </div>
          <div className="code-actions">
            <button className="btn" onClick={() => shopCode && navigator.clipboard?.writeText(shopCode).then(() => setMessage({ tone: "good", text: "Shop code copied." }))}>
              Copy
            </button>
            <button className="btn danger" disabled={busy === "code"} onClick={resetCode}>
              Make a new code
            </button>
          </div>
        </div>
      </section>
    </Shell>
  );
}

const PERMS: { key: string; label: string }[] = [
  { key: "viewProducts", label: "See products" },
  { key: "processSales", label: "Sell" },
  { key: "scanProducts", label: "Scan barcodes" },
  { key: "addProducts", label: "Add stock" },
  { key: "registerProducts", label: "Register new products" },
];

function AddStaff({ onDone, onCancel }: { onDone: (name: string) => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [perms, setPerms] = useState<Record<string, boolean>>({ viewProducts: true, processSales: true, scanProducts: true, addProducts: false, registerProducts: false });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Enter their name.");
    if (!/^\d{4}$/.test(pin)) return setError("The PIN must be 4 digits.");
    setSaving(true);
    setError("");
    try {
      await api("/auth/staff", { method: "POST", json: { name: name.trim(), pin, permissions: perms } });
      onDone(name.trim());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't add them. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="card card-pad" onSubmit={submit} style={{ marginBottom: 24 }}>
      <div className="card-head" style={{ padding: 0, marginBottom: 14 }}>
        <h2 className="card-title">Add a staff member</h2>
      </div>
      <div className="form-grid">
        <label className="field">
          <span>Name</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoFocus maxLength={60} />
        </label>
        <label className="field">
          <span>Sign-in PIN</span>
          <input className="input mono" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} placeholder="4 digits" />
        </label>
      </div>
      <fieldset className="perm-pick">
        <legend>They can</legend>
        {PERMS.map((p) => (
          <label key={p.key} className="check">
            <input type="checkbox" checked={!!perms[p.key]} onChange={(e) => setPerms({ ...perms, [p.key]: e.target.checked })} />
            {p.label}
          </label>
        ))}
      </fieldset>
      {error ? (
        <div className="notice bad" role="alert" style={{ marginTop: 12 }}>
          <Icon name="alert" size={16} /> <span>{error}</span>
        </div>
      ) : null}
      <div style={{ display: "flex", gap: 8, marginTop: 16 }}>
        <button type="submit" className="btn primary" disabled={saving}>
          {saving ? "Adding…" : "Add staff member"}
        </button>
        <button type="button" className="btn" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
