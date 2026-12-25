# Architecture

```mermaid
flowchart LR
    S["Screens<br/>src/screens"] -- "onXxx()" --> A["App.js<br/>state + handlers"]
    A -- props --> S
    A --> D["src/data<br/>*Api.js"] --> C["src/lib/supabase.js"] --> DB[(Supabase)]
```

- `App.js` holds all shared state (`session`, `workouts`, `weightExercises`) and every handler.
- Screens only render props and call callbacks.
- Screens use `src/components/AnimatedPressable.js` (aliased as `Pressable`): a React Native `Pressable` that shrinks to 96% while pressed.

## Navigation

```mermaid
flowchart TD
    App{"App.js<br/>signed in?"} -- no --> SI[SignIn.js]
    App -- yes --> Tabs
    Tabs --> WL[Workouts.js] --> WD[WorkoutDetails.js] --> ED[ExerciseDetails.js]
    Tabs --> EX[Exercises.js] --> ED
    Tabs --> HI["History.js (placeholder)"]
    Tabs --> AC[Account.js]
```

All navigators are defined in `App.js`. Screens live in `src/screens/`.

Every tab is wrapped in its own stack navigator inside a Tab.Screen component navigator,
-  the tab navigator's own header is turned off (`headerShown: false`). 
- Workouts and Exercises need the stack to push detail screens with a back button. 
- History and Account only have one screen each but still get a stack, so every header is the same native header instead of a mix of native and tab headers.
