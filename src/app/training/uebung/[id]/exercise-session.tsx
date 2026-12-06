"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ExerciseMeta, MuscleIcon } from "@/components/muscle-icon";
import { Button, Card, ErrorBox, Loading, PageHeader, SectionTitle, Sheet, Stepper } from "@/components/ui";
import {
  addSet,
  deleteSet,
  exerciseHistory,
  getExercise,
  getWorkout,
  getWorkoutExercise,
  setExerciseDone,
  updateExerciseNotes,
  updateSet,
  volumeOf,
} from "@/lib/api";
import { kg, longDate } from "@/lib/format";
import { warmupFromNotes } from "@/lib/notes";
import { groupSupersets } from "@/lib/supersets";
import type { Exercise, LastSet, WorkoutExercise, WorkoutSet } from "@/lib/types";
import { useData } from "@/lib/use-data";

type Item = {
  we: WorkoutExercise & { workout_sets: WorkoutSet[] };
  ex: Exercise;
  last: LastSet[];
  warmupWeight: number | null;
};

/**
 * Übung im Training. Sätze werden direkt eingetragen (kein Start/Stopp).
 * Gehört die Übung zu einem Superset, stehen alle Übungen des Supersets untereinander.
 */
export function ExerciseSession() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, reload } = useData(async () => {
    const base = await getWorkoutExercise(id);
    const workout = await getWorkout(base.workout_id);
    const group = groupSupersets(workout.workout_exercises).find((g) => g.some((x) => x.id === id)) ?? [];
    const items: Item[] = await Promise.all(
      group.map(async (we) => {
        const [ex, hist] = await Promise.all([
          we.exercise_id === base.exercise_id ? base.exercises : getExercise(we.exercise_id),
          exerciseHistory(we.exercise_id, we.workout_id),
        ]);
        return { we, ex, ...hist };
      }),
    );
    return { workout, items };
  }, [id]);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const { workout, items } = data;
  const running = !workout.ended_at;
  const superset = items.length > 1;
  const back = running ? "/training" : `/training/verlauf/${workout.id}`;
  const allDone = items.every((i) => i.we.completed_at);

  return (
    <div>
      {superset ? (
        <PageHeader back={back} title="Superset" />
      ) : (
        <PageHeader back={back} title={items[0]?.ex.name ?? ""} />
      )}
      <div className="flex flex-col gap-8">
        {items.map((it) => (
          <ExercisePanel key={it.we.id} item={it} running={running} showName={superset} onChange={reload} />
        ))}
      </div>
      {running && !allDone && items.some((i) => i.we.workout_sets.some((s) => !s.is_warmup)) && (
        <Button
          variant="ghost"
          className="mt-6 w-full"
          onClick={async () => {
            await Promise.all(items.map((i) => setExerciseDone(i.we.id, true)));
            router.push("/training");
          }}
        >
          {superset ? "Superset abschließen" : "Übung abschließen"}
        </Button>
      )}
    </div>
  );
}

