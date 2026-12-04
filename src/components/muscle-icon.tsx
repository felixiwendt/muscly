import { KIND_LABEL, muscle } from "@/lib/muscles";
import type { ExerciseKind } from "@/lib/types";

export function MuscleIcon({ id, size = 40 }: { id: string; size?: number }) {
  const m = muscle(id);
  return (
    <span
      title={m.name}
      className="grid shrink-0 place-items-center rounded-xl font-bold"
      style={{
        width: size,
        height: size,
        background: `${m.color}22`,
        color: m.color,
        boxShadow: `inset 0 0 0 1.5px ${m.color}55`,
        fontSize: size * 0.36,
      }}
    >
      {m.short}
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
