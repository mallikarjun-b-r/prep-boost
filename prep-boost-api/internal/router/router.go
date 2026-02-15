package router

import (
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/cors"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/handler"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/middleware"
)

func New(authHandler *handler.AuthHandler, healthHandler *handler.HealthHandler) *chi.Mux {
	r := chi.NewRouter()

	r.Use(middleware.Recovery)
	r.Use(middleware.Logging)
	r.Use(cors.Handler(middleware.CORS()))

	r.Get("/health", healthHandler.Health)

	r.Route("/api/v1/auth", func(r chi.Router) {
		r.Post("/signup", authHandler.Signup)
		r.Post("/login", authHandler.Login)
		r.Post("/refresh", authHandler.Refresh)
	})

	return r
}
