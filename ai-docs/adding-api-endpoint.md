# Adding a New API Endpoint (Backend)

End-to-end checklist for adding a new resource/endpoint to `prep-boost-api`.

## Files to touch (in order)

1. **Migration** — `migrations/NNNNNN_<name>.up.sql` + `.down.sql`
2. **Model** — `internal/model/<name>.go`
3. **Repository** — `internal/repository/<name>_repository.go`
4. **Service errors** — `internal/service/errors.go` (add sentinel errors)
5. **Service** — `internal/service/<name>_service.go`
6. **Handler** — `internal/handler/<name>_handler.go`
7. **Router** — `internal/router/router.go` (add routes)
8. **Main** — `main.go` (wire repo → service → handler → router)

## Step-by-step

### 1. Migration

```
migrations/000006_create_things_table.up.sql
migrations/000006_create_things_table.down.sql
```

Naming: `NNNNNN_<description>.up.sql` / `.down.sql`. Check existing migrations for the next number.

```sql
-- up.sql
CREATE TABLE IF NOT EXISTS things (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name       VARCHAR(255) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_things_name ON things (name);

-- down.sql
DROP TABLE IF EXISTS things;
```

### 2. Model (`internal/model/thing.go`)

```go
package model

import "time"

type Thing struct {
    ID        string    `json:"id"`
    Name      string    `json:"name"`
    CreatedAt time.Time `json:"created_at"`
    UpdatedAt time.Time `json:"updated_at"`
}
```

- Use `*string` with `json:"field,omitempty"` for nullable fields
- Embed child slices for nested responses (e.g. `Options []Option`)

### 3. Repository (`internal/repository/thing_repository.go`)

```go
package repository

import (
    "context"
    "errors"
    "fmt"
    "github.com/jackc/pgx/v5"
    "github.com/jackc/pgx/v5/pgxpool"
    "github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/model"
)

var ErrThingNotFound = errors.New("thing not found")

type ThingRepository interface {
    Create(ctx context.Context, name string) (model.Thing, error)
    GetByID(ctx context.Context, id string) (model.Thing, error)
}

type PostgresThingRepository struct {
    pool *pgxpool.Pool
}

func NewPostgresThingRepository(pool *pgxpool.Pool) *PostgresThingRepository {
    return &PostgresThingRepository{pool: pool}
}

func (r *PostgresThingRepository) Create(ctx context.Context, name string) (model.Thing, error) {
    var t model.Thing
    err := r.pool.QueryRow(ctx,
        `INSERT INTO things (name) VALUES ($1)
         RETURNING id, name, created_at, updated_at`,
        name,
    ).Scan(&t.ID, &t.Name, &t.CreatedAt, &t.UpdatedAt)
    if err != nil {
        return model.Thing{}, fmt.Errorf("creating thing: %w", err)
    }
    return t, nil
}

func (r *PostgresThingRepository) GetByID(ctx context.Context, id string) (model.Thing, error) {
    var t model.Thing
    err := r.pool.QueryRow(ctx,
        `SELECT id, name, created_at, updated_at FROM things WHERE id = $1`, id,
    ).Scan(&t.ID, &t.Name, &t.CreatedAt, &t.UpdatedAt)
    if err != nil {
        if errors.Is(err, pgx.ErrNoRows) {
            return model.Thing{}, ErrThingNotFound
        }
        return model.Thing{}, fmt.Errorf("getting thing: %w", err)
    }
    return t, nil
}
```

Key patterns:
- Interface + `Postgres*` concrete struct
- Constructor takes `*pgxpool.Pool`
- `ErrNoRows` → domain sentinel error
- Wrap other errors with `fmt.Errorf("context: %w", err)`
- For multi-insert, use `pool.Begin(ctx)` → `tx.QueryRow` → `tx.Commit(ctx)` with `defer tx.Rollback(ctx)`

### 4. Service errors (`internal/service/errors.go`)

Add new sentinel errors:

```go
var (
    // ... existing ...
    ErrThingNotFound    = errors.New("thing not found")
    ErrThingNameRequired = errors.New("thing name is required")
)
```

### 5. Service (`internal/service/thing_service.go`)

```go
package service

import (
    "context"
    "errors"
    "fmt"
    "strings"
    "github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/model"
    "github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/repository"
)

type ThingService struct {
    repo repository.ThingRepository
}

func NewThingService(repo repository.ThingRepository) *ThingService {
    return &ThingService{repo: repo}
}

func (s *ThingService) Create(ctx context.Context, name string) (model.Thing, error) {
    name = strings.TrimSpace(name)
    if name == "" {
        return model.Thing{}, ErrThingNameRequired
    }
    t, err := s.repo.Create(ctx, name)
    if err != nil {
        return model.Thing{}, fmt.Errorf("creating thing: %w", err)
    }
    return t, nil
}
```

Key patterns:
- Validate inputs, return service-level sentinel errors
- Map `repository.Err*` → `service.Err*` where needed
- Wrap unexpected errors with `fmt.Errorf`

### 6. Handler (`internal/handler/thing_handler.go`)

```go
package handler

import (
    "encoding/json"
    "errors"
    "net/http"
    "github.com/go-chi/chi/v5"
    "github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/service"
)

type ThingHandler struct {
    thingService *service.ThingService
}

func NewThingHandler(thingService *service.ThingService) *ThingHandler {
    return &ThingHandler{thingService: thingService}
}

type createThingRequest struct {
    Name string `json:"name"`
}

func (h *ThingHandler) Create(w http.ResponseWriter, r *http.Request) {
    var req createThingRequest
    if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
        writeError(w, http.StatusBadRequest, "invalid request body")
        return
    }
    t, err := h.thingService.Create(r.Context(), req.Name)
    if err != nil {
        switch {
        case errors.Is(err, service.ErrThingNameRequired):
            writeError(w, http.StatusBadRequest, err.Error())
        default:
            writeError(w, http.StatusInternalServerError, "internal server error")
        }
        return
    }
    writeJSON(w, http.StatusCreated, t)
}

func (h *ThingHandler) GetByID(w http.ResponseWriter, r *http.Request) {
    id := chi.URLParam(r, "id")
    // ... fetch and return
}
```

Key patterns:
- Private request structs per endpoint
- Use shared `writeJSON()` / `writeError()` from `response.go`
- Map service errors → HTTP codes: validation → 400, not found → 404, else → 500
- Use `chi.URLParam(r, "param")` for path params
- Use `middleware.UserIDFromContext(r.Context())` when you need the authed user

### 7. Router (`internal/router/router.go`)

Add params to `New()` and register routes:

```go
// Public (no auth)
r.Get("/health", healthHandler.Health)

// Auth-only (any logged-in user)
r.Route("/api/v1", func(r chi.Router) {
    r.Use(middleware.Auth(jwtSecret))
    r.Get("/things", thingHandler.List)
    r.Get("/things/{id}", thingHandler.GetByID)

    // Admin-only subset
    r.Group(func(r chi.Router) {
        r.Use(middleware.RequireAdmin)
        r.Post("/things", thingHandler.Create)
    })
})
```

### 8. Main (`main.go`)

```go
thingRepo := repository.NewPostgresThingRepository(pool)
thingService := service.NewThingService(thingRepo)
thingHandler := handler.NewThingHandler(thingService)
// pass to router.New(...)
```

## Verification

```bash
cd prep-boost-api && go vet ./...
```
