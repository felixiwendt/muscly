"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ExercisePicker } from "@/components/exercise-picker";
import { MuscleIcon } from "@/components/muscle-icon";
import { Button, Card, Chevron, Empty, ErrorBox, Loading, PageHeader, Sheet } from "@/components/ui";
import {
  addWorkoutExercise,
  deleteWorkout,
  finishWorkout,
  getRunningWorkout,
  getWorkout,
  listExercises,
  previousVolumes,
  setExerciseDone,
  setWorkoutSuperset,
  volumeOf,
} from "@/lib/api";
import { groupSupersets } from "@/lib/supersets";
import { duration, kg } from "@/lib/format";
import { useData } from "@/lib/use-data";
import { useNow } from "@/lib/use-now";

export default function TrainingPage() {
  const router = useRouter();
  const { data, error, reload } = useData(async () => {
    const running = await getRunningWorkout();
    const [workout, exercises, prevVol] = await Promise.all([
      running ? getWorkout(running.id) : null,
      listExercises(),
      running ? previousVolumes(running) : null,
    ]);
    return { workout, exercises, prevVol };
  }, []);
  const now = useNow(1000);
  const [picker, setPicker] = useState(false);
  const [ending, setEnding] = useState(false);
  const [busy, setBusy] = useState(false);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const { workout, exercises, prevVol } = data;
  if (!workout) {
    return (
      <div>
        <PageHeader title="Kein Training" back="/" />
        <Empty>
          Gerade läuft kein Training.{" "}
          <Link href="/" className="font-medium text-accent">
            Trainingstag starten
          </Link>
        </Empty>
      </div>
    );
  }

  const exById = new Map(exercises.map((e) => [e.id, e]));
  const items = workout.workout_exercises;
  const done = items.filter((i) => i.completed_at).length;
  const workingSets = items.flatMap((i) => i.workout_sets).filter((s) => !s.is_warmup);

  async function end(discard: boolean) {
    setBusy(true);
    if (discard) await deleteWorkout(workout!.id);
    else await finishWorkout(workout!.id);
    router.push(discard ? "/" : `/training/verlauf/${workout!.id}`);
    // Seite bleibt im Hintergrund erhalten: Dialog schließen und Buttons wieder freigeben.
    setEnding(false);
    setBusy(false);
    await reload();
  }

  return (
    <div>
      <PageHeader
        kicker="Training läuft"
        title={workout.name}
        action={
          <span className="pb-1 font-mono text-2xl font-bold tabular-nums text-accent">
            {duration(now - new Date(workout.started_at).getTime())}
          </span>
        }
      />

      <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-surface">
        <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${items.length ? (done / items.length) * 100 : 0}%` }} />
      </div>

      {prevVol && (
        <p className="-mt-2 mb-4 text-xs text-muted">
          Volumen <span className="font-mono text-foreground tabular-nums">{Math.round(volumeOf(workingSets)).toLocaleString("de-DE")} kg</span>
          {prevVol.total ? ` · letztes Mal ${Math.round(prevVol.total).toLocaleString("de-DE")} kg` : ""}
        </p>
      )}

      <div className="flex flex-col">
        {groupSupersets(items).map((group, gi) => (
          <div key={group[0].id}>
            {gi > 0 && (
              <div className="flex justify-center">
                <button
                  type="button"
                  onClick={async () => {
                    await setWorkoutSuperset(group[0].id, true);
                    await reload();
                  }}
                  className="px-3 py-1.5 text-[11px] text-muted/50 active:text-accent"
                  aria-label="Mit der Übung darüber als Superset verbinden"
                >
                  ⇅ Superset
                </button>
              </div>
            )}
            {group.length > 1 && (
              <div className="mb-1 flex items-center justify-between px-1">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Superset</span>
                <button
                  type="button"
                  className="text-[11px] text-muted"
                  onClick={async () => {
                    await Promise.all(group.slice(1).map((x) => setWorkoutSuperset(x.id, false)));
                    await reload();
                  }}
                >
                  Trennen
                </button>
              </div>
            )}
            <Card className={`divide-y divide-border ${group.length > 1 ? "border-accent/40" : ""}`}>
              {group.map((we) => {
                const ex = exById.get(we.exercise_id);
                const sets = we.workout_sets.filter((s) => !s.is_warmup);
                const top = sets.length ? Math.max(...sets.map((s) => Number(s.weight_kg))) : null;
                const isDone = !!we.completed_at;
                return (
                  <div key={we.id} className={`flex items-center gap-3 p-3 transition ${isDone ? "opacity-55" : ""}`}>
                    <button
                      type="button"
                      aria-label={isDone ? "Als offen markieren" : "Abhaken"}
                      onClick={async () => {
                        await setExerciseDone(we.id, !isDone);
                        await reload();
                      }}
                      className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border-2 transition ${
                        isDone ? "border-accent bg-accent text-background" : "border-border"
                      }`}
                    >
                      {isDone && (
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                          <path d="M5 12l5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </button>
                    <Link href={`/training/uebung/${we.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                      <MuscleIcon id={ex?.muscle_group_id ?? "chest"} size={36} />
                      <span className="min-w-0 flex-1">
                        <span className={`block truncate font-medium ${isDone ? "line-through" : ""}`}>{ex?.name ?? "Übung"}</span>
                        <span className="text-xs text-muted">
                          {sets.length ? `${sets.length} ${sets.length === 1 ? "Satz" : "Sätze"} · ${kg(top)} kg` : "Noch kein Satz"}
                        </span>
                      </span>
                      <Chevron />
                    </Link>
                  </div>
                );
              })}
            </Card>
          </div>
        ))}
      </div>

      <Button variant="ghost" className="mt-2 w-full" onClick={() => setPicker(true)}>
        + Übung hinzufügen
      </Button>

      <Button variant="secondary" size="lg" className="mt-6 w-full" onClick={() => setEnding(true)}>
        Training beenden
      </Button>

      <ExercisePicker
        open={picker}
        onClose={() => setPicker(false)}
        exclude={items.map((i) => i.exercise_id)}
        onPick={async (e) => {
          await addWorkoutExercise(workout.id, e.id, items.length ? Math.max(...items.map((i) => i.position)) + 1 : 0);
          setPicker(false);
          await reload();
        }}
      />

      <Sheet open={ending} onClose={() => setEnding(false)} title="Training beenden?">
        <div className="flex flex-col gap-3 pb-2">
          <p className="text-sm text-muted">
            {duration(now - new Date(workout.started_at).getTime())} · {done}/{items.length} Übungen · {workingSets.length} Sätze
          </p>
          {workingSets.length > 0 && (
            <Button size="lg" disabled={busy} onClick={() => end(false)}>
              Speichern und beenden
            </Button>
          )}
          <Button variant="danger" disabled={busy} onClick={() => end(true)}>
            {workingSets.length > 0 ? "Verwerfen (Sätze löschen)" : "Ohne Sätze verwerfen"}
          </Button>
          <Button variant="ghost" onClick={() => setEnding(false)}>
            Weiter trainieren
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
