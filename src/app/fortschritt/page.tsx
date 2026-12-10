"use client";

import Link from "next/link";
import { MuscleIcon } from "@/components/muscle-icon";
import { Card, Empty, ErrorBox, Loading, PageHeader } from "@/components/ui";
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
      return { e, s, last, delta: last && first ? last.top_weight_kg - first.top_weight_kg : 0 };
    })
    .filter((r) => r.s.length > 0);
  const groups = MUSCLE_GROUPS.map((m) => ({
    m,
    items: rows.filter((r) => r.e.muscle_group_id === m.id).sort((a, b) => a.e.name.localeCompare(b.e.name)),
  })).filter((g) => g.items.length);

  return (
    <div>
      <PageHeader title="Fortschritt" />
      {rows.length === 0 ? (
        <Empty>Sobald du Sätze erfasst hast, siehst du hier pro Übung, wie sich Gewicht und Wiederholungen entwickeln.</Empty>
      ) : (
        <div className="flex flex-col gap-5">
          {groups.map(({ m, items }) => (
            <section key={m.id}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: m.color }}>
                {m.name}
              </p>
              <Card className="divide-y divide-border">
                {items.map(({ e, s, last, delta }) => (
                  <Link key={e.id} href={`/fortschritt/${e.id}`} className="flex items-center gap-3 px-3 py-2.5">
                    <MuscleIcon id={e.muscle_group_id} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{e.name}</p>
                      <p className="text-xs text-muted">zuletzt {longDate(last!.started_at)}</p>
                    </div>
                    <Sparkline values={s.slice(-12).map((x) => x.est_1rm_kg).filter((v) => v > 0)} />
                    <div className="w-16 text-right">
                      <p className="font-mono font-semibold tabular-nums">{kg(last!.top_weight_kg)} kg</p>
                      <p className={`font-mono text-xs tabular-nums ${delta > 0 ? "text-accent" : "text-muted"}`}>
                        {delta > 0 ? `+${kg(delta)} kg` : delta < 0 ? `${kg(delta)} kg` : `${s.length}×`}
                      </p>
                    </div>
                  </Link>
                ))}
              </Card>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

/** Mini-Verlauf der Leistung (geschätztes 1RM) der letzten Trainings. */
function Sparkline({ values }: { values: number[] }) {
  if (values.length < 2) return <span className="w-12" />;
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * 46 + 1},${hi === lo ? 10 : 18 - ((v - lo) / (hi - lo)) * 16}`)
    .join(" ");
  return (
    <svg width="48" height="20" viewBox="0 0 48 20" aria-hidden className="shrink-0">
      <polyline points={pts} fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
