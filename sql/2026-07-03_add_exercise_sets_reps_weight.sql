-- Adds missing columns to public.exercises for global exercise defaults.
-- Safe to run multiple times.

ALTER TABLE public.exercises
  ADD COLUMN IF NOT EXISTS sets text,
  ADD COLUMN IF NOT EXISTS reps text,
  ADD COLUMN IF NOT EXISTS weight_lb text;

-- Backfill nulls so app code can safely treat these as strings.
UPDATE public.exercises
SET
  sets = COALESCE(sets, ''),
  reps = COALESCE(reps, ''),
  weight_lb = COALESCE(weight_lb, '')
WHERE sets IS NULL OR reps IS NULL OR weight_lb IS NULL;

-- Keep values non-null moving forward.
ALTER TABLE public.exercises
  ALTER COLUMN sets SET DEFAULT '',
  ALTER COLUMN reps SET DEFAULT '',
  ALTER COLUMN weight_lb SET DEFAULT '';

ALTER TABLE public.exercises
  ALTER COLUMN sets SET NOT NULL,
  ALTER COLUMN reps SET NOT NULL,
  ALTER COLUMN weight_lb SET NOT NULL;

-- Optional verification:
-- SELECT column_name, data_type, is_nullable, column_default
-- FROM information_schema.columns
-- WHERE table_schema = 'public'
--   AND table_name = 'exercises'
--   AND column_name IN ('sets', 'reps', 'weight_lb')
-- ORDER BY column_name;
