-- Supersets: eine Übung kann mit der vorherigen (nach position) verbunden sein.
-- Rein additiv, bestehende Daten bleiben unverändert (Standard: false).
alter table public.plan_day_exercises add column if not exists superset_with_prev boolean not null default false;
alter table public.workout_exercises  add column if not exists superset_with_prev boolean not null default false;
