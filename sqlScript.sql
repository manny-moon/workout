-- =========================================================
-- Setup
-- =========================================================
create extension if not exists pgcrypto;

-- Keeps updated_at fresh on every update
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- =========================================================
-- exercises: exercise templates owned by a user
-- =========================================================
create table if not exists public.exercises (
  exercise_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  category text,
  notes text,
  sets text,
  reps text,
  weight_lb text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint exercises_name_not_blank check (length(trim(name)) > 0)
);

-- Unique name per user (case-insensitive); also speeds up lookups by user_id
create unique index if not exists exercises_user_name_uniq
  on public.exercises (user_id, lower(name));

drop trigger if exists set_exercises_updated_at on public.exercises;
create trigger set_exercises_updated_at
  before update on public.exercises
  for each row execute function public.set_updated_at();

-- Row-level security: every request carries the user's session token, and
-- auth.uid() reads the user from it. These policies limit each user to their
-- own rows, so the app doesn't need its own user checks or .eq('user_id', ...) filters.
-- The same pattern applies to workouts, categories and workout_exercises below.
alter table public.exercises enable row level security;

drop policy if exists exercises_select_own on public.exercises;
create policy exercises_select_own on public.exercises
  for select using (user_id = auth.uid());

drop policy if exists exercises_insert_own on public.exercises;
create policy exercises_insert_own on public.exercises
  for insert with check (user_id = auth.uid());

drop policy if exists exercises_update_own on public.exercises;
create policy exercises_update_own on public.exercises
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists exercises_delete_own on public.exercises;
create policy exercises_delete_own on public.exercises
  for delete using (user_id = auth.uid());


-- =========================================================
-- workouts: workouts owned by a user
-- =========================================================
create table if not exists public.workouts (
  workout_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null,
  workout_date date,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workouts_name_not_blank check (length(trim(name)) > 0)
);

-- Speeds up lookups by user_id (app queries + RLS)
create index if not exists workouts_user_id_idx
  on public.workouts (user_id);

drop trigger if exists set_workouts_updated_at on public.workouts;
create trigger set_workouts_updated_at
  before update on public.workouts
  for each row execute function public.set_updated_at();

alter table public.workouts enable row level security;

drop policy if exists workouts_select_own on public.workouts;
create policy workouts_select_own on public.workouts
  for select using (user_id = auth.uid());

drop policy if exists workouts_insert_own on public.workouts;
create policy workouts_insert_own on public.workouts
  for insert with check (user_id = auth.uid());

drop policy if exists workouts_update_own on public.workouts;
create policy workouts_update_own on public.workouts
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists workouts_delete_own on public.workouts;
create policy workouts_delete_own on public.workouts
  for delete using (user_id = auth.uid());


-- =========================================================
-- workout_exercises: ordered exercises inside a workout
-- (rows sharing superset_group_id form a superset)
-- =========================================================
create table if not exists public.workout_exercises (
  workout_exercise_id uuid primary key default gen_random_uuid(),
  workout_id uuid not null references public.workouts(workout_id) on delete cascade,
  exercise_id uuid not null references public.exercises(exercise_id) on delete restrict,
  position integer not null,
  superset_group_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workout_exercises_position_nonnegative check (position >= 0),
  -- deferrable: checked when the transaction ends, so reorders can swap positions mid-way.
  -- If two exercises still share a position at the end, the whole transaction fails and nothing is saved.
  -- The constraint's index also speeds up lookups by workout_id.
  constraint workout_exercises_workout_position_uniq unique (workout_id, position) deferrable initially deferred
);

-- Speeds up the "on delete restrict" check when deleting an exercise
create index if not exists workout_exercises_exercise_id_idx
  on public.workout_exercises (exercise_id);

drop trigger if exists set_workout_exercises_updated_at on public.workout_exercises;
create trigger set_workout_exercises_updated_at
  before update on public.workout_exercises
  for each row execute function public.set_updated_at();

alter table public.workout_exercises enable row level security;

-- Access is allowed when the parent workout belongs to the user
drop policy if exists workout_exercises_select_own on public.workout_exercises;
create policy workout_exercises_select_own on public.workout_exercises
  for select using (
    exists (select 1 from public.workouts w
            where w.workout_id = workout_exercises.workout_id and w.user_id = auth.uid())
  );

drop policy if exists workout_exercises_insert_own on public.workout_exercises;
create policy workout_exercises_insert_own on public.workout_exercises
  for insert with check (
    exists (select 1 from public.workouts w
            where w.workout_id = workout_exercises.workout_id and w.user_id = auth.uid())
  );

