"use client";

import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ExercisePicker } from "@/components/exercise-picker";
import { MuscleIcon } from "@/components/muscle-icon";
import { Button, Card, ErrorBox, Loading, PageHeader, Sheet, Stepper } from "@/components/ui";
import {
  activatePlan,
  addDay,
  addDayExercise,
  archivePlan,
  deleteDay,
  deleteDayExercise,
  getPlan,
  listExercises,
  renameDay,
  replaceDayExercise,
  swapPositions,
  updateDayExercise,
  updatePlan,
} from "@/lib/api";
import type { PlanDayExercise } from "@/lib/types";
import { useData } from "@/lib/use-data";

export function PlanEditor() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data, error, reload } = useData(async () => {
    const [plan, exercises] = await Promise.all([getPlan(id), listExercises()]);
    return { plan, exById: new Map(exercises.map((e) => [e.id, e])) };
  }, [id]);
  const [pickFor, setPickFor] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [swapping, setSwapping] = useState<PlanDayExercise | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const { plan, exById } = data;
  const pickDay = plan.plan_days.find((d) => d.id === pickFor);
  const editDay = plan.plan_days.find((d) => d.plan_day_exercises.some((x) => x.id === editingId));
  const editing = editDay && {
    item: editDay.plan_day_exercises.find((x) => x.id === editingId)!,
    list: editDay.plan_day_exercises,
  };
  const swapDay = plan.plan_days.find((d) => d.id === swapping?.plan_day_id);

  return (
    <div>
      <PageHeader
        back="/plaene"
        title={
          <input
            defaultValue={plan.name}
            key={plan.name}
            onBlur={async (e) => {
              const v = e.target.value.trim();
              if (v && v !== plan.name) {
                await updatePlan(plan.id, { name: v });
                await reload();
              }
            }}
            className="w-full bg-transparent font-bold tracking-tight outline-none"
          />
        }
      />
      {plan.is_active ? (
        <p className="-mt-3 mb-6 text-sm text-accent">Aktiver Plan</p>
      ) : (
        <button
          className="-mt-3 mb-6 text-sm text-muted underline underline-offset-4"
          onClick={async () => {
            await activatePlan(plan.id);
            await reload();
          }}
        >
          Als aktiven Plan setzen
        </button>
      )}

      <div className="flex flex-col gap-4">
        {plan.plan_days.map((day) => (
          <Card key={day.id} className="p-4">
            <div className="flex items-center justify-between gap-2">
              <input
                defaultValue={day.name}
                key={day.name}
                onBlur={async (e) => {
                  const v = e.target.value.trim();
                  if (v && v !== day.name) {
                    await renameDay(day.id, v);
                    await reload();
                  }
                }}
                className="min-w-0 flex-1 bg-transparent text-lg font-semibold outline-none"
              />
              <button
                className="text-xs text-muted"
                onClick={async () => {
                  if (day.plan_day_exercises.length && !confirm(`„${day.name}“ löschen?`)) return;
                  await deleteDay(day.id);
                  await reload();
                }}
              >
                Löschen
              </button>
            </div>
            <ul className="mt-2">
              {day.plan_day_exercises.map((x) => {
                const ex = exById.get(x.exercise_id);
                return (
                  <li key={x.id}>
                    <button
                      type="button"
                      onClick={() => setEditingId(x.id)}
                      className="flex w-full items-center gap-3 py-2 text-left"
                    >
                      <MuscleIcon id={ex?.muscle_group_id ?? "chest"} size={32} />
                      <span className="min-w-0 flex-1 truncate">{ex?.name ?? "–"}</span>
                      <span className="font-mono text-sm tabular-nums text-muted">{targetLabel(x)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <button className="mt-1 text-sm font-medium text-accent" onClick={() => setPickFor(day.id)}>
              + Übung
            </button>
          </Card>
        ))}
      </div>

      <Button
        variant="secondary"
        className="mt-4 w-full"
        onClick={async () => {
          const n = plan.plan_days.length;
          await addDay(
            plan.id,
            n ? Math.max(...plan.plan_days.map((d) => d.position)) + 1 : 0,
            `Tag ${String.fromCharCode(65 + n)}`,
          );
          await reload();
        }}
      >
        + Trainingstag
      </Button>

      <button className="mt-10 w-full text-sm text-red-400" onClick={() => setConfirmDelete(true)}>
        Plan löschen
      </button>

      <ExercisePicker
        open={!!pickFor}
        onClose={() => setPickFor(null)}
        exclude={pickDay?.plan_day_exercises.map((x) => x.exercise_id)}
        onPick={async (e) => {
          if (!pickDay) return;
          const pos = pickDay.plan_day_exercises.length ? Math.max(...pickDay.plan_day_exercises.map((x) => x.position)) + 1 : 0;
          await addDayExercise(pickDay.id, e.id, pos);
          await reload();
        }}
      />

      <ExercisePicker
        open={!!swapping}
        title={`${exById.get(swapping?.exercise_id ?? "")?.name ?? "Übung"} ersetzen durch`}
        preferMuscle={exById.get(swapping?.exercise_id ?? "")?.muscle_group_id}
        onClose={() => setSwapping(null)}
        exclude={swapDay?.plan_day_exercises.map((x) => x.exercise_id)}
        onPick={async (e) => {
          if (!swapping) return;
          await replaceDayExercise(swapping.id, e.id);
          await reload();
          setSwapping(null);
        }}
      />

      {editing && (
        <TargetSheet
          key={editing.item.id}
          editing={editing}
          name={exById.get(editing.item.exercise_id)?.name ?? ""}
          onClose={() => setEditingId(null)}
          onChanged={reload}
          onSwap={() => {
            setSwapping(editing.item);
            setEditingId(null);
          }}
        />
      )}

      <Sheet open={confirmDelete} onClose={() => setConfirmDelete(false)} title="Plan löschen?">
        <div className="flex flex-col gap-3 pb-2">
          <p className="text-sm text-muted">Deine Übungen und alle erfassten Trainings bleiben erhalten.</p>
          <Button
            variant="danger"
            onClick={async () => {
              await archivePlan(plan.id);
              router.push("/plaene");
              setConfirmDelete(false);
            }}
          >
            Plan löschen
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

function targetLabel(x: PlanDayExercise) {
  if (!x.target_sets) return "";
  const r = x.target_reps_min
    ? x.target_reps_max && x.target_reps_max !== x.target_reps_min
      ? `${x.target_reps_min}–${x.target_reps_max}`
      : `${x.target_reps_min}`
    : "";
  return r ? `${x.target_sets}×${r}` : `${x.target_sets} Sätze`;
}

function TargetSheet({
  editing,
  name,
  onClose,
  onChanged,
  onSwap,
}: {
  editing: { item: PlanDayExercise; list: PlanDayExercise[] };
  name: string;
  onClose: () => void;
  onChanged: () => Promise<void>;
  onSwap: () => void;
}) {
  const [sets, setSets] = useState(editing.item.target_sets ?? 3);
  const [min, setMin] = useState(editing.item.target_reps_min ?? 8);
  const [max, setMax] = useState(editing.item.target_reps_max ?? editing.item.target_reps_min ?? 12);
  const { item, list } = editing;
  const idx = list.findIndex((x) => x.id === item.id);

  async function move(dir: -1 | 1) {
    const other = list[idx + dir];
    if (!other) return;
    await swapPositions("plan_day_exercises", item, other);
    await onChanged(); // Sheet bleibt offen, damit man mehrmals schieben kann
  }

  return (
    <Sheet open onClose={onClose} title={name}>
      <div className="flex flex-col gap-3 pb-2">
        <Button variant="secondary" onClick={onSwap}>
          ⇄ Übung austauschen
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" disabled={idx <= 0} onClick={() => move(-1)}>
            ↑ Nach oben
          </Button>
          <Button variant="secondary" disabled={idx >= list.length - 1} onClick={() => move(1)}>
            ↓ Nach unten
          </Button>
        </div>
        <p className="text-center font-mono text-xs text-muted tabular-nums">
          Position {idx + 1} von {list.length}
        </p>
        <Stepper label="Sätze" value={sets} onChange={(v) => setSets(Math.min(20, Math.max(1, v)))} step={1} />
        <div className="grid grid-cols-2 gap-3">
          <Stepper compact label="Wdh von" value={min} onChange={(v) => setMin(Math.max(1, v))} step={1} />
          <Stepper compact label="bis" value={max} onChange={(v) => setMax(Math.max(1, v))} step={1} />
        </div>
        <Button
          className="mt-2"
          onClick={async () => {
            await updateDayExercise(item.id, {
              target_sets: sets,
              target_reps_min: Math.min(min, max),
              target_reps_max: Math.max(min, max),
            });
            await onChanged();
            onClose();
          }}
        >
          Speichern
        </Button>
        <Button
          variant="danger"
          onClick={async () => {
            await deleteDayExercise(item.id);
            await onChanged();
            onClose();
          }}
        >
          Aus diesem Tag entfernen
        </Button>
      </div>
    </Sheet>
  );
}
