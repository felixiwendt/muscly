"use client";

import { createClient } from "./supabase/client";
import { must } from "./use-data";
import type {
  Exercise,
  LastSet,
  Plan,
  PlanDay,
  PlanDayExercise,
  SessionStat,
  Workout,
  WorkoutExercise,
  WorkoutSet,
} from "./types";

const db = () => createClient();

export async function listExercises(): Promise<Exercise[]> {
  return must(await db().from("exercises").select("*").is("archived_at", null).order("name"));
}

export async function getExercise(id: string): Promise<Exercise> {
  return must(await db().from("exercises").select("*").eq("id", id).single());
}

export async function saveExercise(
  input: Pick<Exercise, "name" | "muscle_group_id" | "kind"> & { id?: string },
): Promise<Exercise> {
  const { id, ...fields } = input;
  const q = id
    ? db().from("exercises").update(fields).eq("id", id)
    : db().from("exercises").insert(fields);
  const res = await q.select().single();
  if (res.error?.code === "23505") throw new Error("Eine Übung mit diesem Namen gibt es schon.");
  return must(res);
}

/** Übung ausblenden. Historie bleibt erhalten, Pläne verlieren die Übung. */
export async function archiveExercise(id: string) {
  must(await db().from("plan_day_exercises").delete().eq("exercise_id", id));
  must(await db().from("exercises").update({ archived_at: new Date().toISOString() }).eq("id", id));
}

// ---------------------------------------------------------------- Pläne

export type PlanWithDays = Plan & {
  plan_days: (PlanDay & { plan_day_exercises: PlanDayExercise[] })[];
};

export async function listPlans(): Promise<PlanWithDays[]> {
  const plans = must(
    await db()
      .from("plans")
      .select("*, plan_days(*, plan_day_exercises(*))")
      .is("archived_at", null)
      .order("created_at"),
  ) as PlanWithDays[];
  for (const p of plans) sortPlan(p);
  return plans;
}

export async function getPlan(id: string): Promise<PlanWithDays> {
  const p = must(
    await db().from("plans").select("*, plan_days(*, plan_day_exercises(*))").eq("id", id).single(),
  ) as PlanWithDays;
  return sortPlan(p);
}

function sortPlan(p: PlanWithDays) {
  p.plan_days.sort((a, b) => a.position - b.position);
  for (const d of p.plan_days) d.plan_day_exercises.sort((a, b) => a.position - b.position);
  return p;
}

export async function createPlan(name: string, days: number): Promise<Plan> {
  const hasActive = must(await db().from("plans").select("id").eq("is_active", true).is("archived_at", null));
  const plan = must(
    await db().from("plans").insert({ name, is_active: hasActive.length === 0 }).select().single(),
  ) as Plan;
  const rows = Array.from({ length: days }, (_, i) => ({
    plan_id: plan.id,
    name: `Tag ${String.fromCharCode(65 + i)}`,
    position: i,
  }));
  if (rows.length) must(await db().from("plan_days").insert(rows));
  return plan;
}

export async function updatePlan(id: string, fields: Partial<Pick<Plan, "name">>) {
  must(await db().from("plans").update(fields).eq("id", id));
}

export async function activatePlan(id: string) {
  must(await db().from("plans").update({ is_active: false }).eq("is_active", true));
  must(await db().from("plans").update({ is_active: true }).eq("id", id));
}

export async function archivePlan(id: string) {
  must(
    await db()
      .from("plans")
      .update({ archived_at: new Date().toISOString(), is_active: false })
      .eq("id", id),
  );
}

export async function addDay(planId: string, position: number, name: string) {
  must(await db().from("plan_days").insert({ plan_id: planId, position, name }));
}

export async function renameDay(id: string, name: string) {
  must(await db().from("plan_days").update({ name }).eq("id", id));
}

export async function deleteDay(id: string) {
  must(await db().from("plan_days").delete().eq("id", id));
}

export async function addDayExercise(dayId: string, exerciseId: string, position: number) {
  must(
    await db()
      .from("plan_day_exercises")
      .insert({ plan_day_id: dayId, exercise_id: exerciseId, position }),
  );
}

