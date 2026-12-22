# Architecture

```mermaid
flowchart LR
    S["Screens<br/>src/screens"] -- "onXxx()" --> A["App.js<br/>state + handlers"]
    A -- props --> S
    A --> D["src/data<br/>*Api.js"] --> C["src/lib/supabase.js"] --> DB[(Supabase)]
```

- `App.js` holds all shared state (`session`, `workouts`, `weightExercises`) and every handler.
- Screens only render props and call callbacks. Exception: `Account.js` queries `profiles` directly.

## Navigation

```mermaid
flowchart TD
    App{"App.js<br/>signed in?"} -- no --> SI[SignIn.js]
    App -- yes --> Tabs
    Tabs --> WL[WorkoutList.js] --> WD[WorkoutDetails.js] --> ED[ExerciseDetails.js]
    Tabs --> EX[Exercises.js] --> ED
    Tabs --> HI["History.js (placeholder)"]
    Tabs --> AC[Account.js]
```

All navigators are defined in `App.js`. Screens live in `src/screens/`.
