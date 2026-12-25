import { supabase } from '../lib/supabase';

//doesnt rely on session for grabbing data (security risk)
//re-asks supabase before fetching data what a users id is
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

// cleans data, renames to id for simplicity
// user id omitted obviously
function mapCategoryRow(row){
    return {
        id: row.category_id,
        name: row.name ?? '',
        color: row.color ?? '#6b7280',
    };
}
export async function loadCategoriesForCurrentUser() { 
    const userId = await getCurrentUserId();

    const {data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('user_id', userId)
        .order('name', { ascending: true }); //alphebetical A-z
    
    if (error) {
        throw new Error(`Could not load user categories: ${error.message}`);
    }

    //data is an array of row objects, map runs this function on each array
    return data.map(mapCategoryRow);
}
export async function addCategoryForCurrentUser(name, color) { } // insert { user_id, name, color }; .select().single()
export async function updateCategoryForCurrentUser(categoryId, updates) { } // update; eq category_id + user_id
export async function deleteCategoryForCurrentUser(categoryId) { }  // delete; eq category_id + user_id