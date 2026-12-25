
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
BEGIN
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = v_user) THEN
    RAISE EXCEPTION 'User % not found in auth.users', v_user;
  END IF;

  DELETE FROM public.workout_exercises
  WHERE workout_id IN (
    SELECT id FROM public.workouts WHERE user_id = v_user
  );

  DELETE FROM public.workouts
  WHERE user_id = v_user;

  DELETE FROM public.exercises
  WHERE user_id = v_user;

  INSERT INTO public.exercises (user_id, name, category, notes)
  VALUES (v_user, 'Bench Press', 'chest', 'Flat barbell bench')
  RETURNING id INTO v_bench;

  INSERT INTO public.exercises (user_id, name, category, notes)
  VALUES (v_user, 'Barbell Row', 'back', 'Overhand grip')
  RETURNING id INTO v_row;

  INSERT INTO public.exercises (user_id, name, category, notes)
  VALUES (v_user, 'Shoulder Press', 'shoulders', 'Seated dumbbell press')
  RETURNING id INTO v_press;

  INSERT INTO public.exercises (user_id, name, category, notes)
  VALUES (v_user, 'Dumbbell Curl', 'bicep', 'Controlled tempo')
  RETURNING id INTO v_curl;

  INSERT INTO public.exercises (user_id, name, category, notes)
  VALUES (v_user, 'Tricep Pushdown', 'tricep', 'Rope attachment')
  RETURNING id INTO v_extension;

  INSERT INTO public.workouts (user_id, name, workout_date, notes)
  VALUES (v_user, 'Upper Body A', current_date, 'Seeded sample workout')
  RETURNING id INTO v_workout;

  v_superset := gen_random_uuid();

  INSERT INTO public.workout_exercises
    (workout_id, exercise_id, position, sets, reps, weight_lb, superset_group_id)
  VALUES
    (v_workout, v_bench, 0, '4', '8', '185', v_superset),
    (v_workout, v_row, 1, '4', '10', '155', v_superset),
    (v_workout, v_press, 2, '3', '10', '55', NULL),
    (v_workout, v_curl, 3, '3', '12', '30', NULL),
    (v_workout, v_extension, 4, '3', '12', '50', NULL);

END $$;

--Quick check queries after running:

SELECT id, name, category
FROM public.exercises
WHERE user_id = '42e8955e-8895-4809-8aeb-a80014018bec'
ORDER BY name;

SELECT w.name AS workout_name, we.position, e.name AS exercise_name, we.superset_group_id
FROM public.workouts w
JOIN public.workout_exercises we ON we.workout_id = w.id
JOIN public.exercises e ON e.id = we.exercise_id
WHERE w.user_id = '42e8955e-8895-4809-8aeb-a80014018bec'
ORDER BY w.created_at DESC, we.position;