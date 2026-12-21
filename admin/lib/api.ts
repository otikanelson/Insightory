// Talks to the Rotara backend. The address comes from NEXT_PUBLIC_API_URL (with /api at the end);
// without it, the live server is used.
export const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "https://insightory-backend.vercel.app/api").replace(/\/+$/, "");

const TOKEN_KEY = "rotara_admin_token";
const USER_KEY = "rotara_admin_user";

export type SessionUser = {
  id: string;
  name: string;
  role: "admin" | "staff";
  storeId: string;
  storeName?: string;
  shopCode?: string;
};

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as SessionUser) : null;
  } catch {
    return null;
  }
}

export function saveSession(token: string, user: SessionUser) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch {
    /* private mode: the session lasts for this tab only */
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  } catch {
    /* nothing to clear */
  }
}

export class ApiError extends Error {
  status: number;
  code?: string;
  constructor(message: string, status: number, code?: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** Fetch JSON from the backend with the owner's session. A 401 signs the owner out. */
export async function api<T = any>(path: string, init: RequestInit & { json?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json", ...(init.headers as Record<string, string>) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  let body = init.body;
  if (init.json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(init.json);
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, { ...init, headers, body });
  } catch {
    throw new ApiError("Can't reach the server. Check your connection.", 0);
  }

  let data: any = null;
  try {
    data = await res.json();
  } catch {
    /* empty or non-JSON body */
  }

  if (res.status === 401 && token) {
    clearSession();
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/signin")) {
      window.location.href = "/signin?expired=1";
    }
  }
  if (!res.ok || (data && data.success === false)) {
    throw new ApiError(data?.error || data?.message || `Request failed (${res.status})`, res.status, data?.code);
  }
  return data as T;
}
