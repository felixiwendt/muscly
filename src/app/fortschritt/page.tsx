"use client";

import Link from "next/link";
import { MuscleIcon } from "@/components/muscle-icon";
import { Card, Chevron, Empty, ErrorBox, Loading, PageHeader } from "@/components/ui";
import { listExercises, sessionStats } from "@/lib/api";
import { kg, longDate } from "@/lib/format";
import { MUSCLE_GROUPS } from "@/lib/muscles";
import { useData } from "@/lib/use-data";

export default function ProgressPage() {
  const { data, error } = useData(async () => {
    const [ex, stats] = await Promise.all([listExercises(), sessionStats()]);
    return { ex, stats };
  }, []);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;

  const rows = data.ex
    .map((e) => {
      const s = data.stats.filter((r) => r.exercise_id === e.id);
      const last = s.at(-1);
      const first = s[0];
      return { e, count: s.length, last, delta: last && first ? last.top_weight_kg - first.top_weight_kg : 0 };
    })
    .filter((r) => r.count > 0)
    .sort(
      (a, b) =>
        MUSCLE_GROUPS.findIndex((m) => m.id === a.e.muscle_group_id) - MUSCLE_GROUPS.findIndex((m) => m.id === b.e.muscle_group_id) ||
        a.e.name.localeCompare(b.e.name),
    );

  return (
    <div>
      <PageHeader title="Fortschritt" />
      {rows.length === 0 ? (
        <Empty>Sobald du Sätze erfasst hast, siehst du hier pro Übung, wie sich Gewicht und Wiederholungen entwickeln.</Empty>
      ) : (
        <Card className="divide-y divide-border">
          {rows.map(({ e, last, count, delta }) => (
            <Link key={e.id} href={`/fortschritt/${e.id}`} className="flex items-center gap-3 px-3 py-3">
              <MuscleIcon id={e.muscle_group_id} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{e.name}</p>
                <p className="text-xs text-muted">
                  {count} {count === 1 ? "Training" : "Trainings"} · zuletzt {longDate(last!.started_at)}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono font-semibold tabular-nums">{kg(last!.top_weight_kg)} kg</p>
                {delta !== 0 && (
                  <p className={`font-mono text-xs tabular-nums ${delta > 0 ? "text-accent" : "text-muted"}`}>
                    {delta > 0 ? "+" : ""}
                    {kg(delta)} kg
                  </p>
                )}
              </div>
              <Chevron />
            </Link>
          ))}
        </Card>
      )}
    </div>
  );
}
