import { supabase } from '../lib/supabase';

// cleans data, renames to id for simplicity
function mapExerciseRow(row) {
  return {
    id: row.exercise_id,
    name: row.name ?? '',
    category: row.category ?? 'Uncategorized',
    notes: row.notes ?? '',
    sets: row.sets ?? '',
    reps: row.reps ?? '',
    weight_lb: row.weight_lb ?? '',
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

export async function loadExercisesForCurrentUser() {
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('exercises')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Could not load exercises: ${error.message}`);
  }

  return data.map(mapExerciseRow);
}

export async function addExerciseForCurrentUser(name) {
  const trimmedName = name.trim();
  if (!trimmedName) {
    return null;
  }

  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('exercises')
    .insert({ user_id: userId, name: trimmedName, category: 'Uncategorized' })
    .select('*')
    .single();

  if (error) {
    throw new Error(`Could not add exercise: ${error.message}`);
  }

  return mapExerciseRow(data);
}

export async function deleteExerciseForCurrentUser(exerciseId) {
  const userId = await getCurrentUserId();

  const { error } = await supabase
    .from('exercises')
    .delete()
    .eq('exercise_id', exerciseId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Could not delete exercise: ${error.message}`);
  }
}

export async function updateExerciseForCurrentUser(exerciseId, updates) {
  // updates uses db column names, e.g. { name: 'Incline Bench', weight_lb: '135' }
  const userId = await getCurrentUserId();

  const { data, error } = await supabase
    .from('exercises')
    .update(updates)
    .eq('exercise_id', exerciseId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) {
    throw new Error(`Could not update exercise: ${error.message}`);
  }

  return mapExerciseRow(data);
}
