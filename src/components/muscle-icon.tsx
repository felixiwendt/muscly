import { KIND_LABEL, muscle } from "@/lib/muscles";
import type { ExerciseKind } from "@/lib/types";

type Part =
  | "head" | "delts" | "chest" | "abs" | "lats" | "lowback"
  | "upperarm" | "forearm" | "hips" | "thigh" | "calf";

/** Welche Körperteile pro Muskelgruppe leuchten und ob von vorn oder hinten gezeigt wird. */
const HIGHLIGHT: Record<string, { view: "front" | "back"; parts: Part[] }> = {
  chest: { view: "front", parts: ["chest"] },
  back: { view: "back", parts: ["lats", "lowback"] },
  shoulders: { view: "front", parts: ["delts"] },
  biceps: { view: "front", parts: ["upperarm"] },
  triceps: { view: "back", parts: ["upperarm"] },
  forearms: { view: "front", parts: ["forearm"] },
  quads: { view: "front", parts: ["thigh"] },
  hamstrings: { view: "back", parts: ["thigh"] },
  glutes: { view: "back", parts: ["hips"] },
  calves: { view: "back", parts: ["calf"] },
  abs: { view: "front", parts: ["abs"] },
};

/** Kleine Körperfigur, die betroffene Muskelgruppe ist farbig hervorgehoben. */
function BodyFigure({ id, color }: { id: string; color: string }) {
  const h = HIGHLIGHT[id] ?? HIGHLIGHT.chest;
  const f = (p: Part) => (h.parts.includes(p) ? color : "currentColor");
  const o = (p: Part) => (h.parts.includes(p) ? 1 : 0.22);
  const sym = (p: Part, el: (x: (v: number) => number) => React.ReactNode) => (
    <g fill={f(p)} opacity={o(p)}>
      {el((v) => v)}
      {el((v) => 32 - v)}
    </g>
  );
  return (
    <svg viewBox="0 0 32 40" width="92%" height="92%" aria-hidden>
      <circle cx="16" cy="4" r="3" fill="currentColor" opacity="0.22" />
      {/* Schultern */}
      {sym("delts", (x) => <circle key={x(9.2)} cx={x(9.2)} cy="10" r="2.6" />)}
      {h.view === "front" ? (
        <>
          {sym("chest", (x) => <rect key={x(0)} x={Math.min(x(11.6), x(15.6))} y="8" width="4" height="5.2" rx="1.6" />)}
          <rect x="12.6" y="14" width="6.8" height="7" rx="1.6" fill={f("abs")} opacity={o("abs")} />
        </>
      ) : (
        <>
          <path d="M11.4 8 H20.6 L19.6 17 H12.4 Z" fill={f("lats")} opacity={o("lats")} />
          <rect x="12.8" y="17.8" width="6.4" height="3.4" rx="1.2" fill={f("lowback")} opacity={o("lowback")} />
        </>
      )}
      {sym("upperarm", (x) => <rect key={x(0)} x={Math.min(x(5.9), x(8.9))} y="12.8" width="3" height="6.6" rx="1.5" />)}
      {sym("forearm", (x) => <rect key={x(0)} x={Math.min(x(5.1), x(7.9))} y="20.2" width="2.8" height="6.4" rx="1.4" />)}
      <rect x="11.8" y="22" width="8.4" height="4" rx="1.8" fill={f("hips")} opacity={o("hips")} />
      {sym("thigh", (x) => <rect key={x(0)} x={Math.min(x(11.8), x(15.6))} y="26.8" width="3.8" height="6.4" rx="1.7" />)}
      {sym("calf", (x) => <rect key={x(0)} x={Math.min(x(12.3), x(15.3))} y="34" width="3" height="5.4" rx="1.4" />)}
    </svg>
  );
}

export function MuscleIcon({ id, size = 40 }: { id: string; size?: number }) {
  const m = muscle(id);
  return (
    <span
      title={m.name}
      className="grid shrink-0 place-items-center rounded-xl text-foreground"
      style={{
        width: size,
        height: size,
        background: `${m.color}1f`,
        boxShadow: `inset 0 0 0 1.5px ${m.color}55`,
      }}
    >
      <BodyFigure id={m.id} color={m.color} />
    </span>
  );
}

export function ExerciseMeta({ muscleId, kind }: { muscleId: string; kind: ExerciseKind }) {
  return (
    <span className="text-xs text-muted">
      {muscle(muscleId).name} · {KIND_LABEL[kind]}
    </span>
  );
}
