"use client";

import { useParams } from "next/navigation";
import { LineChart } from "@/components/line-chart";
import { ExerciseMeta, MuscleIcon } from "@/components/muscle-icon";
import { Card, Empty, ErrorBox, Loading, PageHeader, SectionTitle } from "@/components/ui";
import { e1rmOf, getExercise, sessionStats, workingSetsByWorkout } from "@/lib/api";
import { kg, longDate, shortDate } from "@/lib/format";
import { useData } from "@/lib/use-data";

export function ExerciseProgress() {
  const { id } = useParams<{ id: string }>();
  const { data, error } = useData(async () => {
    const [ex, stats, sets] = await Promise.all([getExercise(id), sessionStats(id), workingSetsByWorkout(id)]);
    return { ex, stats, sets };
  }, [id]);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const { ex, stats, sets } = data;

  const lastBlock = stats.at(-1)?.weight_block;
  const block = stats.filter((s) => s.weight_block === lastBlock);
  const blockWeight = block[0]?.top_weight_kg;
  const repsAt = (workoutId: string, w: number) =>
    (sets.get(workoutId) ?? []).filter((s) => s.weight_kg === w).map((s) => s.reps);
  const bestSet = (workoutId: string) =>
    (sets.get(workoutId) ?? [])
      .filter((s) => s.reps > 0)
      .reduce<{ weight_kg: number; reps: number } | null>(
        (b, s) => (!b || s.weight_kg * (1 + s.reps / 30) > b.weight_kg * (1 + b.reps / 30) ? s : b),
        null,
      );
  const scores = stats
    .map((s) => {
      const score = e1rmOf((sets.get(s.workout_id) ?? []).map((x) => ({ ...x, is_warmup: false })));
      const b = bestSet(s.workout_id);
      return {
        label: shortDate(s.started_at),
        value: Math.round(score * 10) / 10,
        detail: b ? `${kg(b.weight_kg)}\u00a0kg\u00a0×\u00a0${b.reps}` : "",
      };
    })
    .filter((p) => p.value > 0);

  return (
    <div>
      <PageHeader back="/fortschritt" title={ex.name} />
      <div className="-mt-3 mb-6 flex items-center gap-2">
        <MuscleIcon id={ex.muscle_group_id} size={22} />
        <ExerciseMeta muscleId={ex.muscle_group_id} kind={ex.kind} />
      </div>

      {stats.length === 0 ? (
        <Empty>Für diese Übung gibt es noch keine Sätze.</Empty>
      ) : (
        <div className="flex flex-col gap-4">
          <Card className="p-4">
            <LineChart title="Leistung (geschätztes 1RM)" unit="kg" points={scores} />
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Score pro Training aus deinem besten Arbeitssatz: Gewicht × (1 + Wdh/30). Mehr Gewicht oder mehr Wiederholungen lassen
              ihn steigen. Das ist derselbe Wert, mit dem die Leistung eines Trainings bewertet wird.
            </p>
          </Card>

          <Card className="p-4">
            <LineChart
              title={`Ø Wdh bei ${kg(blockWeight)} kg`}
              unit="Wdh"
              points={block.map((s) => {
                const reps = repsAt(s.workout_id, s.top_weight_kg);
                return {
                  label: shortDate(s.started_at),
                  value: Math.round((reps.reduce((a, b) => a + b, 0) / Math.max(1, reps.length)) * 10) / 10,
                  detail: reps.join(" · "),
                };
              })}
            />
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Durchschnittliche Wiederholungen pro Arbeitssatz mit {kg(blockWeight)} kg, seit du zuletzt das Gewicht geändert hast
              {block.length > 1 ? ` (${block.length} Trainings)` : ""}. So bleiben Trainings vergleichbar, auch wenn du mal einen Satz mehr
              oder weniger machst. Steigt die Linie, ist es Zeit fürs nächste Gewicht.
            </p>
          </Card>

          <Card className="p-4">
            <LineChart
              title="Arbeitsgewicht"
              unit="kg"
              step
              points={stats.map((s) => ({
                label: shortDate(s.started_at),
                value: s.top_weight_kg,
                detail: `${s.sets_at_top}× · ${repsAt(s.workout_id, s.top_weight_kg).join("/")} Wdh`,
              }))}
            />
            <p className="mt-3 text-xs leading-relaxed text-muted">Schwerstes Gewicht pro Training, über den gesamten Verlauf.</p>
          </Card>

          <SectionTitle>Trainings</SectionTitle>
          <Card className="divide-y divide-border">
            {[...stats].reverse().map((s) => (
              <div key={s.workout_id} className="flex items-center justify-between gap-3 px-4 py-3">
                <span className="text-sm text-muted">{longDate(s.started_at)}</span>
                <span className="font-mono text-sm tabular-nums">
                  {(sets.get(s.workout_id) ?? []).map((x) => `${kg(x.weight_kg)}×${x.reps}`).join("  ")}
                </span>
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
}