/** Übung an dieser Stelle im Plan gegen eine andere tauschen, die Position bleibt. */
export async function replaceDayExercise(id: string, exerciseId: string) {
  must(await db().from("plan_day_exercises").update({ exercise_id: exerciseId }).eq("id", id));
}

export async function deleteDayExercise(id: string) {
  must(await db().from("plan_day_exercises").delete().eq("id", id));
}

/** Positionen zweier Einträge tauschen (Reihenfolge ändern). */
export async function swapPositions(
  table: "plan_days" | "plan_day_exercises" | "workout_exercises",
  a: { id: string; position: number },
  b: { id: string; position: number },
) {
  must(await db().from(table).update({ position: b.position }).eq("id", a.id));
  must(await db().from(table).update({ position: a.position }).eq("id", b.id));
}

// ---------------------------------------------------------------- Trainings

export async function getRunningWorkout(): Promise<Workout | null> {
  return must(await db().from("workouts").select("*").is("ended_at", null).maybeSingle());
}

export async function startWorkout(day: PlanDay & { plan_day_exercises: PlanDayExercise[] }) {
  const w = must(
    await db().from("workouts").insert({ plan_day_id: day.id, name: day.name }).select().single(),
  ) as Workout;
  const rows = day.plan_day_exercises.map((e, i) => ({
    workout_id: w.id,
    exercise_id: e.exercise_id,
    position: i,
  }));
  if (rows.length) must(await db().from("workout_exercises").insert(rows));
  return w;
}

export async function finishWorkout(id: string) {
  must(await db().from("workouts").update({ ended_at: new Date().toISOString() }).eq("id", id));
}

/** Training verwerfen (nur wenn noch keine Arbeitssätze drin sind sinnvoll). */
export async function deleteWorkout(id: string) {
  must(await db().from("workouts").delete().eq("id", id));
}

export type WorkoutFull = Workout & {
  workout_exercises: (WorkoutExercise & { workout_sets: WorkoutSet[] })[];
};

export async function getWorkout(id: string): Promise<WorkoutFull> {
  const w = must(
    await db().from("workouts").select("*, workout_exercises(*, workout_sets(*))").eq("id", id).single(),
  ) as WorkoutFull;
  w.workout_exercises.sort((a, b) => a.position - b.position);
  for (const e of w.workout_exercises) e.workout_sets.sort((a, b) => a.set_number - b.set_number);
  return w;
}

export async function recentWorkouts(limit = 5): Promise<WorkoutFull[]> {
  return must(
    await db()
      .from("workouts")
      .select("*, workout_exercises(*, workout_sets(*))")
      .not("ended_at", "is", null)
      .order("started_at", { ascending: false })
      .limit(limit),
  ) as WorkoutFull[];
}

/** Alle abgeschlossenen Trainings eines Trainingstags (gleiche plan_day_id oder gleicher Name), neueste zuerst. */
export async function workoutsOfDay(day: { id: string; name: string }): Promise<WorkoutFull[]> {
  const name = day.name.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return must(
    await db()
      .from("workouts")
      .select("*, workout_exercises(*, workout_sets(*))")
      .not("ended_at", "is", null)
      .or(`plan_day_id.eq.${day.id},name.eq."${name}"`)
      .order("started_at", { ascending: false }),
  ) as WorkoutFull[];
}

export async function addWorkoutExercise(workoutId: string, exerciseId: string, position: number) {
  must(
    await db().from("workout_exercises").insert({ workout_id: workoutId, exercise_id: exerciseId, position }),
  );
}

export async function removeWorkoutExercise(id: string) {
  must(await db().from("workout_exercises").delete().eq("id", id));
}

/** Eigene Trainingsnotiz (nicht exercises.notes, dort stehen Aufwärmgewicht usw.). */
export async function updateTrainingNote(id: string, note: string) {
  must(await db().from("exercises").update({ training_note: note.trim() || null }).eq("id", id));
}

