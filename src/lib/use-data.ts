"use client";

import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { AuthContext } from "./auth-context";

/** Lädt Daten im Client neu, sobald sich `deps` ändern, und stellt reload() bereit. */
export function useData<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const loadRef = useRef(load);
  useEffect(() => {
    loadRef.current = load;
  });

  const reload = useCallback(async () => {
    try {
      const d = await loadRef.current();
      setData(d);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  const userId = useContext(AuthContext);
  const key = JSON.stringify(deps);
  useEffect(() => {
    if (userId) void reload();
  }, [key, reload, userId]);

  return { data, error, reload };
}

/** Wirft bei Supabase-Fehlern, gibt sonst data zurück. */
export function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}
