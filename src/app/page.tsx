"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MuscleIcon } from "@/components/muscle-icon";
import { PerformanceBadge } from "@/components/performance-badge";
import { TrainingCalendar } from "@/components/training-calendar";
import { Button, Card, Chevron, Empty, ErrorBox, Loading, SectionTitle } from "@/components/ui";
import { getRunningWorkout, listExercises, listPlans, performanceByWorkout, recentWorkouts, startWorkout, workoutsOfDay } from "@/lib/api";
import { duration, longDate } from "@/lib/format";
import { useData } from "@/lib/use-data";
import { useNow } from "@/lib/use-now";

export default function Home() {
  const router = useRouter();
  const { data, error } = useData(async () => {
    const [plans, running, recent, exercises] = await Promise.all([
      listPlans(),
      getRunningWorkout(),
      recentWorkouts(5),
      listExercises(),
    ]);
    const perf = await performanceByWorkout(recent);
    return { plan: plans.find((p) => p.is_active) ?? plans[0], running, recent, exercises, perf };
  }, []);
  const [starting, setStarting] = useState<string | null>(null);
  // Filter "Letzte Trainings" nach Trainingstag: null = wie bisher die letzten 5.
  const [dayFilter, setDayFilter] = useState<string | null>(null);
  const filterDay = data?.plan?.plan_days.find((d) => d.id === dayFilter);
  const filtered = useData(
    async () => {
      if (!filterDay) return null;
      const list = await workoutsOfDay(filterDay);
      return { dayId: filterDay.id, list, perf: await performanceByWorkout(list) };
    },
    [filterDay?.id],
  );
  const now = useNow(data?.running ? 1000 : 0);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const { plan, running, recent, exercises, perf } = data;
  const exById = new Map(exercises.map((e) => [e.id, e]));

  return (
    <div>

      {running && (
        <Link href="/training">
          <Card className="mt-4 flex items-center justify-between border-accent/40 bg-accent/10 p-5">
            <div>
              <p className="text-sm text-muted">Aktuelles Training</p>
              <p className="text-xl font-semibold">{running.name}</p>
            </div>
            <span className="font-mono text-2xl font-bold tabular-nums text-accent">
              {duration(now - new Date(running.started_at).getTime())}
            </span>
          </Card>
        </Link>
      )}

      <SectionTitle action={plan && <Link href={`/plaene/${plan.id}`} className="text-xs text-muted">Bearbeiten</Link>}>
        {plan ? plan.name : "Trainingstage"}
      </SectionTitle>
      {!plan ? (
        <Empty>
          Noch kein Trainingsplan.{" "}
          <Link href="/plaene" className="font-medium text-accent">
            Plan erstellen
          </Link>
        </Empty>
      ) : plan.plan_days.length === 0 ? (
        <Empty>Dieser Plan hat noch keine Trainingstage.</Empty>
      ) : (
        <div className="flex flex-col gap-3">
          {plan.plan_days.map((day) => {
            const last = recent.find((w) => w.plan_day_id === day.id);
            const muscles = [...new Set(day.plan_day_exercises.map((x) => exById.get(x.exercise_id)?.muscle_group_id).filter(Boolean))] as string[];
            return (
              <Card key={day.id} className="p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-lg font-semibold">{day.name}</p>
                    <p className="text-xs text-muted">
                      {day.plan_day_exercises.length} Übungen
                      {last && ` · zuletzt ${longDate(last.started_at)}`}
                    </p>
                  </div>
                  <div className="flex -space-x-1.5">
                    {muscles.slice(0, 4).map((m) => (
                      <MuscleIcon key={m} id={m} size={26} />
                    ))}
                  </div>
                </div>
                {!running && day.plan_day_exercises.length === 0 && (
                  <Link href={`/plaene/${plan.id}`} className="mt-3 block text-sm font-medium text-accent">
                    + Übungen hinzufügen
                  </Link>
                )}
                {!running && day.plan_day_exercises.length > 0 && (
                  <Button
                    className="mt-4 w-full"
                    disabled={!!starting}
                    onClick={async () => {
                      setStarting(day.id);
                      try {
                        await startWorkout(day);
                        router.push("/training");
                        // Next.js hält besuchte Seiten im Hintergrund am Leben: Zustand zurücksetzen.
                        setStarting(null);
                      } catch (e) {
                        alert(e instanceof Error ? e.message : String(e));
                        setStarting(null);
                      }
                    }}
                  >
                    {starting === day.id ? "Startet …" : "Training starten"}
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <div className="mt-7">
        <TrainingCalendar />
      </div>

      {recent.length > 0 && (
        <>
          <SectionTitle>{filterDay ? `Alle Trainings · ${filterDay.name}` : "Letzte Trainings"}</SectionTitle>
          {plan && plan.plan_days.length > 1 && (
            <div className="-mx-5 mb-3 flex gap-2 overflow-x-auto px-5 pb-1">
              {[null, ...plan.plan_days.map((d) => d.id)].map((id) => {
                const on = id === dayFilter;
                return (
                  <button
                    key={id ?? "alle"}
                    type="button"
                    onClick={() => setDayFilter(id)}
                    className={`h-9 shrink-0 rounded-full border px-3 text-sm transition ${
                      on ? "border-accent bg-accent/15 text-accent" : "border-border text-foreground"
                    }`}
                  >
                    {id ? plan.plan_days.find((d) => d.id === id)?.name : "Alle"}
                  </button>
                );
              })}
            </div>
          )}
          {filtered.error ? (
            <ErrorBox error={filtered.error} />
          ) : filterDay && filtered.data?.dayId !== filterDay.id ? (
            <div className="h-32 animate-pulse rounded-2xl bg-surface" />
          ) : filterDay && filtered.data?.list.length === 0 ? (
            <Empty>Noch kein Training an diesem Tag.</Empty>
          ) : (
            <Card className="divide-y divide-border">
              {(filterDay && filtered.data ? filtered.data.list : recent).map((w) => {
                const sets = w.workout_exercises.flatMap((e) => e.workout_sets).filter((s) => !s.is_warmup);
                const mins = w.ended_at ? Math.round((+new Date(w.ended_at) - +new Date(w.started_at)) / 60000) : 0;
                return (
                  <Link key={w.id} href={`/training/verlauf/${w.id}`} className="flex items-center justify-between gap-3 px-4 py-3">
                    <div>
                      <p className="font-medium">{w.name}</p>
                      <p className="text-xs text-muted">
                        {longDate(w.started_at)} · {mins} min · {sets.length} Sätze
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <PerformanceBadge pct={(filterDay && filtered.data ? filtered.data.perf : perf).get(w.id)} />
                      <Chevron />
                    </div>
                  </Link>
                );
              })}
            </Card>
          )}
        </>
      )}
    </div>
  );
}