export async function setExerciseDone(id: string, done: boolean) {
  must(
    await db()
      .from("workout_exercises")
      .update({ completed_at: done ? new Date().toISOString() : null })
      .eq("id", id),
  );
}

export async function getWorkoutExercise(id: string) {
  return must(
    await db()
      .from("workout_exercises")
      .select("*, workout_sets(*), workouts(*), exercises(*)")
      .eq("id", id)
      .single(),
  ) as WorkoutExercise & { workout_sets: WorkoutSet[]; workouts: Workout; exercises: Exercise };
}

export async function addSet(set: Omit<WorkoutSet, "id" | "completed_at">) {
  return must(await db().from("workout_sets").insert(set).select().single()) as WorkoutSet;
}

export async function updateSet(id: string, fields: Pick<WorkoutSet, "weight_kg" | "reps">) {
  must(await db().from("workout_sets").update(fields).eq("id", id));
}

export async function deleteSet(id: string) {
  must(await db().from("workout_sets").delete().eq("id", id));
}

/**
 * Verlauf einer Übung für die Vorbefüllung (ohne das laufende Training):
 * Arbeitssätze aus dem letzten Training und das zuletzt benutzte Aufwärmgewicht.
 */
export async function exerciseHistory(
  exerciseId: string,
  excludeWorkoutId?: string,
): Promise<{ last: LastSet[]; warmupWeight: number | null }> {
  const rows = must(
    await db()
      .from("workout_exercises")
      .select("id, workouts!inner(id, started_at), workout_sets(set_number, weight_kg, reps, is_warmup)")
      .eq("exercise_id", exerciseId)
      .neq("workout_id", excludeWorkoutId ?? "00000000-0000-0000-0000-000000000000"),
  ) as unknown as {
    workouts: { id: string; started_at: string };
    workout_sets: { set_number: number; weight_kg: number; reps: number; is_warmup: boolean }[];
  }[];
  rows.sort((a, b) => b.workouts.started_at.localeCompare(a.workouts.started_at));

  const warm = rows.flatMap((r) => r.workout_sets.filter((s) => s.is_warmup && Number(s.weight_kg) > 0))[0];
  const lastRow = rows.find((r) => r.workout_sets.some((s) => !s.is_warmup));
  const last = (lastRow?.workout_sets ?? [])
    .filter((s) => !s.is_warmup)
    .sort((a, b) => a.set_number - b.set_number)
    .map((s) => ({
      exercise_id: exerciseId,
      workout_started_at: lastRow!.workouts.started_at,
      set_number: s.set_number,
      weight_kg: Number(s.weight_kg),
      reps: s.reps,
    }));
  return { last, warmupWeight: warm ? Number(warm.weight_kg) : null };
}

// ---------------------------------------------------------------- Fortschritt

export async function sessionStats(exerciseId?: string): Promise<SessionStat[]> {
  let q = db().from("exercise_session_stats").select("*").order("started_at");
  if (exerciseId) q = q.eq("exercise_id", exerciseId);
  const rows = must(await q) as SessionStat[];
  return rows.map((r) => ({
    ...r,
    top_weight_kg: Number(r.top_weight_kg),
    volume_kg: Number(r.volume_kg),
    est_1rm_kg: Number(r.est_1rm_kg),
    reps_at_top_total: Number(r.reps_at_top_total),
    total_reps: Number(r.total_reps),
    weight_block: Number(r.weight_block),
  }));
}

/** Arbeitssätze je Training für eine Übung (für die Wdh-Aufschlüsselung). */
export async function workingSetsByWorkout(exerciseId: string) {
  const rows = must(
    await db()
      .from("workout_exercises")
      .select("workout_id, workout_sets(set_number, weight_kg, reps, is_warmup)")
      .eq("exercise_id", exerciseId),
  ) as { workout_id: string; workout_sets: { set_number: number; weight_kg: number; reps: number; is_warmup: boolean }[] }[];
  const map = new Map<string, { weight_kg: number; reps: number }[]>();
  for (const r of rows) {
    const sets = r.workout_sets
      .filter((s) => !s.is_warmup)
      .sort((a, b) => a.set_number - b.set_number)
      .map((s) => ({ weight_kg: Number(s.weight_kg), reps: s.reps }));
    map.set(r.workout_id, [...(map.get(r.workout_id) ?? []), ...sets]);
  }
  return map;
}


