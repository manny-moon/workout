# ERD

```mermaid
erDiagram
    AUTH_USERS ||--o| PROFILES : has
    AUTH_USERS ||--o{ EXERCISES : owns
    AUTH_USERS ||--o{ WORKOUTS : owns
    WORKOUTS ||--o{ WORKOUT_EXERCISES : contains
    EXERCISES ||--o{ WORKOUT_EXERCISES : "used in"

    PROFILES {
        uuid id PK
        text display_name
    }
    EXERCISES {
        uuid id PK
        uuid user_id FK
        text name
        text category
        text notes
        text sets
        text reps
        text weight_lb
    }
    WORKOUTS {
        uuid id PK
        uuid user_id FK
        text name
        date workout_date
    }
    WORKOUT_EXERCISES {
        uuid id PK
        uuid workout_id FK
        uuid exercise_id FK
        int position
        uuid superset_group_id
    }
```

- Rows sharing a `superset_group_id` form a superset.
- You can't delete an exercise while a workout uses it.
- RLS: users only see their own rows.
