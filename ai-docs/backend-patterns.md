# Backend Code Patterns

Quick reference for conventions used across `prep-boost-api`.

## Project layout

```
internal/
├── config/       # Config struct, env parsing (caarlos0/env/v11)
├── database/     # postgres.go — NewPool(ctx, url) *pgxpool.Pool
├── model/        # Pure structs, no logic. One file per domain (user.go, question.go)
├── repository/   # Interface + PostgresXxxRepository per domain
├── service/      # Business logic, validation. errors.go for all sentinel errors
├── handler/      # HTTP handlers + response.go helpers
├── middleware/    # auth.go, cors.go, logging.go, recovery.go
└── router/       # router.go — single New() func wiring everything
```

## Naming conventions

| Layer | File | Type | Constructor |
|-------|------|------|-------------|
| Model | `thing.go` | `Thing` struct | — |
| Repository | `thing_repository.go` | `ThingRepository` interface + `PostgresThingRepository` | `NewPostgresThingRepository(pool)` |
| Service | `thing_service.go` | `ThingService` | `NewThingService(repo)` |
| Handler | `thing_handler.go` | `ThingHandler` | `NewThingHandler(service)` |
| Errors | `errors.go` (single file) | `var ErrXxx = errors.New(...)` | — |

## Error handling flow

```
Repository: returns domain sentinel (ErrThingNotFound) or wrapped error
     ↓
Service:    maps repo errors → service errors, validates, wraps unexpected
     ↓
Handler:    maps service errors → HTTP status codes
```

- Repo: `pgx.ErrNoRows` → `ErrThingNotFound`
- Service: `repository.ErrThingNotFound` → `service.ErrThingNotFound`
- Handler: `service.ErrThingNotFound` → 404, `service.ErrValidation*` → 400, else → 500

## JSON response helpers (`handler/response.go`)

```go
writeJSON(w, http.StatusOK, data)       // any struct → JSON
writeError(w, http.StatusBad, "msg")    // {"error": "msg"}
```

## Auth middleware (`middleware/auth.go`)

```go
middleware.Auth(jwtSecret)                    // chi middleware — validates Bearer JWT
middleware.RequireAdmin                       // chi middleware — checks role == "admin"
middleware.UserIDFromContext(r.Context())      // returns user ID string
middleware.RoleFromContext(r.Context())        // returns role string
```

JWT claims used: `sub` (user ID), `role`, `type` ("access"/"refresh"), `iat`, `exp`.

## Database patterns

- Connection: `pgxpool.Pool` created in `main.go`, passed to repositories
- Queries: `pool.QueryRow` for single row, `pool.Query` for multiple
- Transactions: `pool.Begin(ctx)` → `defer tx.Rollback(ctx)` → work → `tx.Commit(ctx)`
- Nullable columns: use `*string` in Go model, `NULL` in SQL

## Model struct tags

```go
type Thing struct {
    ID        string    `json:"id"`                     // always UUID
    Name      string    `json:"name"`                   // required field
    ParentID  *string   `json:"parent_id,omitempty"`    // nullable FK
    CreatedAt time.Time `json:"created_at"`
    UpdatedAt time.Time `json:"updated_at"`
}
```

## Migration naming

```
migrations/NNNNNN_<description>.up.sql
migrations/NNNNNN_<description>.down.sql
```

Check existing files for the next sequence number.
