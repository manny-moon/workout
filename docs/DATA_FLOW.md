# Data Flow

Every action follows the same path:

```mermaid
sequenceDiagram
    participant S as Screen
    participant A as App.js
    participant D as src/data
    participant DB as Supabase
    S->>A: onXxx(...)
    A->>D: call
    D->>DB: query
    DB-->>A: result
    A->>A: setState, re-render
```

- **On start:** sign in → load exercises + workouts together → store in `App.js`.
- **Errors:** shown in the banner at the top; not thrown.
- **Optimistic (UI updates first):** reorder, edit exercise. Not rolled back if the save fails.
- **Everything else** waits for Supabase, then updates state.

## Exercise positions in a workout

- `position` only sets the order; gaps are fine (the list is sorted by it).
- **Add:** the app sends highest position + 1, so the add is one request.
- **Delete:** removes one row and leaves a gap (0, 1, 2 → 0, 2). Gaps stay after a refresh.
- **Reorder:** the screen moves first, then one upsert saves every exercise as `position = index` (0, 1, 2…), which clears gaps. The unique `(workout_id, position)` rule is deferred, so it's only checked after all rows are saved.

| Action | Handler (`App.js`) | API file |
| --- | --- | --- |
| Add / delete workout | `handleAddWorkout`, `handleDeleteWorkout` | `workoutsApi.js` |
| Add / remove exercise in workout | `handleAddExerciseToWorkout`, `handleDeleteExercise` | `workoutsApi.js` |
| Reorder | `handleReorderWorkoutExercises` | `workoutsApi.js` |
| Supersets | `handleCreateExerciseSuperset`, `handleSetExerciseSuperset` | `workoutsApi.js` |
| Add / edit / delete exercise | `handle*WeightExercise` | `exercisesApi.js` |
