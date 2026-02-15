# Wiring Guide

How dependencies flow through the backend. Reference when adding new features.

## Dependency chain

```
main.go
  ├── config.Load()
  ├── database.NewPool(ctx, cfg.DatabaseURL())
  │
  ├── repository.NewPostgres*Repository(pool)    ← takes *pgxpool.Pool
  ├── service.New*Service(repo, ...)             ← takes repository interface
  ├── handler.New*Handler(service)               ← takes *service.XxxService
  │
  └── router.New(handlers..., jwtSecret)         ← takes all handlers + config
```

## Current router.New() signature

```go
func New(
    authHandler     *handler.AuthHandler,
    healthHandler   *handler.HealthHandler,
    categoryHandler *handler.CategoryHandler,
    questionHandler *handler.QuestionHandler,
    jwtSecret       string,
) *chi.Mux
```

When adding a new handler, add it as a parameter to `router.New()`.

## Current main.go wiring

```go
// Repositories
userRepo     := repository.NewPostgresUserRepository(pool)
categoryRepo := repository.NewPostgresCategoryRepository(pool)
questionRepo := repository.NewPostgresQuestionRepository(pool)

// Services
authService     := service.NewAuthService(userRepo, cfg.JWTSecret)
categoryService := service.NewCategoryService(categoryRepo)
questionService := service.NewQuestionService(questionRepo, categoryRepo)

// Handlers
authHandler     := handler.NewAuthHandler(authService)
healthHandler   := handler.NewHealthHandler()
categoryHandler := handler.NewCategoryHandler(categoryService)
questionHandler := handler.NewQuestionHandler(questionService)

// Router
r := router.New(authHandler, healthHandler, categoryHandler, questionHandler, cfg.JWTSecret)
```

## Adding a new resource (quick checklist)

1. Create `NewPostgresXxxRepository(pool)` in repository package
2. Create `NewXxxService(repo)` in service package
3. Create `NewXxxHandler(service)` in handler package
4. Add handler param to `router.New()` and register routes
5. Instantiate all three in `main.go` and pass to router
