-- Muscly: Grundschema
-- Pläne -> Trainingstage -> Übungen; Trainings (Sessions) -> Übungen -> Sätze.
-- Jede Nutzertabelle hat user_id. Kind-Tabellen referenzieren den Elterndatensatz
-- über (id, user_id), damit niemand Daten an fremde Datensätze hängen kann.

------------------------------------------------------------------------------
-- Muskelgruppen (global, vorbefüllt, nur lesbar)
------------------------------------------------------------------------------
create table public.muscle_groups (
  id        text primary key,            -- z.B. 'chest'
  name      text not null,               -- Anzeigename (deutsch)
  color     text not null,               -- Hex-Farbe für das Icon
  position  smallint not null
);

insert into public.muscle_groups (id, name, color, position) values
  ('chest',      'Brust',       '#EF4444', 1),
  ('back',       'Rücken',      '#3B82F6', 2),
  ('shoulders',  'Schultern',   '#F97316', 3),
  ('biceps',     'Bizeps',      '#A855F7', 4),
  ('triceps',    'Trizeps',     '#EC4899', 5),
  ('forearms',   'Unterarme',   '#78716C', 6),
  ('quads',      'Quadrizeps',  '#22C55E', 7),
  ('hamstrings', 'Beinbeuger',  '#14B8A6', 8),
  ('glutes',     'Gesäß',       '#EAB308', 9),
  ('calves',     'Waden',       '#84CC16', 10),
  ('abs',        'Bauch',       '#06B6D4', 11);

------------------------------------------------------------------------------
-- Übungen (pro Nutzer, wiederverwendbar über alle Pläne)
------------------------------------------------------------------------------
create type public.exercise_kind as enum ('compound', 'isolation');

create table public.exercises (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name            text not null check (length(trim(name)) > 0),
  muscle_group_id text not null references public.muscle_groups (id),
  kind            public.exercise_kind not null,
  notes           text,
  archived_at     timestamptz,           -- "gelöscht", Historie bleibt erhalten
  created_at      timestamptz not null default now(),
  unique (id, user_id)
);
create unique index exercises_user_name_uniq on public.exercises (user_id, lower(name)) where archived_at is null;
create index exercises_muscle_group_idx on public.exercises (muscle_group_id);

------------------------------------------------------------------------------
-- Trainingspläne und Trainingstage
------------------------------------------------------------------------------
create table public.plans (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  is_active   boolean not null default false,
  archived_at timestamptz,
  created_at  timestamptz not null default now(),
  unique (id, user_id)
);
-- höchstens ein aktiver Plan pro Nutzer
create unique index plans_one_active_per_user on public.plans (user_id) where is_active;
create index plans_user_idx on public.plans (user_id);

create table public.plan_days (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid(),
  plan_id    uuid not null,
  name       text not null check (length(trim(name)) > 0),   -- z.B. "Push", "Tag A"
  position   smallint not null default 0,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (plan_id, user_id) references public.plans (id, user_id) on delete cascade
);
create index plan_days_plan_idx on public.plan_days (plan_id, user_id, position);

create table public.plan_day_exercises (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid(),
  plan_day_id     uuid not null,
  exercise_id     uuid not null,
  position        smallint not null default 0,
  target_sets     smallint check (target_sets between 1 and 20),
  target_reps_min smallint check (target_reps_min > 0),
  target_reps_max smallint check (target_reps_max >= target_reps_min),
  created_at      timestamptz not null default now(),
  foreign key (plan_day_id, user_id) references public.plan_days (id, user_id) on delete cascade,
  foreign key (exercise_id, user_id) references public.exercises (id, user_id) on delete cascade
);
create index plan_day_exercises_day_idx on public.plan_day_exercises (plan_day_id, user_id, position);
create index plan_day_exercises_exercise_idx on public.plan_day_exercises (exercise_id, user_id);

------------------------------------------------------------------------------
-- Trainings (eine Session = ein gestarteter Trainingstag)
------------------------------------------------------------------------------
create table public.workouts (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  plan_day_id uuid,
  name        text not null,              -- Kopie des Tagesnamens, bleibt auch wenn der Plan geändert wird
  started_at  timestamptz not null default now(),
  ended_at    timestamptz,                -- null = läuft gerade
  notes       text,
  unique (id, user_id),
  foreign key (plan_day_id, user_id) references public.plan_days (id, user_id) on delete set null (plan_day_id),
  check (ended_at is null or ended_at >= started_at)
);
-- höchstens ein laufendes Training pro Nutzer
create unique index workouts_one_running_per_user on public.workouts (user_id) where ended_at is null;
create index workouts_user_started_idx on public.workouts (user_id, started_at desc);
create index workouts_plan_day_idx on public.workouts (plan_day_id, user_id);

create table public.workout_exercises (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid(),
  workout_id   uuid not null,
  exercise_id  uuid not null,
  position     smallint not null default 0,
  completed_at timestamptz,               -- abgehakt
  unique (id, user_id),
  foreign key (workout_id, user_id) references public.workouts (id, user_id) on delete cascade,
  foreign key (exercise_id, user_id) references public.exercises (id, user_id) on delete restrict
);
create index workout_exercises_workout_idx on public.workout_exercises (workout_id, user_id, position);
create index workout_exercises_exercise_idx on public.workout_exercises (exercise_id, user_id);

