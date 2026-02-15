package router

import (
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/cors"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/handler"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/middleware"
)

func New(
	authHandler *handler.AuthHandler,
	healthHandler *handler.HealthHandler,
	categoryHandler *handler.CategoryHandler,
	questionHandler *handler.QuestionHandler,
	jwtSecret string,
	allowedOrigins []string,
) *chi.Mux {
	r := chi.NewRouter()

	r.Use(middleware.Recovery)
	r.Use(middleware.Logging)
	r.Use(cors.Handler(middleware.CORS(allowedOrigins)))

	r.Get("/health", healthHandler.Health)

	r.Route("/api/v1/auth", func(r chi.Router) {
		r.Post("/signup", authHandler.Signup)
		r.Post("/login", authHandler.Login)
		r.Post("/refresh", authHandler.Refresh)
	})

	r.Route("/api/v1", func(r chi.Router) {
		r.Use(middleware.Auth(jwtSecret))

		r.Get("/categories", categoryHandler.List)
		r.Get("/categories/{categoryId}/questions", questionHandler.ListByCategory)
		r.Get("/questions/{id}", questionHandler.GetByID)

		r.Group(func(r chi.Router) {
			r.Use(middleware.RequireAdmin)
			r.Post("/categories", categoryHandler.Create)
			r.Post("/questions", questionHandler.Create)
		})
	})

	return r
}
