import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "./api";

/** Load one endpoint. Returns the response's `data`, plus loading/error and a reload function. */
export function useApi<T = any>(path: string | null, pick: (body: any) => T = (b) => b?.data) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(!!path);
  const pickRef = useRef(pick);
  pickRef.current = pick;

  const load = useCallback(async () => {
    if (!path) return;
    setLoading(true);
    try {
      const body = await api(path);
      setData(pickRef.current(body));
      setError(null);
    } catch (e: any) {
      setError(e?.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, error, loading, reload: load, setData };
}
