
DO $$
DECLARE
  v_user uuid := '42e8955e-8895-4809-8aeb-a80014018bec';
  v_workout uuid;
  v_superset uuid;

  v_bench uuid;
  v_row uuid;
  v_press uuid;
  v_curl uuid;
  v_extension uuid;

  c_chest uuid;
  c_back uuid;
  c_shoulders uuid;
  c_biceps uuid;
  c_triceps uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_user) THEN
    RAISE EXCEPTION 'User % not found in auth.users', v_user;
  END IF;

  -- Clear this user's data (category links cascade)
  DELETE FROM public.workout_exercises
  WHERE workout_id IN (
    SELECT workout_id FROM public.workouts WHERE user_id = v_user
  );
  DELETE FROM public.workouts WHERE user_id = v_user;
  DELETE FROM public.exercises WHERE user_id = v_user;
  DELETE FROM public.categories WHERE user_id = v_user;

  -- Categories
  INSERT INTO public.categories (user_id, name, color) VALUES (v_user, 'Chest', '#f97316')
  RETURNING category_id INTO c_chest;
  INSERT INTO public.categories (user_id, name, color) VALUES (v_user, 'Back', '#0ea5e9')
  RETURNING category_id INTO c_back;
  INSERT INTO public.categories (user_id, name, color) VALUES (v_user, 'Shoulders', '#8b5cf6')
  RETURNING category_id INTO c_shoulders;
  INSERT INTO public.categories (user_id, name, color) VALUES (v_user, 'Biceps', '#22c55e')
  RETURNING category_id INTO c_biceps;
  INSERT INTO public.categories (user_id, name, color) VALUES (v_user, 'Triceps', '#ef4444')
  RETURNING category_id INTO c_triceps;

  -- Exercises (category column kept until the app reads exercise_categories)
  INSERT INTO public.exercises (user_id, name, category, notes, sets, reps, weight_lb)
  VALUES (v_user, 'Bench Press', 'Chest', 'Flat barbell bench', '4', '8', '185')
  RETURNING exercise_id INTO v_bench;

  INSERT INTO public.exercises (user_id, name, category, notes, sets, reps, weight_lb)
  VALUES (v_user, 'Barbell Row', 'Back', 'Overhand grip', '4', '10', '155')
  RETURNING exercise_id INTO v_row;

  INSERT INTO public.exercises (user_id, name, category, notes, sets, reps, weight_lb)
  VALUES (v_user, 'Shoulder Press', 'Shoulders', 'Seated dumbbell press', '3', '10', '55')
  RETURNING exercise_id INTO v_press;

  INSERT INTO public.exercises (user_id, name, category, notes, sets, reps, weight_lb)
  VALUES (v_user, 'Dumbbell Curl', 'Biceps', 'Controlled tempo', '3', '12', '30')
  RETURNING exercise_id INTO v_curl;

  INSERT INTO public.exercises (user_id, name, category, notes, sets, reps, weight_lb)
  VALUES (v_user, 'Tricep Pushdown', 'Triceps', 'Rope attachment', '3', '12', '50')
  RETURNING exercise_id INTO v_extension;

  -- Exercise tags (Bench Press has two to test multi-select)
  INSERT INTO public.exercise_categories (exercise_id, category_id) VALUES
    (v_bench, c_chest),
    (v_bench, c_triceps),
    (v_row, c_back),
    (v_press, c_shoulders),
    (v_curl, c_biceps),
    (v_extension, c_triceps);

  -- Workout
  INSERT INTO public.workouts (user_id, name, workout_date, notes)
  VALUES (v_user, 'Upper Body A', current_date, 'Seeded sample workout')
  RETURNING workout_id INTO v_workout;

  INSERT INTO public.workout_categories (workout_id, category_id) VALUES
    (v_workout, c_chest),
    (v_workout, c_back);

  v_superset := gen_random_uuid();

  INSERT INTO public.workout_exercises
    (workout_id, exercise_id, position, superset_group_id)
  VALUES
    (v_workout, v_bench, 0, v_superset),
    (v_workout, v_row, 1, v_superset),
    (v_workout, v_press, 2, NULL),
    (v_workout, v_curl, 3, NULL),
    (v_workout, v_extension, 4, NULL);

END $$;

-- Quick check queries after running:

SELECT e.name, string_agg(c.name, ', ' ORDER BY c.name) AS categories
FROM public.exercises e
LEFT JOIN public.exercise_categories ec ON ec.exercise_id = e.exercise_id
LEFT JOIN public.categories c ON c.category_id = ec.category_id
WHERE e.user_id = '42e8955e-8895-4809-8aeb-a80014018bec'
GROUP BY e.name
ORDER BY e.name;

SELECT w.name AS workout_name, we.position, e.name AS exercise_name, we.superset_group_id
FROM public.workouts w
JOIN public.workout_exercises we ON we.workout_id = w.workout_id
JOIN public.exercises e ON e.exercise_id = we.exercise_id
WHERE w.user_id = '42e8955e-8895-4809-8aeb-a80014018bec'
ORDER BY w.created_at DESC, we.position;
