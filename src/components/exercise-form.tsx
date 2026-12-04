"use client";

import { useState } from "react";
import { saveExercise } from "@/lib/api";
import { MUSCLE_GROUPS } from "@/lib/muscles";
import type { Exercise, ExerciseKind } from "@/lib/types";
import { Button, Input } from "./ui";

export function ExerciseForm({
  initial,
  initialName = "",
  onSaved,
}: {
  initial?: Exercise;
  initialName?: string;
  onSaved: (e: Exercise) => void;
}) {
  const [name, setName] = useState(initial?.name ?? initialName);
  const [muscleId, setMuscleId] = useState<string>(initial?.muscle_group_id ?? "");
  const [kind, setKind] = useState<ExerciseKind>(initial?.kind ?? "compound");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      onSaved(await saveExercise({ id: initial?.id, name: name.trim(), muscle_group_id: muscleId, kind }));
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-5 pb-2">
      <Input placeholder="Name, z.B. Bankdrücken" value={name} onChange={(e) => setName(e.target.value)} />

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Muskelgruppe</p>
        <div className="flex flex-wrap gap-2">
          {MUSCLE_GROUPS.map((m) => {
            const on = m.id === muscleId;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setMuscleId(m.id)}
                className="flex h-9 items-center gap-2 rounded-full border px-3 text-sm transition"
                style={{
                  borderColor: on ? m.color : "var(--border)",
                  background: on ? `${m.color}22` : "transparent",
                  color: on ? m.color : "var(--foreground)",
                }}
              >
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.color }} />
                {m.name}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-muted">Art</p>
        <div className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-surface p-1">
          {(["compound", "isolation"] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              className={`h-10 rounded-lg text-sm font-medium transition ${kind === k ? "bg-foreground text-background" : "text-muted"}`}
            >
              {k === "compound" ? "Compound" : "Isolation"}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-400">{error}</p>}
      <Button onClick={submit} disabled={busy || !name.trim() || !muscleId}>
        {initial ? "Speichern" : "Übung anlegen"}
      </Button>
    </div>
  );
}
