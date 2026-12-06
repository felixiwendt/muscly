export type ExerciseKind = "compound" | "isolation";

export type Exercise = {
  id: string;
  name: string;
  muscle_group_id: string;
  kind: ExerciseKind;
  notes: string | null;
  training_note: string | null;
  archived_at: string | null;
  created_at: string;
};

export type Plan = {
  id: string;
  name: string;
  is_active: boolean;
  archived_at: string | null;
  created_at: string;
};

export type PlanDay = {
  id: string;
  plan_id: string;
  name: string;
  position: number;
};

export type PlanDayExercise = {
  id: string;
  plan_day_id: string;
  exercise_id: string;
  position: number;
  target_sets: number | null;
  target_reps_min: number | null;
  target_reps_max: number | null;
  superset_with_prev: boolean;
};

export type Workout = {
  id: string;
  plan_day_id: string | null;
  name: string;
  started_at: string;
  ended_at: string | null;
};

export type WorkoutExercise = {
  id: string;
  workout_id: string;
  exercise_id: string;
  position: number;
  completed_at: string | null;
  superset_with_prev: boolean;
};

export type WorkoutSet = {
  id: string;
  workout_exercise_id: string;
  set_number: number;
  is_warmup: boolean;
  weight_kg: number;
  reps: number;
  started_at: string | null;
  completed_at: string;
};

export type SessionStat = {
  exercise_id: string;
  workout_id: string;
  started_at: string;
  top_weight_kg: number;
  working_sets: number;
  total_reps: number;
  sets_at_top: number;
  reps_at_top_total: number;
  best_reps_at_top: number;
  volume_kg: number;
  est_1rm_kg: number;
  weight_block: number;
};

export type LastSet = {
  exercise_id: string;
  workout_started_at: string;
  set_number: number;
  weight_kg: number;
  reps: number;
};
