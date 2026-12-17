"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { MuscleIcon } from "@/components/muscle-icon";
import { Button, Card, ErrorBox, Loading, PageHeader, Sheet } from "@/components/ui";
import { comparableVolume, deleteWorkout, e1rmOf, getWorkout, listExercises, performanceChange, previousVolumes, topWeightOf } from "@/lib/api";
import { Delta } from "@/components/delta";
import { duration, kg, longDate } from "@/lib/format";
import { useData } from "@/lib/use-data";

export function WorkoutSummary() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const { data, error } = useData(async () => {
    const [w, ex] = await Promise.all([getWorkout(id), listExercises()]);
    const prev = await previousVolumes(w);
    return { w, prev, ex: new Map(ex.map((e) => [e.id, e])) };
  }, [id]);

  if (error) return <ErrorBox error={error} />;
  if (!data) return <Loading />;
  const { w, ex, prev } = data;
  const sets = w.workout_exercises.flatMap((e) => e.workout_sets).filter((s) => !s.is_warmup);
  const volume = sets.reduce((a, s) => a + Number(s.weight_kg) * s.reps, 0);

  return (
    <div>
      <PageHeader back="/" title={w.name} />
      <p className="-mt-3 mb-5 text-sm text-muted">{longDate(w.started_at)}</p>
      <div className="grid grid-cols-3 gap-2">
        {[
          ["Dauer", w.ended_at ? duration(+new Date(w.ended_at) - +new Date(w.started_at)) : "läuft"],
          ["Sätze", String(sets.length)],
          ["Volumen", `${Math.round(volume).toLocaleString("de-DE")} kg`],
        ].map(([l, v]) => (
          <Card key={l} className="p-3">
            <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted">{l}</p>
            <p className="mt-1 font-mono text-lg font-bold tabular-nums">{v}</p>
          </Card>
        ))}
      </div>
      <Rating w={w} prev={prev} names={ex} />

      <div className="mt-5 flex flex-col gap-2">
        {w.workout_exercises.map((we) => {
          const e = ex.get(we.exercise_id);
          const ws = we.workout_sets.filter((s) => !s.is_warmup);
          return (
            <Link key={we.id} href={`/training/uebung/${we.id}`}>
              <Card className="flex items-start gap-3 p-3">
                <MuscleIcon id={e?.muscle_group_id ?? "chest"} size={36} />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{e?.name ?? "Übung"}</p>
                  <p className="font-mono text-sm tabular-nums text-muted">
                    {ws.length ? ws.map((s) => `${kg(s.weight_kg)}×${s.reps}`).join("  ") : "keine Sätze"}
                  </p>
                </div>
                {ws.length > 0 && (
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <WeightChange now={topWeightOf(ws)} before={prev.lastTopWeight.get(we.exercise_id)} />
                    <Delta now={e1rmOf(ws)} before={prev.e1rmByExercise.get(we.exercise_id)} className="text-xs" />
                  </div>
                )}
              </Card>
            </Link>
          );
        })}
      </div>

      <button className="mt-10 w-full text-sm text-red-400" onClick={() => setConfirm(true)}>
        Training löschen
      </button>
      <Sheet open={confirm} onClose={() => setConfirm(false)} title="Training löschen?">
        <div className="flex flex-col gap-3 pb-2">
          <p className="text-sm text-muted">
            Alle Sätze dieses Trainings werden gelöscht und zählen nicht mehr im Fortschritt. Deine Übungen und Pläne bleiben.
          </p>
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await deleteWorkout(w.id);
              router.push("/");
              setConfirm(false);
              setBusy(false);
            }}
          >
            Endgültig löschen
          </Button>
        </div>
      </Sheet>
    </div>
  );
}

/** Kurze Bewertung: Gesamtvolumen gegenüber dem letzten Training am selben Tag, und wie viele Übungen besser waren. */
function Rating({
  w,
  prev,
  names,
}: {
  w: Awaited<ReturnType<typeof getWorkout>>;
  prev: Awaited<ReturnType<typeof previousVolumes>>;
  names: Map<string, { name: string }>;
}) {
  const perf = performanceChange(w.workout_exercises, prev.e1rmByExercise);
  const vol = comparableVolume(w.workout_exercises, prev.byExercise);
  const trained = w.workout_exercises.filter((e) => e1rmOf(e.workout_sets) > 0).map((e) => e.exercise_id);
  const nameOf = (id: string) => names.get(id)?.name ?? "Übung";
  // Übungen, die mit einem anderen Trainingstag verglichen wurden (z. B. nach Planänderung).
  const otherDay = trained.filter((id) => prev.fromOtherDay.has(id));
  // Übungen ohne jeden Vergleichswert (ganz neu).
  const brandNew = trained.filter((id) => !prev.e1rmByExercise.has(id));
  if (!perf && !vol.before) {
    return (
      <Card className="mt-2 p-4 text-sm text-muted">
        Erstes Mal {w.name} – beim nächsten Mal siehst du hier den Vergleich.
      </Card>
    );
  }
  const pct = perf ? Math.round(perf.pct * 10) / 10 : 0;
  return (
    <Card className="mt-2 p-4">
      <p className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted">Im Vergleich zum letzten {w.name}</p>
      {perf && (
        <>
          <p className="mt-1 text-lg font-semibold">
            Leistung{" "}
            <span className={`font-mono tabular-nums ${pct > 0 ? "text-accent" : pct < 0 ? "text-red-400" : "text-muted"}`}>
              {pct > 0 ? "▲ +" : pct < 0 ? "▼ " : "= "}
              {pct.toLocaleString("de-DE")} %
            </span>
          </p>
          <p className="mt-0.5 text-sm text-muted">
            {perf.better} von {perf.compared} Übungen stärker
          </p>
        </>
      )}
      {vol.before ? (
        <p className="mt-2 text-xs text-muted">
          Volumen <Delta now={vol.now} before={vol.before} />
          {prev.totalDate && ` · verglichen mit ${longDate(prev.totalDate)}`}
          {vol.notCompared.length > 0 && " · nur gleiche Übungen"}
        </p>
      ) : null}
      {otherDay.length > 0 && (
        <p className="mt-2 text-xs text-muted">
          {otherDay
            .map((id) => {
              const o = prev.fromOtherDay.get(id)!;
              return `${nameOf(id)}: verglichen mit ${o.name} (${longDate(o.started_at)})`;
            })
            .join(" · ")}
        </p>
      )}
      {brandNew.length > 0 && (
        <p className="mt-2 text-xs text-muted">Neu, noch ohne Vergleich: {brandNew.map(nameOf).join(", ")}</p>
      )}
      <p className="mt-2 text-[11px] leading-relaxed text-muted/70">
        Leistung = geschätztes Maximalgewicht (1RM) des besten Satzes je Übung, Durchschnitt der Veränderung.
      </p>
    </Card>
  );
}

/** Gewichtsänderung gegenüber dem letzten Mal dieser Übung (wie in der Fortschritt-Übersicht). */
function WeightChange({ now, before }: { now: number; before: number | undefined }) {
  if (!before || now <= 0) return null;
  const d = Math.round((now - before) * 100) / 100;
  if (d === 0) return null;
  return (
    <span
      className={`rounded-full px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${
        d > 0 ? "bg-accent/15 text-accent" : "text-muted"
      }`}
    >
      {d > 0 ? `+${kg(d)} kg` : `${kg(d)} kg`}
    </span>
  );
}