create table public.workout_sets (
  id                  uuid primary key default gen_random_uuid(),
  user_id             uuid not null default auth.uid(),
  workout_exercise_id uuid not null,
  set_number          smallint not null check (set_number > 0),
  is_warmup           boolean not null default false,   -- Aufwärmsätze zählen in keiner Statistik
  weight_kg           numeric(6,2) not null check (weight_kg >= 0),
  reps                smallint not null check (reps >= 0),
  started_at          timestamptz,
  completed_at        timestamptz not null default now(),
  foreign key (workout_exercise_id, user_id) references public.workout_exercises (id, user_id) on delete cascade
);
create index workout_sets_we_idx on public.workout_sets (workout_exercise_id, user_id, set_number);

------------------------------------------------------------------------------
-- Rechte und Row Level Security
------------------------------------------------------------------------------
revoke all on public.muscle_groups, public.exercises, public.plans, public.plan_days,
  public.plan_day_exercises, public.workouts, public.workout_exercises, public.workout_sets
  from anon;

grant select on public.muscle_groups to authenticated;
grant select, insert, update, delete on public.exercises, public.plans, public.plan_days,
  public.plan_day_exercises, public.workouts, public.workout_exercises, public.workout_sets
  to authenticated;

alter table public.muscle_groups      enable row level security;
alter table public.exercises          enable row level security;
alter table public.plans              enable row level security;
alter table public.plan_days          enable row level security;
alter table public.plan_day_exercises enable row level security;
alter table public.workouts           enable row level security;
alter table public.workout_exercises  enable row level security;
alter table public.workout_sets       enable row level security;

create policy "Muskelgruppen lesen" on public.muscle_groups
  for select to authenticated using (true);

do $$
declare t text;
begin
  foreach t in array array['exercises','plans','plan_days','plan_day_exercises',
                           'workouts','workout_exercises','workout_sets']
  loop
    execute format(
      'create policy "Eigene Daten" on public.%I for all to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

------------------------------------------------------------------------------
-- Auswertungen (Views laufen mit den Rechten des Aufrufers -> RLS greift)
------------------------------------------------------------------------------

-- Pro Training und Übung eine Zeile mit Kennzahlen der Arbeitssätze.
-- top_weight_kg       = schwerstes Gewicht im Training (Basis für das Gewichts-Diagramm)
-- reps_at_top_total   = Summe der Wdh bei diesem Gewicht (Basis für das Wdh-Diagramm)
-- weight_block        = zählt hoch, sobald sich das Top-Gewicht ändert;
--                       "seit der letzten Erhöhung" = alle Zeilen mit dem höchsten weight_block
create view public.exercise_session_stats
with (security_invoker = true) as
with sets as (
  select
    we.user_id, we.exercise_id, w.id as workout_id, w.started_at,
    s.weight_kg, s.reps,
    max(s.weight_kg) over (partition by w.id, we.exercise_id) as top
  from public.workout_exercises we
  join public.workouts w     on w.id = we.workout_id
  join public.workout_sets s on s.workout_exercise_id = we.id
  where not s.is_warmup
),
per_session as (
  select
    user_id, exercise_id, workout_id, started_at,
    max(top)                                       as top_weight_kg,
    count(*)                                       as working_sets,
    sum(reps)                                      as total_reps,
    count(*)  filter (where weight_kg = top)       as sets_at_top,
    sum(reps) filter (where weight_kg = top)       as reps_at_top_total,
    max(reps) filter (where weight_kg = top)       as best_reps_at_top,
    sum(weight_kg * reps)                          as volume_kg,
    round(max(weight_kg * (1 + reps / 30.0)), 1)   as est_1rm_kg
  from sets
  group by user_id, exercise_id, workout_id, started_at
)
select
  p.*,
  sum(case when p.prev_top is distinct from p.top_weight_kg then 1 else 0 end)
    over (partition by p.user_id, p.exercise_id order by p.started_at) as weight_block
from (
  select ps.*, lag(ps.top_weight_kg) over (partition by ps.user_id, ps.exercise_id order by ps.started_at) as prev_top
  from per_session ps
) p;

-- Letzte Arbeitssätze je Übung (aus dem letzten Training, in dem sie gemacht wurde).
-- Damit werden Gewicht/Wdh beim nächsten Satz vorausgefüllt.
create view public.exercise_last_sets
with (security_invoker = true) as
with last_we as (
  select distinct on (we.user_id, we.exercise_id)
    we.user_id, we.exercise_id, we.id as workout_exercise_id, w.started_at
  from public.workout_exercises we
  join public.workouts w on w.id = we.workout_id
  where exists (select 1 from public.workout_sets s
                where s.workout_exercise_id = we.id and not s.is_warmup)
  order by we.user_id, we.exercise_id, w.started_at desc
)
select
  l.user_id, l.exercise_id, l.started_at as workout_started_at,
  s.set_number, s.weight_kg, s.reps
from last_we l
join public.workout_sets s on s.workout_exercise_id = l.workout_exercise_id and not s.is_warmup;

revoke all on public.exercise_session_stats, public.exercise_last_sets from anon;
grant select on public.exercise_session_stats, public.exercise_last_sets to authenticated;
