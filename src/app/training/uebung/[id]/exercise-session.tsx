"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ExerciseMeta, MuscleIcon } from "@/components/muscle-icon";
import { Button, Card, ErrorBox, Loading, PageHeader, SectionTitle, Sheet, Stepper } from "@/components/ui";
import { addSet, deleteSet, getTarget, getWorkoutExercise, lastSets, setExerciseDone, updateSet } from "@/lib/api";
import { duration, kg, longDate } from "@/lib/format";
import type { WorkoutSet } from "@/lib/types";
import { useData } from "@/lib/use-data";
import { useNow } from "@/lib/use-now";

type Phase = { weId: string; warmup: boolean; startedAt: string; step: "running" | "entry"; endedAt?: string };
const KEY = "muscly.activeSet";

function readPhase(weId: string): Phase | null {
  try {
    const p = JSON.parse(localStorage.getItem(KEY) ?? "null") as Phase | null;
    return p?.weId === weId ? p : null;
  } catch {
    return null;
  }
}

export function ExerciseSession() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, reload } = useData(async () => {
    const we = await getWorkoutExercise(id);
    const [last, target] = await Promise.all([
      lastSets(we.exercise_id, we.workout_id),
      getTarget(we.workouts.plan_day_id, we.exercise_id),
    ]);
    we.workout_sets.sort((a, b) => a.set_number - b.set_number);
    return { we, last, target };
  }, [id]);

  const [phase, setPhaseState] = useState<Phase | null>(() => (typeof window === "undefined" ? null : readPhase(id)));
  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(0);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<WorkoutSet | null>(null);
  const now = useNow(1000);

  function setPhase(p: Phase | null) {
    if (p) localStorage.setItem(KEY, JSON.stringify(p));
    else localStorage.removeItem(KEY);
    setPhaseState(p);
  }

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const { we, last, target } = data;
  const ex = we.exercises;
  const running = !we.workouts.ended_at;
  const working = we.workout_sets.filter((s) => !s.is_warmup);
  const warmups = we.workout_sets.filter((s) => s.is_warmup);
  const nextNo = working.length + 1;

  // Vorbefüllung: Stand vom letzten Training für diesen Satz, Gewicht folgt einer Änderung von heute.
  const prev = working.at(-1);
  const ref = last[working.length] ?? last.at(-1);
  const suggestion = {
    weight: prev ? Number(prev.weight_kg) : (ref?.weight_kg ?? 0),
    reps: ref?.reps ?? prev?.reps ?? target?.target_reps_min ?? 8,
  };

  const lastDone = we.workout_sets.at(-1);
  const restMs = lastDone && !phase && now ? now - new Date(lastDone.completed_at).getTime() : null;

  function start(warmup: boolean) {
    setPhase({ weId: id, warmup, startedAt: new Date().toISOString(), step: "running" });
  }

  async function finishRunning() {
    if (!phase) return;
    if (phase.warmup) {
      setBusy(true);
      await addSet({
        workout_exercise_id: id,
        set_number: we.workout_sets.length + 1,
        is_warmup: true,
        weight_kg: 0,
        reps: 0,
        started_at: phase.startedAt,
      });
      setPhase(null);
      await reload();
      setBusy(false);
      return;
    }
    setWeight(suggestion.weight);
    setReps(suggestion.reps);
    setPhase({ ...phase, step: "entry", endedAt: new Date().toISOString() });
  }

  async function saveSet() {
    if (!phase) return;
    setBusy(true);
    await addSet({
      workout_exercise_id: id,
      set_number: (we.workout_sets.at(-1)?.set_number ?? 0) + 1,
      is_warmup: false,
      weight_kg: weight,
      reps,
      started_at: phase.startedAt,
    });
    setPhase(null);
    await reload();
    setBusy(false);
  }

  // ------------------------------------------------ Satz läuft
  if (phase?.step === "running") {
    return (
      <div className="flex min-h-[calc(100dvh-14rem)] flex-col">
        <PageHeader kicker={ex.name} title={phase.warmup ? "Aufwärmen" : `Satz ${nextNo}`} />
        <div className="flex flex-1 flex-col items-center justify-center gap-3">
          <p className="font-mono text-7xl font-bold tabular-nums">{duration(now - new Date(phase.startedAt).getTime())}</p>
          {!phase.warmup && (
            <p className="text-lg text-muted">
              Ziel:{" "}
              <span className="font-semibold text-foreground">
                {suggestion.weight > 0 ? `${kg(suggestion.weight)} kg × ${suggestion.reps}` : `${suggestion.reps} Wdh`}
              </span>
            </p>
          )}
        </div>
        <Button size="lg" className="w-full" disabled={busy} onClick={finishRunning}>
          Fertig
        </Button>
        <Button variant="ghost" className="mt-2 w-full" onClick={() => setPhase(null)}>
          Abbrechen
        </Button>
      </div>
    );
  }

  // ------------------------------------------------ Werte eintragen
  if (phase?.step === "entry") {
    const changed = weight !== suggestion.weight || reps !== suggestion.reps;
    return (
      <div>
        <PageHeader kicker={ex.name} title={`Satz ${nextNo} geschafft`} />
        <div className="flex flex-col gap-3">
          <Stepper label="Gewicht" unit="kg" value={weight} onChange={setWeight} step={2.5} decimals />
          <Stepper label="Wiederholungen" value={reps} onChange={setReps} step={1} />
        </div>
        <Button size="lg" className="mt-6 w-full" disabled={busy} onClick={saveSet}>
          {changed ? "Speichern" : "Passt so"}
        </Button>
        <Button variant="ghost" className="mt-2 w-full" onClick={() => setPhase({ ...phase, step: "running" })}>
          Zurück zum Satz
        </Button>
      </div>
    );
  }

  // ------------------------------------------------ Übersicht der Übung
  return (
    <div>
      <PageHeader back={running ? "/training" : `/training/verlauf/${we.workout_id}`} title={ex.name} />
      <div className="-mt-3 mb-5 flex items-center gap-2">
        <MuscleIcon id={ex.muscle_group_id} size={22} />
        <ExerciseMeta muscleId={ex.muscle_group_id} kind={ex.kind} />
        {target?.target_sets && (
          <span className="text-xs text-muted">
            · Ziel {target.target_sets} ×{" "}
            {target.target_reps_min
              ? target.target_reps_max && target.target_reps_max !== target.target_reps_min
                ? `${target.target_reps_min}–${target.target_reps_max}`
                : target.target_reps_min
              : "?"}
          </span>
        )}
      </div>

      <Card className="p-4">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
          Letztes Mal{last[0] && ` · ${longDate(last[0].workout_started_at)}`}
        </p>
        {last.length ? (
          <div className="mt-2 flex flex-wrap gap-2">
            {last.map((s, i) => (
              <span key={i} className="rounded-lg bg-background px-2.5 py-1 font-mono text-sm tabular-nums">
                {kg(s.weight_kg)} × {s.reps}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-1 text-sm text-muted">Noch keine Daten – das erste Mal.</p>
        )}
      </Card>

      <SectionTitle>Heute</SectionTitle>
      {we.workout_sets.length === 0 ? (
        <p className="text-sm text-muted">Noch kein Satz.</p>
      ) : (
        <Card className="divide-y divide-border">
          {warmups.length > 0 && (
            <div className="flex items-center justify-between px-4 py-3 text-sm text-muted">
              <span>Aufwärmen</span>
              <span>{warmups.length}× erledigt</span>
            </div>
          )}
          {working.map((s, i) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setEditing(s)}
              className="flex w-full items-center justify-between px-4 py-3 text-left"
            >
              <span className="text-sm text-muted">Satz {i + 1}</span>
              <span className="font-mono text-lg font-semibold tabular-nums">
                {kg(s.weight_kg)} kg × {s.reps}
              </span>
            </button>
          ))}
        </Card>
      )}

      {running && (
        <>
          {restMs !== null && restMs < 15 * 60_000 && (
            <p className="mt-5 text-center text-sm text-muted">
              Pause <span className="font-mono font-semibold tabular-nums text-foreground">{duration(restMs)}</span>
            </p>
          )}
          <div className="mt-5 flex flex-col gap-2">
            <Button size="lg" className="w-full" onClick={() => start(false)}>
              Satz {nextNo} starten
            </Button>
            {working.length === 0 && (
              <Button variant="secondary" className="w-full" onClick={() => start(true)}>
                Aufwärmsatz
              </Button>
            )}
            {working.length > 0 && !we.completed_at && (
              <Button
                variant="secondary"
                className="w-full"
                onClick={async () => {
                  await setExerciseDone(id, true);
                  router.push("/training");
                }}
              >
                Übung abschließen
              </Button>
            )}
          </div>
        </>
      )}

      {editing && <EditSet key={editing.id} set={editing} onClose={() => setEditing(null)} onSaved={reload} />}
    </div>
  );
}

function EditSet({ set, onClose, onSaved }: { set: WorkoutSet; onClose: () => void; onSaved: () => Promise<void> }) {
  const [weight, setWeight] = useState(Number(set.weight_kg));
  const [reps, setReps] = useState(set.reps);
  return (
    <Sheet open onClose={onClose} title="Satz bearbeiten">
      <div className="flex flex-col gap-3 pb-2">
        <Stepper label="Gewicht" unit="kg" value={weight} onChange={setWeight} step={2.5} decimals />
        <Stepper label="Wiederholungen" value={reps} onChange={setReps} step={1} />
        <Button
          className="mt-2"
          onClick={async () => {
            await updateSet(set.id, { weight_kg: weight, reps });
            await onSaved();
            onClose();
          }}
        >
          Speichern
        </Button>
        <Button
          variant="danger"
          onClick={async () => {
            await deleteSet(set.id);
            await onSaved();
            onClose();
          }}
        >
          Satz löschen
        </Button>
      </div>
    </Sheet>
  );
}