/** Alle Trainings ab `since` (für den Kalender). */
export async function workoutDates(since: Date) {
  return must(
    await db().from("workouts").select("id, started_at, ended_at").gte("started_at", since.toISOString()).order("started_at"),
  ) as { id: string; started_at: string; ended_at: string | null }[];
}

/** Volumen (kg × Wdh, ohne Aufwärmen) einer Liste von Sätzen. */
export function volumeOf(sets: { is_warmup: boolean; weight_kg: number | string; reps: number }[]) {
  return sets.filter((s) => !s.is_warmup).reduce((a, s) => a + Number(s.weight_kg) * s.reps, 0);
}

/**
 * Geschätztes 1RM (Epley: Gewicht × (1 + Wdh/30)) des besten Arbeitssatzes.
 * Bewertet Gewicht und Wdh zusammen in einer Zahl.
 */
export function e1rmOf(sets: { is_warmup: boolean; weight_kg: number | string; reps: number }[]) {
  return sets
    .filter((s) => !s.is_warmup && s.reps > 0)
    .reduce((best, s) => Math.max(best, Number(s.weight_kg) * (1 + s.reps / 30)), 0);
}

/** Schwerstes Gewicht unter den Arbeitssätzen (wie top_weight_kg in exercise_session_stats). */
export function topWeightOf(sets: { is_warmup: boolean; weight_kg: number | string; reps: number }[]) {
  return sets.filter((s) => !s.is_warmup).reduce((top, s) => Math.max(top, Number(s.weight_kg)), 0);
}

/** Durchschnittliche Veränderung des 1RM in Prozent über alle vergleichbaren Übungen. */
export function performanceChange(
  exercises: { exercise_id: string; workout_sets: { is_warmup: boolean; weight_kg: number | string; reps: number }[] }[],
  before: Map<string, number>,
) {
  const pairs = exercises
    .map((e) => ({ now: e1rmOf(e.workout_sets), prev: before.get(e.exercise_id) ?? 0 }))
    .filter((p) => p.now > 0 && p.prev > 0);
  if (!pairs.length) return null;
  const avg = pairs.reduce((a, p) => a + (p.now - p.prev) / p.prev, 0) / pairs.length;
  return { pct: avg * 100, better: pairs.filter((p) => p.now > p.prev + 0.05).length, compared: pairs.length };
}

/**
 * Vergleichswerte aus früheren Trainings. Grundsätzlich wird mit dem letzten Training
 * desselben Trainingstags verglichen (Ganzkörper 1 mit Ganzkörper 1). Übungen, die dort
 * nicht vorkamen (z. B. nach einer Planänderung), werden mit ihrem letzten Mal an einem
 * anderen Tag verglichen (`fromOtherDay`).
 */
export async function previousVolumes(w: Workout) {
  return compareWithHistory(w, await finishedWorkoutsForComparison({ before: w.started_at, limit: 60 }));
}

type HistoryRow = {
  id: string;
  name: string;
  plan_day_id: string | null;
  started_at: string;
  workout_exercises: { exercise_id: string; workout_sets: { is_warmup: boolean; weight_kg: number; reps: number }[] }[];
};

/** Abgeschlossene Trainings (neueste zuerst), schlank geladen für Vergleiche. */
async function finishedWorkoutsForComparison({ before, limit }: { before?: string; limit: number }) {
  let q = db()
    .from("workouts")
    .select("id, name, plan_day_id, started_at, workout_exercises(exercise_id, workout_sets(is_warmup, weight_kg, reps))")
    .not("ended_at", "is", null);
  if (before) q = q.lt("started_at", before);
  return must(await q.order("started_at", { ascending: false }).limit(limit)) as HistoryRow[];
}

