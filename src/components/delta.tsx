/** Veränderung in Prozent gegenüber einem Vergleichswert, grün bei Verbesserung. */
export function Delta({ now, before, className = "" }: { now: number; before: number | null | undefined; className?: string }) {
  if (!before) return null;
  const pct = Math.round(((now - before) / before) * 100);
  const cls = pct > 0 ? "text-accent" : pct < 0 ? "text-red-400" : "text-muted";
  return (
    <span className={`font-mono tabular-nums ${cls} ${className}`}>
      {pct > 0 ? "▲" : pct < 0 ? "▼" : "="} {pct > 0 ? "+" : ""}
      {pct} %
    </span>
  );
}
