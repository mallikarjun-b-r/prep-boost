# CLAUDE.md

## Project Overview

PrepBoost is a monorepo with a React TypeScript frontend and a Go backend API.

## Repository Structure

```
prep-boost/
├── prep-boost-ui/       # React 19 + TypeScript frontend (Create React App)
├── prep-boost-api/      # Go backend API
└── CLAUDE.md
```

## Frontend (prep-boost-ui)

- **Framework:** React 19 with TypeScript (strict mode)
- **Build tool:** react-scripts 5 (Create React App, not ejected)
- **Package manager:** npm
- **Test framework:** Jest + React Testing Library

### Commands

```bash
cd prep-boost-ui
npm start        # Dev server on port 3000
npm test         # Run tests in watch mode
npm run build    # Production build
```

## Backend (prep-boost-api)

- **Language:** Go 1.24
- **Module:** github.com/mallikarjunabr/prep-boost/prep-boost-api
- **Router:** chi/v5
- **Database:** PostgreSQL via pgx/v5
- **Auth:** JWT (golang-jwt/v5) with bcrypt passwords
- **Config:** env vars via caarlos0/env/v11
- **Test deps:** testify, testcontainers-go

### Backend Structure

```
prep-boost-api/
├── main.go
├── internal/
│   ├── config/       # Environment-based configuration
│   ├── database/     # PostgreSQL connection pool
│   ├── model/        # Domain models (User)
│   ├── repository/   # Data access (UserRepository interface + Postgres impl)
│   ├── service/      # Business logic (AuthService + errors)
│   ├── handler/      # HTTP handlers (auth, health, response helpers)
│   ├── middleware/    # Logging, recovery, CORS
│   └── router/       # Chi router setup
├── migrations/       # SQL migration files
└── tests/integration/ # Integration tests (require Docker)
```

### API Endpoints

- `GET /health` — health check
- `POST /api/v1/auth/signup` — create user (email + password)
- `POST /api/v1/auth/login` — returns access token (1hr) + refresh token (7 days)
- `POST /api/v1/auth/refresh` — exchange refresh token for new token pair

### Commands

```bash
cd prep-boost-api
go run main.go                                        # Run the server (port 8080)
go test ./internal/...                                # Unit tests
go test -tags=integration ./tests/integration/ -v     # Integration tests (requires Docker)
go vet ./...                                          # Static analysis
```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `8080` | Server port |
| `DB_HOST` | `localhost` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `DB_USER` | `postgres` | PostgreSQL user |
| `DB_PASSWORD` | `postgres` | PostgreSQL password |
| `DB_NAME` | `prepboost` | PostgreSQL database name |
| `DB_SSL_MODE` | `disable` | PostgreSQL SSL mode |
| `JWT_SECRET` | `change-me-in-production` | JWT signing secret |

## Development Guidelines

- Run frontend commands from `prep-boost-ui/`, backend commands from `prep-boost-api/`
- No root-level package manager or monorepo tooling — each workspace is independent
- TypeScript strict mode is enabled — do not weaken type checks
- Use React Testing Library for frontend tests, Go standard testing + testify for backend
- Integration tests use testcontainers-go and require Docker to be running
