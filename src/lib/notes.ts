const WARMUP = /Aufwärmen:\s*([\d]+(?:[.,]\d+)?)\s*kg[^.]*(?:\.\s*|$)/i;

/** Aufwärmgewicht aus den Übungsnotizen ("Aufwärmen: 12,5 kg"). */
export function warmupFromNotes(notes: string | null): number | null {
  const m = notes?.match(WARMUP);
  return m ? Number(m[1].replace(",", ".")) : null;
}

/** Notizen ohne den Aufwärm-Teil, z.B. "Gewicht pro Seite". */
export function hintFromNotes(notes: string | null): string {
  return (notes ?? "").replace(WARMUP, "").trim().replace(/\.$/, "");
}
