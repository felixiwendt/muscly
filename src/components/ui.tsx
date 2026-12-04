"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";

export function PageHeader({
  title,
  kicker,
  back,
  action,
}: {
  title: ReactNode;
  kicker?: string;
  back?: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex items-end justify-between gap-3 pt-3 pb-5">
      <div className="min-w-0">
        {back ? (
          <Link href={back} className="-ml-1 mb-1 inline-flex items-center gap-1 text-sm text-muted">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Zurück
          </Link>
        ) : kicker ? (
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{kicker}</p>
        ) : null}
        <h1 className="truncate text-[28px] font-bold leading-tight tracking-tight">{title}</h1>
      </div>
      {action}
    </header>
  );
}

const variants = {
  primary: "bg-accent text-background font-semibold",
  secondary: "bg-surface border border-border text-foreground font-medium",
  ghost: "text-muted font-medium",
  danger: "bg-red-500/10 text-red-400 font-medium",
};

export function Button({
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants;
  size?: "sm" | "md" | "lg";
}) {
  const sizes = { sm: "h-9 px-3 text-sm rounded-xl", md: "h-12 px-4 rounded-2xl", lg: "h-16 px-5 text-lg rounded-2xl" };
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 transition active:scale-[0.98] disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${className}`}
    />
  );
}

export function Card({ className = "", ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div {...props} className={`rounded-2xl border border-border bg-surface ${className}`} />;
}

export function Empty({ children }: { children: ReactNode }) {
  return <Card className="p-5 text-sm text-muted">{children}</Card>;
}

export function Loading() {
  return (
    <div className="flex flex-col gap-3 pt-16">
      <div className="h-8 w-1/2 animate-pulse rounded-lg bg-surface" />
      <div className="h-24 animate-pulse rounded-2xl bg-surface" />
      <div className="h-24 animate-pulse rounded-2xl bg-surface" />
    </div>
  );
}

export function ErrorBox({ error }: { error: string }) {
  return <Card className="border-red-500/30 p-4 text-sm text-red-400">Fehler: {error}</Card>;
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-2 mt-7 flex items-center justify-between">
      <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{children}</h2>
      {action}
    </div>
  );
}

/** Bottom-Sheet für Formulare und Auswahl. */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center">
      <button aria-label="Schließen" className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="relative flex max-h-[88dvh] w-full max-w-md flex-col rounded-t-3xl border-t border-border bg-background pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h2 className="text-lg font-semibold">{title}</h2>
          <button onClick={onClose} className="text-sm text-muted">
            Fertig
          </button>
        </div>
        <div className="overflow-y-auto px-5 pb-2">{children}</div>
      </div>
    </div>
  );
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`h-12 w-full rounded-xl border border-border bg-surface px-4 text-base outline-none placeholder:text-muted/60 focus:border-accent ${props.className ?? ""}`}
    />
  );
}

const WEIGHT_STEPS = [1.25, 2.5, 5];
const STEP_KEY = "muscly.weightStep";

/**
 * Große Zahleneingabe mit −/+ für Gewicht und Wiederholungen.
 * Man kann auch direkt tippen (z.B. 25,3 von lb-Maschinen). Bei `weightSteps`
 * lässt sich die Schrittweite der Knöpfe wählen (1,25 / 2,5 / 5 kg), sie wird gemerkt.
 */
export function Stepper({
  label,
  value,
  onChange,
  step,
  unit,
  decimals = false,
  compact = false,
  weightSteps = false,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  step: number;
  unit?: string;
  decimals?: boolean;
  compact?: boolean;
  weightSteps?: boolean;
}) {
  const [text, setText] = useState<string | null>(null);
  const [chosen, setChosen] = useState<number>(() => {
    if (!weightSteps || typeof window === "undefined") return step;
    const saved = Number(localStorage.getItem(STEP_KEY));
    return WEIGHT_STEPS.includes(saved) ? saved : step;
  });
  const inc = weightSteps ? chosen : step;
  const btn = `grid shrink-0 place-items-center rounded-xl bg-background text-2xl active:scale-95 ${compact ? "h-12 w-9" : "h-14 w-14"}`;
  const set = (v: number) => {
    setText(null);
    onChange(Math.max(0, Math.round(v * 100) / 100));
  };
  const fmt = (v: number) => (Number.isFinite(v) ? String(v).replace(".", ",") : "");
  return (
    <div className="rounded-2xl border border-border bg-surface p-3">
      <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-muted">{label}</p>
      <div className={`mt-1 flex items-center ${compact ? "gap-1" : "gap-2"}`}>
        <button type="button" onClick={() => set(value - inc)} className={btn} aria-label={`${label} verringern`}>
          −
        </button>
        <div className="flex min-w-0 flex-1 items-baseline justify-center gap-1">
          <input
            inputMode={decimals ? "decimal" : "numeric"}
            value={text ?? fmt(value)}
            onChange={(e) => {
              const raw = e.target.value.replace(/[^\d.,]/g, "");
              setText(raw);
              const v = parseFloat(raw.replace(",", "."));
              onChange(Number.isFinite(v) ? Math.max(0, v) : 0);
            }}
            onFocus={(e) => e.target.select()}
            onBlur={() => setText(null)}
            className={`w-full min-w-0 bg-transparent text-center font-mono font-bold tabular-nums outline-none ${compact ? "text-3xl" : "text-4xl"}`}
          />
          {unit && <span className="text-sm text-muted">{unit}</span>}
        </div>
        <button type="button" onClick={() => set(value + inc)} className={btn} aria-label={`${label} erhöhen`}>
          +
        </button>
      </div>
      {weightSteps && (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted">Schritt</span>
          <div className="grid flex-1 grid-cols-3 gap-1 rounded-xl bg-background p-1">
            {WEIGHT_STEPS.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setChosen(st);
                  localStorage.setItem(STEP_KEY, String(st));
                }}
                className={`h-8 rounded-lg font-mono text-sm tabular-nums ${
                  st === chosen ? "bg-foreground font-semibold text-background" : "text-muted"
                }`}
              >
                {fmt(st)} kg
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function Chevron() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="shrink-0 text-muted">
      <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