/** Vergleichswerte für `w` aus `rows` (frühere Trainings, neueste zuerst). */
function compareWithHistory(w: Pick<Workout, "name" | "plan_day_id">, rows: HistoryRow[]) {
  const sameDay = rows.find((r) => (w.plan_day_id && r.plan_day_id === w.plan_day_id) || r.name === w.name);
  // Volumen je Übung beim letzten gleichen Trainingstag (für den Volumenvergleich über gemeinsame Übungen).
  const byExercise = new Map<string, number>();
  const e1rmByExercise = new Map<string, number>();
  for (const e of sameDay?.workout_exercises ?? []) {
    const v = volumeOf(e.workout_sets);
    if (v > 0) byExercise.set(e.exercise_id, (byExercise.get(e.exercise_id) ?? 0) + v);
    const r = e1rmOf(e.workout_sets);
    if (r > 0) e1rmByExercise.set(e.exercise_id, Math.max(e1rmByExercise.get(e.exercise_id) ?? 0, r));
  }
  // Rückgriff: letztes Mal der Übung an einem beliebigen anderen Tag.
  const fromOtherDay = new Map<string, { name: string; started_at: string }>();
  for (const r of rows) {
    if (r === sameDay) continue;
    const best = new Map<string, number>();
    for (const e of r.workout_exercises) {
      const v = e1rmOf(e.workout_sets);
      if (v > 0) best.set(e.exercise_id, Math.max(best.get(e.exercise_id) ?? 0, v));
    }
    for (const [id, v] of best) {
      if (e1rmByExercise.has(id)) continue;
      e1rmByExercise.set(id, v);
      fromOtherDay.set(id, { name: r.name, started_at: r.started_at });
    }
  }
  // Schwerstes Arbeitsgewicht je Übung beim letzten Mal davor, egal an welchem Tag
  // (für die Anzeige „Gewicht erhöht“ in der Trainingsansicht).
  const lastTopWeight = new Map<string, number>();
  for (const r of rows) {
    for (const e of r.workout_exercises) {
      if (lastTopWeight.has(e.exercise_id)) continue;
      const top = topWeightOf(e.workout_sets);
      if (top > 0) lastTopWeight.set(e.exercise_id, top);
    }
  }
  return { totalDate: sameDay?.started_at ?? null, byExercise, e1rmByExercise, fromOtherDay, lastTopWeight };
}

/**
 * Leistungs-%-Veränderung (wie oben in der Bewertung eines Trainings) für mehrere Trainings
 * auf einmal, mit nur einer Abfrage. Gibt je Training-ID die gerundete Prozentzahl zurück,
 * oder null, wenn es nichts zu vergleichen gibt.
 */
export async function performanceByWorkout(workouts: WorkoutFull[]) {
  const result = new Map<string, number | null>();
  if (!workouts.length) return result;
  const all = await finishedWorkoutsForComparison({ limit: 1000 });
  for (const w of workouts) {
    const earlier = all.filter((r) => r.started_at < w.started_at).slice(0, 60);
    const perf = performanceChange(w.workout_exercises, compareWithHistory(w, earlier).e1rmByExercise);
    result.set(w.id, perf ? Math.round(perf.pct * 10) / 10 : null);
  }
  return result;
}

/**
 * Volumenvergleich nur über Übungen, die in beiden Trainings vorkommen. So verfälschen
 * hinzugefügte, gestrichene oder getauschte Übungen das Ergebnis nicht.
 */
export function comparableVolume(
  exercises: { exercise_id: string; workout_sets: { is_warmup: boolean; weight_kg: number | string; reps: number }[] }[],
  before: Map<string, number>,
) {
  const ids = new Set(exercises.map((e) => e.exercise_id));
  let now = 0;
  for (const e of exercises) if (before.has(e.exercise_id)) now += volumeOf(e.workout_sets);
  let prev = 0;
  for (const id of ids) prev += before.get(id) ?? 0;
  const notCompared = [...ids].filter((id) => !before.has(id));
  return { now, before: prev, notCompared };
}
