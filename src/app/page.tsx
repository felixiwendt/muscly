import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function Home() {
  return (
    <div className="flex flex-col gap-8">
      <header className="pt-4">
        <p className="text-sm text-muted">Muscly</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">Bereit fürs Training?</h1>
      </header>

      <button
        type="button"
        disabled
        className="h-16 w-full rounded-2xl bg-accent text-lg font-semibold text-background active:scale-[0.98] transition disabled:opacity-60"
      >
        Training starten
      </button>

      <section>
        <h2 className="mb-3 text-sm font-medium text-muted">Letzte Trainings</h2>
        <div className="rounded-2xl border border-border bg-surface p-5 text-sm text-muted">
          Noch keine Trainings erfasst.
        </div>
      </section>

      <p className="text-xs text-muted">
        Supabase: {isSupabaseConfigured ? "verbunden" : "noch nicht konfiguriert"}
      </p>
    </div>
  );
}