drop policy if exists workout_exercises_update_own on public.workout_exercises;
create policy workout_exercises_update_own on public.workout_exercises
  for update
  using (
    exists (select 1 from public.workouts w
            where w.workout_id = workout_exercises.workout_id and w.user_id = auth.uid())
  )
  with check (
    exists (select 1 from public.workouts w
            where w.workout_id = workout_exercises.workout_id and w.user_id = auth.uid())
  );

drop policy if exists workout_exercises_delete_own on public.workout_exercises;
create policy workout_exercises_delete_own on public.workout_exercises
  for delete using (
    exists (select 1 from public.workouts w
            where w.workout_id = workout_exercises.workout_id and w.user_id = auth.uid())
  );

-- =========================================================
-- categories : the user's own categories, defaults and customs
-- =========================================================
create table if not exists public.categories(
  category_id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  color text not null default '#6b7280',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_name_not_blank check (length(trim(name)) > 0)
);

-- Unique name per user (case-insensitive); also speeds up lookups by user_id
create unique index if not exists categories_user_name_uniq
  on public.categories (user_id, lower(name));

drop trigger if exists set_categories_updated_at on public.categories;
create trigger set_categories_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

alter table public.categories enable row level security;

drop policy if exists categories_select_own on public.categories;
create policy categories_select_own on public.categories
  for select using (user_id = auth.uid());

drop policy if exists categories_insert_own on public.categories;
create policy categories_insert_own on public.categories
  for insert with check (user_id = auth.uid());

drop policy if exists categories_update_own on public.categories;
create policy categories_update_own on public.categories
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists categories_delete_own on public.categories;
create policy categories_delete_own on public.categories
  for delete using (user_id = auth.uid());

-- =========================================================
-- exercise_categories: which categories each exercise is tagged with
-- =========================================================
create table if not exists public.exercise_categories (
  exercise_id uuid not null references public.exercises(exercise_id) on delete cascade,
  category_id uuid not null references public.categories(category_id) on delete cascade,
  primary key (exercise_id, category_id)
);

alter table public.exercise_categories enable row level security;

-- Access is allowed when the parent exercise belongs to the user
drop policy if exists exercise_categories_select_own on public.exercise_categories;
create policy exercise_categories_select_own on public.exercise_categories
  for select using (
    exists (select 1 from public.exercises p
            where p.exercise_id = exercise_categories.exercise_id and p.user_id = auth.uid())
  );

-- Inserts also require the category to belong to the user
drop policy if exists exercise_categories_insert_own on public.exercise_categories;
create policy exercise_categories_insert_own on public.exercise_categories
  for insert with check (
    exists (select 1 from public.exercises p
            where p.exercise_id = exercise_categories.exercise_id and p.user_id = auth.uid())
    and exists (select 1 from public.categories c
            where c.category_id = exercise_categories.category_id and c.user_id = auth.uid())
  );

drop policy if exists exercise_categories_delete_own on public.exercise_categories;
create policy exercise_categories_delete_own on public.exercise_categories
  for delete using (
    exists (select 1 from public.exercises p
            where p.exercise_id = exercise_categories.exercise_id and p.user_id = auth.uid())
  );


-- =========================================================
-- workout_categories: which categories each workout is tagged with
-- =========================================================
create table if not exists public.workout_categories (
  workout_id uuid not null references public.workouts(workout_id) on delete cascade,
  category_id uuid not null references public.categories(category_id) on delete cascade,
  primary key (workout_id, category_id)
);

alter table public.workout_categories enable row level security;

-- Access is allowed when the parent workout belongs to the user
drop policy if exists workout_categories_select_own on public.workout_categories;
create policy workout_categories_select_own on public.workout_categories
  for select using (
    exists (select 1 from public.workouts p
            where p.workout_id = workout_categories.workout_id and p.user_id = auth.uid())
  );

-- Inserts also require the category to belong to the user
drop policy if exists workout_categories_insert_own on public.workout_categories;
create policy workout_categories_insert_own on public.workout_categories
  for insert with check (
    exists (select 1 from public.workouts p
            where p.workout_id = workout_categories.workout_id and p.user_id = auth.uid())
    and exists (select 1 from public.categories c
            where c.category_id = workout_categories.category_id and c.user_id = auth.uid())
  );

drop policy if exists workout_categories_delete_own on public.workout_categories;
create policy workout_categories_delete_own on public.workout_categories
  for delete using (
    exists (select 1 from public.workouts p
            where p.workout_id = workout_categories.workout_id and p.user_id = auth.uid())
  );
