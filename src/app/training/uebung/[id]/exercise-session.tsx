"use client";

import { useParams, useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { ExerciseMeta, MuscleIcon } from "@/components/muscle-icon";
import { Button, Card, ErrorBox, Loading, PageHeader, SectionTitle, Sheet, Stepper } from "@/components/ui";
import {
  addSet,
  deleteSet,
  exerciseHistory,
  getWorkoutExercise,
  setExerciseDone,
  updateSet,
  updateTrainingNote,
} from "@/lib/api";
import { kg, longDate } from "@/lib/format";
import { hintFromNotes, warmupFromNotes } from "@/lib/notes";
import type { Exercise, WorkoutSet } from "@/lib/types";
import { useData } from "@/lib/use-data";

/**
 * Übung im Training: oben Aufwärm- und Arbeitsgewicht, ein Button trägt den
 * nächsten Satz ein (eigene Eingabeseite, vorausgefüllt). Zwischen Übungen
 * kann man jederzeit wechseln.
 */
export function ExerciseSession() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, reload } = useData(async () => {
    const we = await getWorkoutExercise(id);
    const history = await exerciseHistory(we.exercise_id, we.workout_id);
    we.workout_sets.sort((a, b) => a.set_number - b.set_number);
    return { we, ...history };
  }, [id]);

  const [entry, setEntry] = useState(false);
  const [weight, setWeight] = useState(0);
  const [reps, setReps] = useState(0);
  const [busy, setBusy] = useState(false);
  const [editing, setEditing] = useState<WorkoutSet | null>(null);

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
  const warmupTarget = warmupWeight ?? warmupFromNotes(ex.notes);
  const prev = working.at(-1);
  const workTarget = prev ? Number(prev.weight_kg) : last.length ? Math.max(...last.map((s) => s.weight_kg)) : null;
  const ref = last[working.length] ?? last.at(-1);
  const suggestedReps = ref?.reps ?? prev?.reps ?? 8;
  const nextIsWarmup = !warmupDone && working.length === 0;

  function openEntry() {
    setWeight((nextIsWarmup ? warmupTarget : workTarget) ?? 0);
    setReps(suggestedReps);
    setEntry(true);
    document.getElementById("scroller")?.scrollTo(0, 0);
  }

  async function save() {
    setBusy(true);
    await addSet({
      workout_exercise_id: id,
      set_number: nextIsWarmup ? warmups.length + 1 : nextNo,
      is_warmup: nextIsWarmup,
      weight_kg: weight,
      reps: nextIsWarmup ? 0 : reps,
      started_at: null,
    });
    await reload();
    setEntry(false);
    setBusy(false);
    document.getElementById("scroller")?.scrollTo(0, 0);
  }

  // ------------------------------------------------ Satz eintragen (eigene Seite)
  if (entry) {
    const target = nextIsWarmup ? warmupTarget : workTarget;
    const changed = weight !== (target ?? 0) || (!nextIsWarmup && reps !== suggestedReps);
    return (
      <div>
        <PageHeader kicker={ex.name} title={nextIsWarmup ? "Aufwärmen" : `Satz ${nextNo}`} />
        <div className="flex flex-col gap-3">
          <Stepper label="Gewicht" unit="kg" value={weight} onChange={setWeight} step={2.5} decimals weightSteps />
          {!nextIsWarmup && <Stepper label="Wiederholungen" value={reps} onChange={setReps} step={1} />}
        </div>
        {hint && <p className="mt-3 text-center text-sm text-muted">{hint}</p>}
        <Button size="lg" className="mt-6 w-full" disabled={busy} onClick={save}>
          {changed ? "Speichern" : "Passt so"}
        </Button>
        <Button variant="ghost" className="mt-2 w-full" onClick={() => setEntry(false)}>
          Abbrechen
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
          <div className={`flex items-center justify-between px-4 py-4 ${warmupDone ? "opacity-50" : ""}`}>
            <span className="flex items-center gap-2 text-sm font-medium text-muted">
              {warmupDone && <Check />}
              Aufwärmen
            </span>
            <span className={`font-mono font-bold tabular-nums ${nextIsWarmup ? "text-3xl text-accent" : "text-2xl"}`}>
              {warmupTarget !== null ? `${kg(warmupTarget)} kg` : "–"}
            </span>
          </div>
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
          <Button size="lg" className="w-full" onClick={openEntry}>
            {nextIsWarmup ? "Aufwärmen eintragen" : `Satz ${nextNo} eintragen`}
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

      <SectionTitle>Notiz</SectionTitle>
      <TrainingNote key={ex.id} exercise={ex} />

      {editing && <EditSet key={editing.id} set={editing} onClose={() => setEditing(null)} onSaved={reload} />}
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

/** Eigene Notiz fürs nächste Training. Wächst mit dem Text mit, speichert beim Verlassen. */
function TrainingNote({ exercise }: { exercise: Exercise }) {
  const [value, setValue] = useState(exercise.training_note ?? "");
  const saved = useRef(exercise.training_note ?? "");
  const ref = useRef<HTMLTextAreaElement>(null);
  const grow = (el: HTMLTextAreaElement | null) => {
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight}px`;
  };
  return (
    <textarea
      ref={(el) => {
        ref.current = el;
        grow(el);
      }}
      value={value}
      onChange={(e) => {
        setValue(e.target.value);
        grow(e.target);
      }}
      onBlur={async () => {
        if (value.trim() === saved.current.trim()) return;
        await updateTrainingNote(exercise.id, value);
        saved.current = value;
      }}
      rows={3}
      placeholder="Für nächstes Mal merken …"
      className="block min-h-24 w-full resize-none overflow-hidden rounded-xl border border-border bg-surface px-3 py-2.5 text-base leading-relaxed outline-none placeholder:text-muted/50 focus:border-accent"
    />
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
