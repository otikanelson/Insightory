import { useRouter } from "next/router";
import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import { clearSession, getStoredUser, getToken, SessionUser } from "./api";

type AuthState = { user: SessionUser | null; ready: boolean; signOut: () => void; setUser: (u: SessionUser) => void };
const AuthContext = createContext<AuthState>({ user: null, ready: false, signOut: () => {}, setUser: () => {} });

/** Keeps the owner's session; sends anyone without one to /signin. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const u = getStoredUser();
    setUser(getToken() && u ? u : null);
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const onSignin = router.pathname === "/signin";
    if (!user && !onSignin) router.replace("/signin");
    if (user && onSignin) router.replace("/");
  }, [ready, user, router.pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  const signOut = () => {
    clearSession();
    setUser(null);
    router.replace("/signin");
  };

  return <AuthContext.Provider value={{ user, ready, signOut, setUser }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
