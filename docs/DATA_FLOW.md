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

| Action | Handler (`App.js`) | API file |
| --- | --- | --- |
| Add / delete workout | `handleAddWorkout`, `handleDeleteWorkout` | `workoutsApi.js` |
| Add / remove exercise in workout | `handleAddExerciseToWorkout`, `handleDeleteExercise` | `workoutsApi.js` |
| Reorder | `handleReorderWorkoutExercises` | `workoutsApi.js` |
| Supersets | `handleCreateExerciseSuperset`, `handleSetExerciseSuperset` | `workoutsApi.js` |
| Add / edit / delete exercise | `handle*WeightExercise` | `exercisesApi.js` |
