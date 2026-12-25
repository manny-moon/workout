import { supabase } from '../lib/supabase';

function normalizeSupersets(exercises) {
  const countsBySupersetId = exercises.reduce((counts, exercise) => {
    if (!exercise.supersetId) {
      return counts;
    }

    return {
      ...counts,
      [exercise.supersetId]: (counts[exercise.supersetId] ?? 0) + 1,
    };
  }, {});

  return exercises.map((exercise) => {
    if (!exercise.supersetId) {
      return exercise;
    }

    if ((countsBySupersetId[exercise.supersetId] ?? 0) >= 2) {
      return exercise;
    }

    return {
      ...exercise,
      supersetId: null,
    };
  });
}

function mapWorkoutExerciseRow(row) {
  return {
    id: row.workout_exercise_id,
    exerciseId: row.exercise_id,
    name: row.exercises?.name ?? 'Unknown exercise',
    category: row.exercises?.category ?? '',
    supersetId: row.superset_group_id ?? null,
  };
}

function mapWorkoutRow(row) {
  const workoutExercises = (row.workout_exercises ?? [])
    .slice()
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map(mapWorkoutExerciseRow);

  return {
    id: row.workout_id,
    name: row.name ?? '',
    exercises: normalizeSupersets(workoutExercises),
  };
}

async function getCurrentUserId() {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw new Error(`Could not read auth user: ${authError.message}`);
  }

  if (!user) {
    throw new Error('No authenticated user. Sign in first.');
  }

  return user.id;
}

async function ensureWorkoutOwnedByCurrentUser(workoutId) {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('workouts')
    .select('workout_id')
    .eq('workout_id', workoutId)
    .eq('user_id', userId)
    .single();

  if (error || !data) {
    throw new Error('Workout not found or not owned by current user.');
  }
}

export async function loadWorkoutsForCurrentUser() {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('workouts')
    .select(
      `
      workout_id,
      name,
      workout_exercises (
        workout_exercise_id,
        exercise_id,
        position,
        superset_group_id,
        exercises (
          name,
          category
        )
      )
    `
    )
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Could not load workouts: ${error.message}`);
  }

  return data.map(mapWorkoutRow);
}

export async function addWorkoutForCurrentUser(name) {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return null;
  }

  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('workouts')
    .insert({
      user_id: userId,
      name: trimmedName,
    })
    .select('workout_id, name')
    .single();

  if (error) {
    throw new Error(`Could not add workout: ${error.message}`);
  }

  return {
    id: data.workout_id,
    name: data.name ?? trimmedName,
    exercises: [],
  };
}

export async function deleteWorkoutForCurrentUser(workoutId) {
  const userId = await getCurrentUserId();

  const { error } = await supabase
    .from('workouts')
    .delete()
    .eq('workout_id', workoutId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Could not delete workout: ${error.message}`);
  }
}

export async function addExerciseToWorkoutForCurrentUser(workoutId, exerciseId) {
  await ensureWorkoutOwnedByCurrentUser(workoutId);

  const { data: selectedExercise, error: exerciseError } = await supabase
    .from('exercises')
    .select('exercise_id, name, category')
    .eq('exercise_id', exerciseId)
    .single();

  if (exerciseError || !selectedExercise) {
    throw new Error('Exercise not found.');
  }

  const { data: maxPositionRow, error: positionError } = await supabase
    .from('workout_exercises')
    .select('position')
    .eq('workout_id', workoutId)
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (positionError) {
    throw new Error(`Could not compute workout position: ${positionError.message}`);
  }

  const nextPosition = (maxPositionRow?.position ?? -1) + 1;

  const { data, error } = await supabase
    .from('workout_exercises')
    .insert({
      workout_id: workoutId,
      exercise_id: selectedExercise.exercise_id,
      position: nextPosition,
      superset_group_id: null,
    })
    .select('workout_exercise_id, exercise_id, superset_group_id')
    .single();

  if (error) {
    throw new Error(`Could not add exercise to workout: ${error.message}`);
  }

  return {
    id: data.workout_exercise_id,
    exerciseId: data.exercise_id,
    name: selectedExercise.name ?? 'Unknown exercise',
    category: selectedExercise.category ?? '',
    supersetId: data.superset_group_id ?? null,
  };
}

export async function deleteWorkoutExerciseForCurrentUser(workoutId, workoutExerciseId) {
  await ensureWorkoutOwnedByCurrentUser(workoutId);

  const { error } = await supabase
    .from('workout_exercises')
    .delete()
    .eq('workout_exercise_id', workoutExerciseId)
    .eq('workout_id', workoutId);

  if (error) {
    throw new Error(`Could not delete workout exercise: ${error.message}`);
  }
}

export async function setWorkoutExerciseSupersetForCurrentUser(
  workoutId,
  workoutExerciseId,
  supersetId
) {
  await ensureWorkoutOwnedByCurrentUser(workoutId);

  const { error } = await supabase
    .from('workout_exercises')
    .update({ superset_group_id: supersetId })
    .eq('workout_exercise_id', workoutExerciseId)
    .eq('workout_id', workoutId);

  if (error) {
    throw new Error(`Could not set superset group: ${error.message}`);
  }
}

export async function createWorkoutExerciseSupersetForCurrentUser(
  workoutId,
  firstWorkoutExerciseId,
  secondWorkoutExerciseId,
  supersetId
) {
  await ensureWorkoutOwnedByCurrentUser(workoutId);

  const { error } = await supabase
    .from('workout_exercises')
    .update({ superset_group_id: supersetId })
    .eq('workout_id', workoutId)
    .in('workout_exercise_id', [firstWorkoutExerciseId, secondWorkoutExerciseId]);

  if (error) {
    throw new Error(`Could not create superset: ${error.message}`);
  }
}

export async function reorderWorkoutExercisesForCurrentUser(
  workoutId,
  reorderedExercises
) {
  await ensureWorkoutOwnedByCurrentUser(workoutId);

  const { data: maxPositionRow, error: maxPositionError } = await supabase
    .from('workout_exercises')
    .select('position')
    .eq('workout_id', workoutId)
    .order('position', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (maxPositionError) {
    throw new Error(
      `Could not prepare workout reorder positions: ${maxPositionError.message}`
    );
  }

  const baseTempPosition = (maxPositionRow?.position ?? -1) + reorderedExercises.length + 1;

  const tempUpdates = reorderedExercises.map((exercise, index) =>
    supabase
      .from('workout_exercises')
      .update({ position: baseTempPosition + index })
      .eq('workout_exercise_id', exercise.id)
      .eq('workout_id', workoutId)
  );

  const tempResults = await Promise.all(tempUpdates);
  const tempError = tempResults.find((result) => result.error)?.error;

  if (tempError) {
    throw new Error(
      `Could not reorder workout exercises (phase 1): ${tempError.message}`
    );
  }

  const finalUpdates = reorderedExercises.map((exercise, index) =>
    supabase
      .from('workout_exercises')
      .update({ position: index })
      .eq('workout_exercise_id', exercise.id)
      .eq('workout_id', workoutId)
  );

  const finalResults = await Promise.all(finalUpdates);
  const finalError = finalResults.find((result) => result.error)?.error;

  if (finalError) {
    throw new Error(
      `Could not reorder workout exercises (phase 2): ${finalError.message}`
    );
  }
}
