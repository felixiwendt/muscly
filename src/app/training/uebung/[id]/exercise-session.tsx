"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ExerciseMeta, MuscleIcon } from "@/components/muscle-icon";
import { Button, Card, ErrorBox, Loading, PageHeader, SectionTitle, Sheet, Stepper } from "@/components/ui";
import { addSet, deleteSet, exerciseHistory, getWorkoutExercise, setExerciseDone, updateSet } from "@/lib/api";
import { duration, kg, longDate } from "@/lib/format";
import { hintFromNotes, warmupFromNotes } from "@/lib/notes";
import type { WorkoutSet } from "@/lib/types";
import { useData } from "@/lib/use-data";
import { useNow } from "@/lib/use-now";

type Phase = { weId: string; warmup: boolean; startedAt: string; step: "running" | "entry"; weight?: number };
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
    const history = await exerciseHistory(we.exercise_id, we.workout_id);
    we.workout_sets.sort((a, b) => a.set_number - b.set_number);
    return { we, ...history };
  }, [id]);

  const [phase, setPhaseState] = useState<Phase | null>(() => (typeof window === "undefined" ? null : readPhase(id)));
  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(0);
  const [warmupOverride, setWarmupOverride] = useState<number | null>(null);
  const [editWarmup, setEditWarmup] = useState(false);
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
  const { we, last, warmupWeight } = data;
  const ex = we.exercises;
  const running = !we.workouts.ended_at;
  const working = we.workout_sets.filter((s) => !s.is_warmup);
  const warmups = we.workout_sets.filter((s) => s.is_warmup);
  const warmupDone = warmups.length > 0;
  const nextNo = working.length + 1;
  const hint = hintFromNotes(ex.notes);

  // Zielgewichte: Aufwärmen wie zuletzt, Arbeitssätze wie heute bzw. beim letzten Mal.
  const warmupTarget = warmupOverride ?? warmupWeight ?? warmupFromNotes(ex.notes);
  const prev = working.at(-1);
  const workTarget = prev ? Number(prev.weight_kg) : last.length ? Math.max(...last.map((s) => s.weight_kg)) : null;
  const ref = last[working.length] ?? last.at(-1);
  const suggestedReps = ref?.reps ?? prev?.reps ?? 8;

  const nextIsWarmup = !warmupDone && working.length === 0;
  const lastDone = we.workout_sets.at(-1);
  const restMs = lastDone && !phase && now ? now - new Date(lastDone.completed_at).getTime() : null;

  function start() {
    setPhase({
      weId: id,
      warmup: nextIsWarmup,
      startedAt: new Date().toISOString(),
      step: "running",
      weight: (nextIsWarmup ? warmupTarget : workTarget) ?? undefined,
    });
  }

  async function finishRunning() {
    if (!phase) return;
    if (phase.warmup) {
      setBusy(true);
      await addSet({
        workout_exercise_id: id,
        set_number: warmups.length + 1,
        is_warmup: true,
        weight_kg: phase.weight ?? 0,
        reps: 0,
        started_at: phase.startedAt,
      });
      setPhase(null);
      await reload();
      setBusy(false);
      return;
    }
    setWeight(workTarget ?? 0);
    setReps(suggestedReps);
    setPhase({ ...phase, step: "entry" });
  }

  async function saveSet() {
    if (!phase) return;
    setBusy(true);
    await addSet({
      workout_exercise_id: id,
      set_number: working.length + 1,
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
      <div className="flex min-h-[calc(100dvh-env(safe-area-inset-top)-env(safe-area-inset-bottom)-9rem)] flex-col">
        <PageHeader kicker={ex.name} title={phase.warmup ? "Aufwärmen" : `Satz ${nextNo}`} />
        <div className="flex flex-1 flex-col items-center justify-center gap-2">
          {phase.weight !== undefined && (
            <p className="font-mono text-6xl font-bold tabular-nums">
              {kg(phase.weight)}
              <span className="ml-1 text-2xl text-muted">kg</span>
            </p>
          )}
          {hint && <p className="text-sm text-muted">{hint}</p>}
          <p className="mt-4 font-mono text-2xl tabular-nums text-muted">{duration(now - new Date(phase.startedAt).getTime())}</p>
        </div>
        <Button size="lg" className="w-full" disabled={busy} onClick={finishRunning}>
          {phase.warmup ? "Aufwärmen fertig" : "Fertig"}
        </Button>
        <Button variant="ghost" className="mt-2 w-full" onClick={() => setPhase(null)}>
          Abbrechen
        </Button>
      </div>
    );
  }

  // ------------------------------------------------ Werte eintragen
  if (phase?.step === "entry") {
    const changed = weight !== (workTarget ?? 0) || reps !== suggestedReps;
    return (
      <div>
        <PageHeader kicker={ex.name} title={`Satz ${nextNo} geschafft`} />
        <div className="flex flex-col gap-3">
          <Stepper label="Gewicht" unit="kg" value={weight} onChange={setWeight} step={2.5} decimals weightSteps />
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
      </div>

      {running && (
        <Card className="divide-y divide-border">
          <button
            type="button"
            onClick={() => setEditWarmup(true)}
            className={`flex w-full items-center justify-between px-4 py-4 text-left ${warmupDone ? "opacity-50" : ""}`}
          >
            <span className="flex items-center gap-2 text-sm font-medium text-muted">
              {warmupDone && <Check />}
              Aufwärmen
            </span>
            <span className={`font-mono font-bold tabular-nums ${nextIsWarmup ? "text-3xl text-accent" : "text-2xl"}`}>
              {warmupTarget !== null ? `${kg(warmupTarget)} kg` : "–"}
            </span>
          </button>
          <div className="flex items-center justify-between px-4 py-4">
            <span className="text-sm font-medium text-muted">Arbeitssätze</span>
            <span className={`font-mono font-bold tabular-nums ${!nextIsWarmup ? "text-3xl text-accent" : "text-2xl"}`}>
              {workTarget !== null ? `${kg(workTarget)} kg` : "frei"}
            </span>
          </div>
          {hint && <p className="px-4 py-3 text-xs text-muted">{hint}</p>}
        </Card>
      )}

      {we.workout_sets.length > 0 && (
        <>
          <SectionTitle>Heute</SectionTitle>
          <Card className="divide-y divide-border">
            {warmups.map((s) => (
              <button key={s.id} type="button" onClick={() => setEditing(s)} className="flex w-full items-center justify-between px-4 py-3 text-left text-muted">
                <span className="text-sm">Aufwärmen</span>
                <span className="font-mono tabular-nums">{kg(s.weight_kg)} kg</span>
              </button>
            ))}
            {working.map((s, i) => (
              <button key={s.id} type="button" onClick={() => setEditing(s)} className="flex w-full items-center justify-between px-4 py-3 text-left">
                <span className="text-sm text-muted">Satz {i + 1}</span>
                <span className="font-mono text-lg font-semibold tabular-nums">
                  {kg(s.weight_kg)} kg × {s.reps}
                </span>
              </button>
            ))}
          </Card>
        </>
      )}

      <SectionTitle>Letztes Mal{last[0] && ` · ${longDate(last[0].workout_started_at)}`}</SectionTitle>
      {last.length ? (
        <div className="flex flex-wrap gap-2">
          {last.map((s, i) => (
            <span key={i} className="rounded-lg border border-border bg-surface px-2.5 py-1 font-mono text-sm tabular-nums">
              {kg(s.weight_kg)} × {s.reps}
            </span>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted">Noch keine Daten – das erste Mal.</p>
      )}

      {running && (
        <div className="mt-8 flex flex-col gap-2">
          {restMs !== null && restMs < 15 * 60_000 && (
            <p className="mb-2 text-center text-sm text-muted">
              Pause <span className="font-mono font-semibold tabular-nums text-foreground">{duration(restMs)}</span>
            </p>
          )}
          <Button size="lg" className="w-full" onClick={start}>
            {nextIsWarmup ? "Aufwärmen starten" : `Satz ${nextNo} starten`}
          </Button>
          {working.length > 0 && !we.completed_at && (
            <Button
              variant="ghost"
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
      )}

      {editing && <EditSet key={editing.id} set={editing} onClose={() => setEditing(null)} onSaved={reload} />}
      {editWarmup && (
        <WarmupSheet
          value={warmupTarget ?? 0}
          onClose={() => setEditWarmup(false)}
          onSave={(v) => {
            setWarmupOverride(v);
            setEditWarmup(false);
          }}
        />
      )}
    </div>
  );
}

function Check() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" strokeWidth="3">
      <path d="M5 12l5 5 9-10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function WarmupSheet({ value, onClose, onSave }: { value: number; onClose: () => void; onSave: (v: number) => void }) {
  const [v, setV] = useState(value);
  return (
    <Sheet open onClose={onClose} title="Aufwärmgewicht">
      <div className="flex flex-col gap-3 pb-2">
        <Stepper label="Gewicht" unit="kg" value={v} onChange={setV} step={2.5} decimals weightSteps />
        <p className="text-xs text-muted">Wird beim nächsten Mal wieder vorgeschlagen.</p>
        <Button onClick={() => onSave(v)}>Übernehmen</Button>
      </div>
    </Sheet>
  );
}

function EditSet({ set, onClose, onSaved }: { set: WorkoutSet; onClose: () => void; onSaved: () => Promise<void> }) {
  const [weight, setWeight] = useState(Number(set.weight_kg));
  const [reps, setReps] = useState(set.reps);
  return (
    <Sheet open onClose={onClose} title={set.is_warmup ? "Aufwärmen bearbeiten" : "Satz bearbeiten"}>
      <div className="flex flex-col gap-3 pb-2">
        <Stepper label="Gewicht" unit="kg" value={weight} onChange={setWeight} step={2.5} decimals weightSteps />
        {!set.is_warmup && <Stepper label="Wiederholungen" value={reps} onChange={setReps} step={1} />}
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
          {set.is_warmup ? "Aufwärmen löschen" : "Satz löschen"}
        </Button>
      </div>
    </Sheet>
  );
}
