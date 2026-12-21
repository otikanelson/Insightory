import Head from "next/head";
import { useRouter } from "next/router";
import { FormEvent, useEffect, useRef, useState } from "react";
import { api, saveSession, SessionUser } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { initials } from "@/lib/format";

type Person = { id: string; name: string; role: "admin" | "staff"; pending?: boolean };
type Shop = { storeName: string; shopCode: string; team: Person[] };

const CODE_CHARS = /[^ABCDEFGHJKMNPQRSTUVWXYZ23456789]/g;

/** Owner sign-in: shop code, then your name, then your PIN. */
export default function SignIn() {
  const router = useRouter();
  const { setUser } = useAuth();
  const [step, setStep] = useState<"code" | "who" | "pin">("code");
  const [code, setCode] = useState("");
  const [shop, setShop] = useState<Shop | null>(null);
  const [owner, setOwner] = useState<Person | null>(null);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pinRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (router.query.expired) setError("You were signed out. Sign in again.");
  }, [router.query.expired]);

  useEffect(() => {
    if (step === "pin") pinRef.current?.focus();
  }, [step]);

  const findShop = async (e: FormEvent) => {
    e.preventDefault();
    if (code.length !== 6) return setError("Shop codes have 6 characters.");
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ data: Shop }>(`/auth/shops/${code}`);
      const owners = res.data.team.filter((p) => p.role === "admin");
      if (owners.length === 0) throw new Error("This shop has no owner account.");
      setShop(res.data);
      if (owners.length === 1) {
        setOwner(owners[0]);
        setStep("pin");
      } else {
        setStep("who");
      }
    } catch (err: any) {
      setError(err?.status === 404 ? "No shop has that code. Check it in the app under Settings, Team." : err.message);
    } finally {
      setBusy(false);
    }
  };

  const signIn = async (e: FormEvent) => {
    e.preventDefault();
    if (!owner || pin.length !== 4) return;
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ data: { user: SessionUser & { securityPin?: string }; sessionToken: string } }>("/auth/login", {
        method: "POST",
        json: { userId: owner.id, pin, storeName: shop?.storeName },
      });
      const u = res.data.user;
      if (u.role !== "admin") throw new Error("Only the shop owner can use the dashboard.");
      const user: SessionUser = {
        id: u.id,
        name: u.name,
        role: u.role,
        storeId: u.storeId,
        storeName: u.storeName || shop?.storeName,
        shopCode: u.shopCode || shop?.shopCode,
      };
      saveSession(res.data.sessionToken, user);
      setUser(user); // AuthProvider moves to the overview once the user is set.
    } catch (err: any) {
      setPin("");
      setError(err?.status === 401 ? "That PIN isn't right. Try again." : err.message);
    } finally {
      setBusy(false);
    }
  };

  const owners = shop?.team.filter((p) => p.role === "admin") ?? [];

  return (
    <>
      <Head>
        <title>Sign in · Rotara</title>
      </Head>
      <div className="signin">
        <div className="signin-side">
          <div className="brand">
            <img src="/mark.png" alt="" style={{ width: 30, height: 30, borderRadius: 8 }} />
            Rotara
          </div>
          <div>
            <h1>Your whole shop, on one screen.</h1>
            <p>Sales, stock and what your staff are doing, with the same numbers as the app on your phone.</p>
          </div>
          <p style={{ fontSize: 13 }}>For shop owners. Staff use the Rotara app.</p>
        </div>

        <div className="signin-form">
          <div className="signin-card">
            {step === "code" ? (
              <form onSubmit={findShop}>
                <h2>Sign in</h2>
                <p className="muted" style={{ margin: 0 }}>
                  Enter your shop code. It&apos;s in the app under Settings, Team.
                </p>
                <label htmlFor="code">Shop code</label>
                <input
                  id="code"
                  className="input code-input"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase().replace(CODE_CHARS, "").slice(0, 6))}
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  inputMode="text"
                  placeholder="K7MQ2P"
                  autoFocus
                />
                {error ? <p className="notice bad" style={{ marginTop: 14 }}>{error}</p> : null}
                <button className="btn primary block" style={{ marginTop: 18 }} disabled={busy || code.length !== 6}>
                  {busy ? "Looking…" : "Continue"}
                </button>
              </form>
            ) : null}

            {step === "who" && shop ? (
              <div>
                <h2>{shop.storeName}</h2>
                <p className="muted" style={{ margin: "0 0 8px" }}>Who&apos;s signing in?</p>
                {owners.map((p) => (
                  <button
                    key={p.id}
                    className="person"
                    onClick={() => {
                      setOwner(p);
                      setStep("pin");
                    }}
                  >
                    <span className="avatar">{initials(p.name)}</span>
                    <strong>{p.name}</strong>
                  </button>
                ))}
                <p style={{ marginTop: 18 }}>
                  <button className="link-btn" onClick={() => setStep("code")}>Use another shop code</button>
                </p>
              </div>
            ) : null}

            {step === "pin" && owner ? (
              <form onSubmit={signIn}>
                <h2>Hi, {owner.name.split(" ")[0]}</h2>
                <p className="muted" style={{ margin: 0 }}>
                  Enter your 4-digit PIN for {shop?.storeName}.
                </p>
                <label htmlFor="pin">PIN</label>
                <input
                  id="pin"
                  ref={pinRef}
                  className="input pin-input"
                  type="password"
                  inputMode="numeric"
                  autoComplete="current-password"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                />
                {error ? <p className="notice bad" style={{ marginTop: 14 }}>{error}</p> : null}
                <button className="btn primary block" style={{ marginTop: 18 }} disabled={busy || pin.length !== 4}>
                  {busy ? "Signing in…" : "Sign in"}
                </button>
                <p style={{ marginTop: 18 }}>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => {
                      setPin("");
                      setError(null);
                      setStep(owners.length > 1 ? "who" : "code");
                    }}
                  >
                    Back
                  </button>
                </p>
              </form>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
