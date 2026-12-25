import { supabase } from '../lib/supabase';
// supabase knows the user it's coming from because
// each request sends the session token,
// and the RLS policies only allow rows where user_id = auth.uid()

// fills empty fields with defaults
// user id omitted obviously
function mapCategoryRow(row){
    return {
        category_id: row.category_id,
        name: row.name ?? '',
        color: row.color ?? '#6b7280',
    };
}
export async function loadCategoriesForCurrentUser() { 
    const {data, error } = await supabase
        .from('categories')
        .select('*')
        .order('name', { ascending: true }); //alphebetical A-z
    
    if (error) {
        throw new Error(`Could not load user categories: ${error.message}`);
    }

    //data is an array of row objects, map runs this function on each array
    return data.map(mapCategoryRow);
}
export async function addCategoryForCurrentUser(name, color) { } // insert { name, color }; .select().single()
export async function updateCategoryForCurrentUser(categoryId, updates) { } // update; eq category_id
export async function deleteCategoryForCurrentUser(categoryId) { }  // delete; eq category_id