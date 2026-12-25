import { supabase } from '../lib/supabase';
// supabase knows the user it's coming from because
// each request sends the session token, 
// and the RLS policies only allow rows where user_id = auth.uid()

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

export async function loadExercisesForCurrentUser() {
  const { data, error } = await supabase
    .from('exercises')
    .select('*')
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

  const { data, error } = await supabase
    .from('exercises')
    .insert({ name: trimmedName, category: 'Uncategorized' })
    .select('*')
    .single();

  if (error) {
    throw new Error(`Could not add exercise: ${error.message}`);
  }

  return mapExerciseRow(data);
}

export async function deleteExerciseForCurrentUser(exerciseId) {
  const { error } = await supabase
    .from('exercises')
    .delete()
    .eq('exercise_id', exerciseId);

  if (error) {
    throw new Error(`Could not delete exercise: ${error.message}`);
  }
}

export async function updateExerciseForCurrentUser(exerciseId, updates) {
  // updates uses db column names, e.g. { name: 'Incline Bench', weight_lb: '135' }

  const { data, error } = await supabase
    .from('exercises')
    .update(updates)
    .eq('exercise_id', exerciseId)
    .select('*')
    .single();

  if (error) {
    throw new Error(`Could not update exercise: ${error.message}`);
  }

  return mapExerciseRow(data);
}
