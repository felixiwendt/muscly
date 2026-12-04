"use client";

import type { Session } from "@supabase/supabase-js";
import { useEffect, useState, type ReactNode } from "react";
import { AuthContext } from "@/lib/auth-context";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { Button, Input } from "./ui";

/** Zeigt den Login, solange niemand angemeldet ist. Registrierung gibt es bewusst nicht. */
export function AuthGate({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null | undefined>(undefined);

  // iOS (Home-Bildschirm-App) schiebt nach dem Schließen der Tastatur manchmal die ganze
  // Seite nach oben und lässt sie dort. Das Fenster selbst scrollt in dieser App nie,
  // also setzen wir es zurück, sobald kein Eingabefeld mehr aktiv ist.
  useEffect(() => {
    const reset = () =>
      setTimeout(() => {
        const a = document.activeElement;
        if (!(a instanceof HTMLInputElement || a instanceof HTMLTextAreaElement) && (window.scrollY || window.scrollX)) {
          window.scrollTo(0, 0);
        }
      }, 120);
    document.addEventListener("focusout", reset);
    window.visualViewport?.addEventListener("resize", reset);
    return () => {
      document.removeEventListener("focusout", reset);
      window.visualViewport?.removeEventListener("resize", reset);
    };
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    const supabase = createClient();
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => data.subscription.unsubscribe();
  }, []);

  if (!isSupabaseConfigured) {
    return <p className="pt-20 text-center text-sm text-muted">Supabase ist noch nicht konfiguriert.</p>;
  }
  // children werden immer gerendert (Next.js braucht sie fürs Prerendering),
  // laden ihre Daten aber erst, wenn ein Nutzer angemeldet ist.
  return (
    <AuthContext.Provider value={session === undefined ? undefined : (session?.user.id ?? null)}>
      <div hidden={!session} className="contents [&[hidden]]:hidden">
        {children}
      </div>
      {session === null && <Login />}
    </AuthContext.Provider>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    if (error) setError(error.message === "Invalid login credentials" ? "E-Mail oder Passwort falsch." : error.message);
    setBusy(false);
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col justify-center bg-background px-6">
      <div className="mx-auto w-full max-w-sm">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Muscly</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">Anmelden</h1>
        <form onSubmit={submit} className="mt-8 flex flex-col gap-3">
          <Input type="email" autoComplete="email" placeholder="E-Mail" value={email} onChange={(e) => setEmail(e.target.value)} />
          <Input
            type="password"
            autoComplete="current-password"
            placeholder="Passwort"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {error && <p className="text-sm text-red-400">{error}</p>}
          <Button type="submit" size="lg" disabled={busy || !email || !password} className="mt-2">
            Los geht&apos;s
          </Button>
        </form>
      </div>
    </div>
  );
}
