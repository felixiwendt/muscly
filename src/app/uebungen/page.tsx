"use client";

import { useMemo, useState } from "react";
import { ExerciseForm } from "@/components/exercise-form";
import { ExerciseMeta, MuscleIcon } from "@/components/muscle-icon";
import { Button, Card, Empty, ErrorBox, Input, Loading, PageHeader, Sheet } from "@/components/ui";
import { archiveExercise, listExercises } from "@/lib/api";
import { MUSCLE_GROUPS } from "@/lib/muscles";
import type { Exercise } from "@/lib/types";
import { useData } from "@/lib/use-data";

export default function ExercisesPage() {
  const { data, error, reload } = useData(listExercises, []);
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Exercise | "new" | null>(null);

  const groups = useMemo(() => {
    const list = (data ?? []).filter((e) => e.name.toLowerCase().includes(q.trim().toLowerCase()));
    return MUSCLE_GROUPS.map((m) => ({ m, items: list.filter((e) => e.muscle_group_id === m.id) })).filter((g) => g.items.length);
  }, [data, q]);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;

  return (
    <div>
      <PageHeader
        title="Übungen"
        action={
          <Button size="sm" onClick={() => setEditing("new")}>
            + Neu
          </Button>
        }
      />
      {data.length === 0 ? (
        <Empty>Lege Übungen an, um sie in deinen Plänen zu verwenden. Gewichte und Verlauf bleiben an der Übung, egal in welchem Plan.</Empty>
      ) : (
        <>
          {data.length > 8 && <Input placeholder="Suchen" value={q} onChange={(e) => setQ(e.target.value)} className="mb-4" />}
          <div className="flex flex-col gap-5">
            {groups.map(({ m, items }) => (
              <section key={m.id}>
                <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em]" style={{ color: m.color }}>
                  {m.name}
                </p>
                <Card className="divide-y divide-border">
                  {items.map((e) => (
                    <button key={e.id} type="button" onClick={() => setEditing(e)} className="flex w-full items-center gap-3 px-3 py-2.5 text-left">
                      <MuscleIcon id={e.muscle_group_id} size={36} />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate font-medium">{e.name}</span>
                        <ExerciseMeta muscleId={e.muscle_group_id} kind={e.kind} />
                      </span>
                    </button>
                  ))}
                </Card>
              </section>
            ))}
          </div>
        </>
      )}

      <Sheet open={!!editing} onClose={() => setEditing(null)} title={editing === "new" ? "Neue Übung" : "Übung bearbeiten"}>
        {editing && (
          <>
            <ExerciseForm
              key={editing === "new" ? "new" : editing.id}
              initial={editing === "new" ? undefined : editing}
              onSaved={async () => {
                await reload();
                setEditing(null);
              }}
            />
            {editing !== "new" && (
              <button
                className="mt-4 mb-2 w-full text-sm text-red-400"
                onClick={async () => {
                  if (!confirm(`„${editing.name}“ löschen? Sie verschwindet aus allen Plänen, dein Verlauf bleibt.`)) return;
                  await archiveExercise(editing.id);
                  await reload();
                  setEditing(null);
                }}
              >
                Übung löschen
              </button>
            )}
          </>
        )}
      </Sheet>
    </div>
  );
}
