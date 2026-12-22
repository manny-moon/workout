import { supabase } from '../lib/supabase';

function getMissingColumnFromErrorMessage(message) {
  if (!message) {
    return '';
  }

  const singleQuoteMatch = message.match(/Could not find the '([^']+)' column/i);
  if (singleQuoteMatch?.[1]) {
    return singleQuoteMatch[1];
  }

  const doubleQuoteMatch = message.match(/Could not find the "([^"]+)" column/i);
  if (doubleQuoteMatch?.[1]) {
    return doubleQuoteMatch[1];
  }

  return '';
}

function dropMissingColumn(payload, errorMessage) {
  const missingColumn = getMissingColumnFromErrorMessage(errorMessage);
  if (!missingColumn || !Object.prototype.hasOwnProperty.call(payload, missingColumn)) {
    return null;
  }

  const nextPayload = {
    ...payload,
  };

  delete nextPayload[missingColumn];
  return nextPayload;
}

function mapExerciseRow(row) {
  return {
    id: row.id,
    name: row.name ?? '',
    category: row.category ?? 'Uncategorized',
    notes: row.notes ?? '',
    sets: row.sets ?? '',
    reps: row.reps ?? '',
    weightLb: row.weight_lb ?? row.weightLb ?? '',
  };
}

function toExerciseRowPatch(updates) {
  const patch = {};

  if (Object.prototype.hasOwnProperty.call(updates, 'name')) {
    patch.name = updates.name;
  }
  if (Object.prototype.hasOwnProperty.call(updates, 'category')) {
    patch.category = updates.category;
  }
  if (Object.prototype.hasOwnProperty.call(updates, 'notes')) {
    patch.notes = updates.notes;
  }
  if (Object.prototype.hasOwnProperty.call(updates, 'sets')) {
    patch.sets = updates.sets;
  }
  if (Object.prototype.hasOwnProperty.call(updates, 'reps')) {
    patch.reps = updates.reps;
  }
  if (Object.prototype.hasOwnProperty.call(updates, 'weightLb')) {
    patch.weight_lb = updates.weightLb;
  }

  return patch;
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

  let insertPayload = {
    user_id: userId,
    name: trimmedName,
    category: 'Uncategorized',
    notes: '',
    sets: '',
    reps: '',
    weight_lb: '',
  };

  while (Object.keys(insertPayload).length > 0) {
    const { data, error } = await supabase
      .from('exercises')
      .insert(insertPayload)
      .select('*')
      .single();

    if (!error) {
      return mapExerciseRow(data);
    }

    const nextPayload = dropMissingColumn(insertPayload, error.message);
    if (!nextPayload) {
      throw new Error(`Could not add exercise: ${error.message}`);
    }

    insertPayload = nextPayload;
  }

  return null;
}

export async function deleteExerciseForCurrentUser(exerciseId) {
  const userId = await getCurrentUserId();

  const { error } = await supabase
    .from('exercises')
    .delete()
    .eq('id', exerciseId)
    .eq('user_id', userId);

  if (error) {
    throw new Error(`Could not delete exercise: ${error.message}`);
  }
}

export async function updateExerciseForCurrentUser(exerciseId, updates) {
  const userId = await getCurrentUserId();
  let patch = toExerciseRowPatch(updates);

  if (Object.keys(patch).length === 0) {
    return null;
  }

  while (Object.keys(patch).length > 0) {
    const { data, error } = await supabase
      .from('exercises')
      .update(patch)
      .eq('id', exerciseId)
      .eq('user_id', userId)
      .select('*')
      .single();

    if (!error) {
      return mapExerciseRow(data);
    }

    const nextPatch = dropMissingColumn(patch, error.message);
    if (!nextPatch) {
      throw new Error(`Could not update exercise: ${error.message}`);
    }

    patch = nextPatch;
  }

  const { data, error } = await supabase
    .from('exercises')
    .select('*')
    .eq('id', exerciseId)
    .eq('user_id', userId)
    .single();

  if (error) {
    throw new Error(`Could not load exercise after update fallback: ${error.message}`);
  }

  return mapExerciseRow(data);
}
