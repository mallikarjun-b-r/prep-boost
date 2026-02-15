# API Endpoints Reference

## Auth (no auth required)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/health` | Health check → `{"status":"ok"}` |
| `POST` | `/api/v1/auth/signup` | Create user → `{"id","email","role","created_at","updated_at"}` |
| `POST` | `/api/v1/auth/login` | Login → `{"access_token","refresh_token"}` |
| `POST` | `/api/v1/auth/refresh` | Refresh → `{"access_token","refresh_token"}` |

## Categories (auth required)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/v1/categories` | Authenticated | List all categories |
| `POST` | `/api/v1/categories` | Admin | Create category/subcategory |

## Questions (auth required)

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| `GET` | `/api/v1/questions/{id}` | Authenticated | Get question with options |
| `POST` | `/api/v1/questions` | Admin | Create question with options |

## Auth header format

```
Authorization: Bearer <access_token>
```

## Route groups in router.go

```
/health                         → no auth
/api/v1/auth/*                  → no auth
/api/v1/* (GET)                 → Auth middleware (any logged-in user)
/api/v1/* (POST admin routes)   → Auth + RequireAdmin middleware
```
