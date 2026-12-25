-- Recommended extension for UUID generation
create extension if not exists pgcrypto;

-- Keep updated_at fresh on updates
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 2) Exercise templates owned by a user
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  category text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exercises_name_not_blank check (length(trim(name)) > 0)
);

-- No duplicate exercise names per user (case-insensitive).
-- Also covers "load this user's exercises" lookups, since user_id comes first.
create unique index if not exists exercises_user_name_uniq
  on public.exercises (user_id, lower(name));

-- 3) Workouts owned by a user
create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  workout_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workouts_name_not_blank check (length(trim(name)) > 0)
);

-- Fast "load this user's workouts" lookups (also used by RLS checks)
create index if not exists workouts_user_id_idx
  on public.workouts (user_id);

-- 4) Exercises inside a workout (ordered list + metrics + supersets)
create table if not exists public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete restrict,
  position integer not null,
  sets text,
  reps text,
  weight_lb text,
  superset_group_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workout_exercises_position_nonnegative check (position >= 0)
);

-- No two exercises share a position in the same workout (keeps order stable).
-- Also covers "load this workout's exercises" lookups, since workout_id comes first.
create unique index if not exists workout_exercises_workout_position_uniq
  on public.workout_exercises (workout_id, position);

-- Makes the "can't delete an exercise a workout still uses" check
-- (on delete restrict) fast instead of scanning every row
create index if not exists workout_exercises_exercise_id_idx
  on public.workout_exercises (exercise_id);

-- updated_at triggers
drop trigger if exists set_exercises_updated_at on public.exercises;
create trigger set_exercises_updated_at
before update on public.exercises
for each row execute function public.set_updated_at();

drop trigger if exists set_workouts_updated_at on public.workouts;
create trigger set_workouts_updated_at
before update on public.workouts
for each row execute function public.set_updated_at();

drop trigger if exists set_workout_exercises_updated_at on public.workout_exercises;
create trigger set_workout_exercises_updated_at
before update on public.workout_exercises
for each row execute function public.set_updated_at();

-- Row Level Security
alter table public.exercises enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_exercises enable row level security;

-- Exercises policies
drop policy if exists exercises_select_own on public.exercises;
create policy exercises_select_own
on public.exercises
for select
using (user_id = auth.uid());

drop policy if exists exercises_insert_own on public.exercises;
create policy exercises_insert_own
on public.exercises
for insert
with check (user_id = auth.uid());

drop policy if exists exercises_update_own on public.exercises;
create policy exercises_update_own
on public.exercises
for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists exercises_delete_own on public.exercises;
create policy exercises_delete_own
on public.exercises
for delete
using (user_id = auth.uid());

-- Workouts policies
drop policy if exists workouts_select_own on public.workouts;
create policy workouts_select_own
on public.workouts
for select
using (user_id = auth.uid());

drop policy if exists workouts_insert_own on public.workouts;
create policy workouts_insert_own
on public.workouts
for insert
with check (user_id = auth.uid());

drop policy if exists workouts_update_own on public.workouts;
create policy workouts_update_own
on public.workouts
for update
using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists workouts_delete_own on public.workouts;
create policy workouts_delete_own
on public.workouts
for delete
using (user_id = auth.uid());

-- Workout exercises policies (scoped through parent workout ownership)
drop policy if exists workout_exercises_select_own on public.workout_exercises;
create policy workout_exercises_select_own
on public.workout_exercises
for select
using (
  exists (
    select 1
    from public.workouts w
    where w.id = workout_exercises.workout_id
      and w.user_id = auth.uid()
  )
);

drop policy if exists workout_exercises_insert_own on public.workout_exercises;
create policy workout_exercises_insert_own
on public.workout_exercises
for insert
with check (
  exists (
    select 1
    from public.workouts w
    where w.id = workout_exercises.workout_id
      and w.user_id = auth.uid()
  )
);

drop policy if exists workout_exercises_update_own on public.workout_exercises;
create policy workout_exercises_update_own
on public.workout_exercises
for update
using (
  exists (
    select 1
    from public.workouts w
    where w.id = workout_exercises.workout_id
      and w.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1
    from public.workouts w
    where w.id = workout_exercises.workout_id
      and w.user_id = auth.uid()
  )
);

drop policy if exists workout_exercises_delete_own on public.workout_exercises;
create policy workout_exercises_delete_own
on public.workout_exercises
for delete
using (
  exists (
    select 1
    from public.workouts w
    where w.id = workout_exercises.workout_id
      and w.user_id = auth.uid()
  )
);