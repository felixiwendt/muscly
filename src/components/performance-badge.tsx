/** Leistungsveränderung eines Trainings in Prozent (wie in der Bewertung auf der Detailseite). */
export function PerformanceBadge({ pct, className = "" }: { pct: number | null | undefined; className?: string }) {
  if (pct == null) return null;
  const cls = pct > 0 ? "text-accent" : pct < 0 ? "text-red-400" : "text-muted";
  return (
    <span className={`shrink-0 font-mono text-sm font-semibold tabular-nums ${cls} ${className}`}>
      {pct > 0 ? "▲ +" : pct < 0 ? "▼ " : "= "}
      {pct.toLocaleString("de-DE")} %
    </span>
  );
}
