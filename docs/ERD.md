# ERD

```mermaid
erDiagram
    AUTH_USERS ||--o{ EXERCISES : owns
    AUTH_USERS ||--o{ WORKOUTS : owns
    AUTH_USERS ||--o{ CATEGORIES : owns
    WORKOUTS ||--o{ WORKOUT_EXERCISES : contains
    EXERCISES ||--o{ WORKOUT_EXERCISES : "used in"
    EXERCISES ||--o{ EXERCISE_CATEGORIES : "tagged with"
    CATEGORIES ||--o{ EXERCISE_CATEGORIES : tags
    WORKOUTS ||--o{ WORKOUT_CATEGORIES : "tagged with"
    CATEGORIES ||--o{ WORKOUT_CATEGORIES : tags

    CATEGORIES {
        uuid category_id PK
        uuid user_id FK
        text name
        text color
    }
    EXERCISE_CATEGORIES {
        uuid exercise_id PK, FK
        uuid category_id PK, FK
    }
    WORKOUT_CATEGORIES {
        uuid workout_id PK, FK
        uuid category_id PK, FK
    }
    EXERCISES {
        uuid exercise_id PK
        uuid user_id FK
        text name
        text category "legacy, replaced by EXERCISE_CATEGORIES"
        text notes
        text sets
        text reps
        text weight_lb
    }
    WORKOUTS {
        uuid workout_id PK
        uuid user_id FK
        text name
        date workout_date
        text notes
    }
    WORKOUT_EXERCISES {
        uuid workout_exercise_id PK
        uuid workout_id FK
        uuid exercise_id FK
        int position
        uuid superset_group_id
    }
```

- Rows sharing a `superset_group_id` form a superset.
- Exercises and workouts can each have many categories, chosen by the user, via `EXERCISE_CATEGORIES` / `WORKOUT_CATEGORIES` (composite PK stops duplicate tags).
- `CATEGORIES` are per user (`name` unique per `user_id`), so users can add their own and pick a colour.
- You can't delete an exercise while a workout uses it.
- **RLS (row-level security):** Postgres policies that decide which rows a request can read or write. Every Supabase request carries the user's session token, and `auth.uid()` reads the user from it, so each user only sees and changes their own rows. The app doesn't need its own user checks or `.eq('user_id', ...)` filters, and `user_id` defaults to `auth.uid()` on insert.
