# Database Schema

## Tables

### users
```sql
id         UUID PK DEFAULT gen_random_uuid()
email      VARCHAR(255) NOT NULL UNIQUE
password   VARCHAR(255) NOT NULL
role       user_role NOT NULL DEFAULT 'user'   -- ENUM: 'user', 'admin'
created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

### categories
```sql
id         UUID PK DEFAULT gen_random_uuid()
name       VARCHAR(255) NOT NULL
parent_id  UUID FK → categories(id)            -- nullable, self-referential
created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

### questions
```sql
id            UUID PK DEFAULT gen_random_uuid()
category_id   UUID NOT NULL FK → categories(id)
text          TEXT NOT NULL
image_url     TEXT                              -- nullable
timer_seconds INT NOT NULL
created_by    UUID NOT NULL FK → users(id)
created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

### options
```sql
id          UUID PK DEFAULT gen_random_uuid()
question_id UUID NOT NULL FK → questions(id) ON DELETE CASCADE
text        TEXT NOT NULL
is_correct  BOOLEAN NOT NULL DEFAULT FALSE
explanation TEXT                                -- nullable
sort_order  INT NOT NULL DEFAULT 0
created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
```

## Indexes

- `idx_users_email` on users(email)
- `idx_categories_parent_id` on categories(parent_id)
- `idx_questions_category_id` on questions(category_id)
- `idx_questions_created_by` on questions(created_by)
- `idx_options_question_id` on options(question_id)

## Migrations

| # | File | Description |
|---|------|-------------|
| 1 | `000001_create_users_table` | users table + email index |
| 2 | `000002_add_role_to_users` | user_role enum + role column |
| 3 | `000003_create_categories_table` | categories table + parent_id index |
| 4 | `000004_create_questions_table` | questions table + indexes |
| 5 | `000005_create_options_table` | options table + question_id index |

Next migration number: **000006**
