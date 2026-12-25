# Backlog

## My ideas

- Workouts

- user registrations page

- allow users to create their own categories, in the categories table
    1. Setup api
    2. load categoresi into Account.js
    3. CRUD stuff there

    - trigger to insert the default categories into the users on creation
    - Set up in db already
    - add a unique rule on colors and index for categories

- clean up AI slop from API js files
    - [x] SQL: `user_id default auth.uid()`
    - [x] SQL: `unique (workout_id, position) deferrable initially deferred`
    - [x] Remove `getCurrentUserId` / `ensureWorkoutOwnedByCurrentUser` + `.eq('user_id')` (RLS covers it)
    - [x] Reorder with one `.upsert(rows, { onConflict: 'workout_exercise_id' })`, drop temp-position pass (workoutsApi.js `reorderWorkoutExercisesForCurrentUser`)
    - [x] Add exercise in one request: pass `position` from App.js (`exercises.length`), insert with `.select('..., exercises(name, category)')`, reuse `mapWorkoutExerciseRow`
    - [x] Merge the two superset functions into `setSuperset(ids[], supersetId)` using `.in(...)`
    - [x] On delete, clear partner's `superset_group_id`; then delete `normalizeSupersets` (workoutsApi.js) and `normalizeWorkoutSupersets` (App.js)
    
- Add a multiselect categories for a workout as well as an exercise
    - Workout muscle groups.
    1. Created automaticlaly from the exercises in the workout. May lead to so many categories use doesnt care about if a workout has the ab caregory now the workout is abs
    2. Picked by user

- Add a search to the top of Workouts, not the workout add name




- Click add button -> create/edit workout screen
- Click workout name -> begin a workout


- haptics feedback (LRM native IOS API or generic one)
- Begin workout, with teambuilder like format and comlpete exercises one by one
    - save those to history



## Claude's ideas

- Move Supabase data out of `App.js` state into TanStack Query (React Query): caching, loading states, optimistic updates with rollback; screens use queries/mutations directly instead of props passed down from `App.js`

- Workout history (History tab is a placeholder)
- Save "completed" ticks
- Sets/reps/weight per workout, not shared per exercise
- Progress charts
- Rest timer
- Clear error when deleting an exercise used in a workout
- Undo optimistic updates if the save fails