"use client";

import { useState } from "react";

export type Point = { label: string; value: number; detail?: string };

/**
 * Schlichtes Liniendiagramm für eine Reihe. Tippen/Hovern wählt einen Punkt,
 * dessen Wert oben groß angezeigt wird (statt Zahlen an jedem Punkt).
 */
export function LineChart({ title, points, unit, step = false }: { title: string; points: Point[]; unit: string; step?: boolean }) {
  const [sel, setSel] = useState<number | null>(null);
  const i = sel ?? points.length - 1;
  const cur = points[i];

  const W = 340;
  const H = 150;
  const pad = { l: 30, r: 10, t: 10, b: 22 };
  const vals = points.map((p) => p.value);
  let lo = Math.min(...vals);
  let hi = Math.max(...vals);
  if (hi === lo) {
    lo -= 1;
    hi += 1;
  }
  const span = hi - lo;
  lo = Math.max(0, lo - span * 0.15);
  hi = hi + span * 0.15;
  const x = (k: number) => pad.l + (points.length === 1 ? (W - pad.l - pad.r) / 2 : (k / (points.length - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
  const ticks = niceTicks(lo, hi, 3);

  let d = "";
  points.forEach((p, k) => {
    if (k === 0) d += `M${x(k)},${y(p.value)}`;
    else if (step) d += `H${x(k)}V${y(p.value)}`;
    else d += `L${x(k)},${y(p.value)}`;
  });

  const labelEvery = Math.max(1, Math.ceil(points.length / 5));

  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">{title}</p>
          <p className="mt-1 font-mono text-3xl font-bold tabular-nums">
            {cur ? fmt(cur.value) : "–"}
            <span className="ml-1 text-base font-medium text-muted">{unit}</span>
          </p>
        </div>
        <div className="pb-1 text-right text-xs text-muted">
          <p>{cur?.label}</p>
          {cur?.detail && <p className="whitespace-nowrap font-mono tabular-nums text-foreground/80">{cur.detail}</p>}
        </div>
      </div>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="mt-2 w-full touch-none select-none"
        role="img"
        aria-label={`${title}: ${points.map((p) => `${p.label} ${fmt(p.value)} ${unit}`).join(", ")}`}
        onPointerLeave={() => setSel(null)}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          let best = 0;
          points.forEach((_, k) => {
            if (Math.abs(x(k) - px) < Math.abs(x(best) - px)) best = k;
          });
          setSel(best);
        }}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="var(--border)" strokeWidth="1" />
            <text x={pad.l - 6} y={y(t) + 3.5} textAnchor="end" fontSize="10" fill="var(--muted)" className="font-mono">
              {fmt(t)}
            </text>
          </g>
        ))}
        {points.map((p, k) =>
          k % labelEvery === 0 || k === points.length - 1 ? (
            <text key={k} x={x(k)} y={H - 6} textAnchor="middle" fontSize="10" fill="var(--muted)">
              {p.label}
            </text>
          ) : null,
        )}
        <line x1={x(i)} x2={x(i)} y1={pad.t} y2={H - pad.b} stroke="var(--muted)" strokeOpacity="0.35" strokeDasharray="3 3" />
        <path d={d} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
        {points.map((p, k) => (
          <circle
            key={k}
            cx={x(k)}
            cy={y(p.value)}
            r={k === i ? 5 : 3.5}
            fill={k === i ? "var(--accent)" : "var(--background)"}
            stroke="var(--accent)"
            strokeWidth="2"
          />
        ))}
      </svg>
    </div>
  );
}

function fmt(v: number) {
  return Number.isInteger(v) ? String(v) : v.toLocaleString("de-DE", { maximumFractionDigits: 1 });
}

function niceTicks(lo: number, hi: number, n: number) {
  const raw = (hi - lo) / n;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) ?? raw;
  const out: number[] = [];
  for (let t = Math.ceil(lo / step) * step; t <= hi + 1e-9; t += step) out.push(Math.round(t * 100) / 100);
  return out;
}
