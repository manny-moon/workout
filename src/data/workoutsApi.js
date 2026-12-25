import { supabase } from '../lib/supabase';
// supabase knows the user it's coming from because
// each request sends the session token, 
// and the RLS policies only allow rows where user_id = auth.uid()

function mapWorkoutExerciseRow(row) {
  return {
    // keeps DB column names; only flattens the joined exercise name/category
    workout_exercise_id: row.workout_exercise_id,
    exercise_id: row.exercise_id,
    name: row.exercises?.name ?? 'Unknown exercise',
    category: row.exercises?.category ?? '',
    position: row.position,
    superset_group_id: row.superset_group_id ?? null,
  };
}

function mapWorkoutRow(row) {
  
  const workoutExercises = (row.workout_exercises ?? [])
    .slice()
    .sort((a, b) => (a.position ?? 0) - (b.position ?? 0))
    .map(mapWorkoutExerciseRow);

  return {
    workout_id: row.workout_id,
    name: row.name ?? '',
    exercises: workoutExercises,
  };
}

export async function loadWorkouts() {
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
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Could not load workouts: ${error.message}`);
  }

  return data.map(mapWorkoutRow);
}

export async function addWorkout(name) {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return null;
  }

  const { data, error } = await supabase
    .from('workouts')
    .insert({
      name: trimmedName,
    })
    .select('workout_id, name')
    .single();

  if (error) {
    throw new Error(`Could not add workout: ${error.message}`);
  }

  return {
    workout_id: data.workout_id,
    name: data.name ?? trimmedName,
    exercises: [],
  };
}

export async function deleteWorkout(workoutId) {
  const { error } = await supabase
    .from('workouts')
    .delete()
    .eq('workout_id', workoutId);

  if (error) {
    throw new Error(`Could not delete workout: ${error.message}`);
  }
}

// position comes from the app (highest position + 1), so this is one request
export async function addExerciseToWorkout(workoutId, exerciseId, position) {
  const { data, error } = await supabase
    .from('workout_exercises')
    .insert({
      workout_id: workoutId,
      exercise_id: exerciseId,
      position,
    })
    .select('workout_exercise_id, exercise_id, position, superset_group_id, exercises(name, category)')
    .single();

  if (error) {
    throw new Error(`Could not add exercise to workout: ${error.message}`);
  }

  return mapWorkoutExerciseRow(data);
}

export async function deleteWorkoutExercise(workoutId, workoutExerciseId) {
  const { error } = await supabase
    .from('workout_exercises')
    .delete()
    .eq('workout_exercise_id', workoutExerciseId)
    .eq('workout_id', workoutId);

  if (error) {
    throw new Error(`Could not delete workout exercise: ${error.message}`);
  }
}

export async function setSuperset(workoutExerciseIds, supersetId) {
  //puts supersetId on workout exercise
  //removing from a superset just passes null in as the supersetId
  const { error } = await supabase
    .from('workout_exercises')
    .update({ superset_group_id: supersetId })
    .in('workout_exercise_id', workoutExerciseIds); //in matches multiple rows with a list of ids, avoids me having to loop

  if (error) {
    throw new Error(`Could not update superset: ${error.message}`);
  }
}


export async function reorderWorkoutExercises(workoutId, reorderedExercises) {
  const rows = reorderedExercises.map((exercise, index) => ({
    workout_exercise_id: exercise.workout_exercise_id,
    workout_id: workoutId,
    exercise_id: exercise.exercise_id,
    position: index,
  }));

  // one request; the deferrable unique constraint is checked at the end
  const { error } = await supabase
    .from('workout_exercises')
    .upsert(rows, { onConflict: 'workout_exercise_id' });

  if (error) {
    throw new Error(`Could not reorder workout exercises: ${error.message}`);
  }
}