function ExercisePanel({
  item,
  running,
  showName,
  onChange,
}: {
  item: Item;
  running: boolean;
  showName: boolean;
  onChange: () => Promise<void>;
}) {
  const { we, ex, last, warmupWeight } = item;
  const working = we.workout_sets.filter((s) => !s.is_warmup).sort((a, b) => a.set_number - b.set_number);
  const warmups = we.workout_sets.filter((s) => s.is_warmup);
  const [skipWarmup, setSkipWarmup] = useState(false);
  const [editing, setEditing] = useState<WorkoutSet | null>(null);
  const nextIsWarmup = warmups.length === 0 && working.length === 0 && !skipWarmup;

  const vol = volumeOf(we.workout_sets);
  const lastVol = last.reduce((a, s) => a + s.weight_kg * s.reps, 0);

  return (
    <section>
      {showName ? (
        <div className="mb-3 flex items-center gap-3">
          <MuscleIcon id={ex.muscle_group_id} size={36} />
          <div>
            <p className="text-lg font-semibold leading-tight">{ex.name}</p>
            <ExerciseMeta muscleId={ex.muscle_group_id} kind={ex.kind} />
          </div>
        </div>
      ) : (
        <div className="-mt-3 mb-4 flex items-center gap-2">
          <MuscleIcon id={ex.muscle_group_id} size={22} />
          <ExerciseMeta muscleId={ex.muscle_group_id} kind={ex.kind} />
        </div>
      )}

      <Notes exercise={ex} />

      {running && (
        <EntryCard
          key={`${working.length}-${warmups.length}-${skipWarmup}`}
          item={item}
          nextIsWarmup={nextIsWarmup}
          working={working}
          warmupTarget={warmupWeight ?? warmupFromNotes(ex.notes)}
          onSkipWarmup={() => setSkipWarmup(true)}
          onSaved={onChange}
        />
      )}

      {we.workout_sets.length > 0 && (
        <>
          <SectionTitle
            action={
              vol > 0 && (
                <span className="font-mono text-xs tabular-nums text-muted">
                  {Math.round(vol)} kg{lastVol > 0 && ` / letztes Mal ${Math.round(lastVol)}`}
                </span>
              )
            }
          >
            Heute
          </SectionTitle>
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

      {editing && <EditSet key={editing.id} set={editing} onClose={() => setEditing(null)} onSaved={onChange} />}
    </section>
  );
}

/** Eingabe für den nächsten Satz, vorausgefüllt – meist reicht ein Tipp. */
function EntryCard({
  item,
  nextIsWarmup,
  working,
  warmupTarget,
  onSkipWarmup,
  onSaved,
}: {
  item: Item;
  nextIsWarmup: boolean;
  working: WorkoutSet[];
  warmupTarget: number | null;
  onSkipWarmup: () => void;
  onSaved: () => Promise<void>;
}) {
  const { we, last } = item;
  const prev = working.at(-1);
  const ref = last[working.length] ?? last.at(-1);
  const [weight, setWeight] = useState<number>(
    nextIsWarmup
      ? (warmupTarget ?? 0)
      : prev
        ? Number(prev.weight_kg)
        : last.length
          ? Math.max(...last.map((s) => s.weight_kg))
          : 0,
  );
  const [reps, setReps] = useState<number>(ref?.reps ?? prev?.reps ?? 8);
  const [busy, setBusy] = useState(false);
  const nextNo = working.length + 1;

  async function save() {
    setBusy(true);
    await addSet({
      workout_exercise_id: we.id,
      set_number: nextIsWarmup ? we.workout_sets.filter((s) => s.is_warmup).length + 1 : nextNo,
      is_warmup: nextIsWarmup,
      weight_kg: weight,
      reps: nextIsWarmup ? 0 : reps,
      started_at: null,
    });
    await onSaved();
    setBusy(false);
  }

  return (
    <Card className="mt-3 p-3">
      <p className="mb-2 text-center text-sm font-semibold">
        {nextIsWarmup ? "Aufwärmen" : `Satz ${nextNo}`}
      </p>
      <div className="flex flex-col gap-2">
        <Stepper label="Gewicht" unit="kg" value={weight} onChange={setWeight} step={2.5} decimals weightSteps />
        {!nextIsWarmup && <Stepper label="Wiederholungen" value={reps} onChange={setReps} step={1} />}
      </div>
      <Button size="lg" className="mt-3 w-full" disabled={busy} onClick={save}>
        {nextIsWarmup ? "Aufwärmen eintragen" : `Satz ${nextNo} eintragen`}
      </Button>
      {nextIsWarmup && (
        <button type="button" onClick={onSkipWarmup} className="mt-2 w-full py-1 text-xs text-muted">
          Ohne Aufwärmen weiter
        </button>
      )}
    </Card>
  );
}

/** Notizen zur Übung, z.B. Sitzeinstellung oder "nächstes Mal mehr". Speichert beim Verlassen des Feldes. */
function Notes({ exercise }: { exercise: Exercise }) {
  const [value, setValue] = useState(exercise.notes ?? "");
  const [saved, setSaved] = useState(exercise.notes ?? "");
  const [open, setOpen] = useState(!!exercise.notes);
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="text-sm text-muted">
        + Notiz
      </button>
    );
  }
  return (
    <textarea
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={async () => {
        if (value.trim() === saved.trim()) return;
        await updateExerciseNotes(exercise.id, value);
        setSaved(value);
      }}
      rows={Math.min(4, Math.max(1, value.split("\n").length))}
      placeholder="Notiz, z.B. Sitz auf 5, nächste Woche mehr"
      className="w-full resize-none rounded-xl border border-border bg-surface px-3 py-2 text-base text-foreground/90 outline-none placeholder:text-muted/60 focus:border-accent"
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
