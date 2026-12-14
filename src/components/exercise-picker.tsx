"use client";

import { useMemo, useState } from "react";
import { listExercises } from "@/lib/api";
import { MUSCLE_GROUPS } from "@/lib/muscles";
import { useData } from "@/lib/use-data";
import type { Exercise } from "@/lib/types";
import { ExerciseForm } from "./exercise-form";
import { ExerciseMeta, MuscleIcon } from "./muscle-icon";
import { Input, Sheet } from "./ui";

/** Übung aus der Bibliothek wählen oder direkt neu anlegen. */
export function ExercisePicker({
  open,
  onClose,
  onPick,
  exclude = [],
  title = "Übung hinzufügen",
  preferMuscle,
}: {
  open: boolean;
  onClose: () => void;
  onPick: (e: Exercise) => void | Promise<void>;
  exclude?: string[];
  title?: string;
  /** Diese Muskelgruppe zuerst zeigen (z. B. beim Austauschen). */
  preferMuscle?: string;
}) {
  const { data, reload } = useData(listExercises, [open]);
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);

  const groups = useMemo(() => {
    const list = (data ?? []).filter(
      (e) => !exclude.includes(e.id) && e.name.toLowerCase().includes(q.trim().toLowerCase()),
    );
    const order = preferMuscle
      ? [...MUSCLE_GROUPS].sort((a, b) => Number(b.id === preferMuscle) - Number(a.id === preferMuscle))
      : MUSCLE_GROUPS;
    return order.map((m) => ({ m, items: list.filter((e) => e.muscle_group_id === m.id) })).filter(
      (g) => g.items.length,
    );
  }, [data, q, exclude, preferMuscle]);

  function close() {
    setCreating(false);
    setQ("");
    onClose();
  }

  return (
    <Sheet open={open} onClose={close} title={creating ? "Neue Übung" : title}>
      {creating ? (
        <ExerciseForm
          initialName={q}
          onSaved={async (e) => {
            await reload();
            setCreating(false);
            setQ("");
            await onPick(e);
          }}
        />
      ) : (
        <div className="flex flex-col gap-4 pb-2">
          <Input placeholder="Suchen" value={q} onChange={(e) => setQ(e.target.value)} />
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="flex h-12 items-center gap-3 rounded-xl border border-dashed border-border px-3 text-left text-sm"
          >
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-lg font-bold text-background">+</span>
            {q.trim() ? `„${q.trim()}“ neu anlegen` : "Neue Übung anlegen"}
          </button>
          {data && groups.length === 0 && (
            <p className="text-sm text-muted">{data.length ? "Keine passende Übung." : "Noch keine Übungen angelegt."}</p>
          )}
          {groups.map(({ m, items }) => (
            <div key={m.id}>
              <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: m.color }}>
                {m.name}
              </p>
              <ul>
                {items.map((e) => (
                  <li key={e.id}>
                    <button
                      type="button"
                      onClick={() => onPick(e)}
                      className="flex w-full items-center gap-3 py-2 text-left active:opacity-60"
                    >
                      <MuscleIcon id={e.muscle_group_id} size={36} />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">{e.name}</span>
                        <ExerciseMeta muscleId={e.muscle_group_id} kind={e.kind} />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Sheet>
  );
}
