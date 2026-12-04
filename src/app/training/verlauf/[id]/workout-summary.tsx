"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { MuscleIcon } from "@/components/muscle-icon";
import { Card, ErrorBox, Loading, PageHeader } from "@/components/ui";
import { getWorkout, listExercises } from "@/lib/api";
import { duration, kg, longDate } from "@/lib/format";
import { useData } from "@/lib/use-data";

export function WorkoutSummary() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useData(async () => {
    const [w, ex] = await Promise.all([getWorkout(id), listExercises()]);
    return { w, ex: new Map(ex.map((e) => [e.id, e])) };
  }, [id]);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const { w, ex } = data;
  const sets = w.workout_exercises.flatMap((e) => e.workout_sets).filter((s) => !s.is_warmup);
  const volume = sets.reduce((a, s) => a + Number(s.weight_kg) * s.reps, 0);

  return (
    <div>
      <PageHeader back="/" title={w.name} />
      <p className="-mt-3 mb-5 text-sm text-muted">{longDate(w.started_at)}</p>
      <div className="grid grid-cols-3 gap-2">
        {[
          ["Dauer", w.ended_at ? duration(+new Date(w.ended_at) - +new Date(w.started_at)) : "läuft"],
          ["Sätze", String(sets.length)],
          ["Volumen", `${Math.round(volume).toLocaleString("de-DE")} kg`],
        ].map(([l, v]) => (
          <Card key={l} className="p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted">{l}</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums">{v}</p>
          </Card>
        ))}
      </div>
      <div className="mt-5 flex flex-col gap-2">
        {w.workout_exercises.map((we) => {
          const e = ex.get(we.exercise_id);
          const ws = we.workout_sets.filter((s) => !s.is_warmup);
          return (
            <Link key={we.id} href={`/training/uebung/${we.id}`}>
              <Card className="flex items-start gap-3 p-3">
                <MuscleIcon id={e?.muscle_group_id ?? "chest"} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{e?.name ?? "Übung"}</p>
                  <p className="font-mono text-sm tabular-nums text-muted">
                    {ws.length ? ws.map((s) => `${kg(s.weight_kg)}×${s.reps}`).join("  ") : "keine Sätze"}
                  </p>
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
