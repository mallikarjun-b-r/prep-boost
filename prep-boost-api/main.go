package main

import (
	"context"
	"embed"
	"fmt"
	"log"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/config"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/database"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/handler"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/repository"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/router"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/service"
)

//go:embed migrations
var migrationsFS embed.FS

func main() {
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("loading config: %v", err)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	pool, err := database.NewPool(ctx, cfg.DatabaseURL())
	if err != nil {
		log.Fatalf("connecting to database: %v", err)
	}
	defer pool.Close()

	if err := database.RunMigrations(ctx, pool, migrationsFS, "migrations"); err != nil {
		log.Fatalf("running migrations: %v", err)
	}

	userRepo := repository.NewPostgresUserRepository(pool)
	categoryRepo := repository.NewPostgresCategoryRepository(pool)
	questionRepo := repository.NewPostgresQuestionRepository(pool)

	authService := service.NewAuthService(userRepo, cfg.JWTSecret)
	categoryService := service.NewCategoryService(categoryRepo)
	questionService := service.NewQuestionService(questionRepo, categoryRepo)

	authHandler := handler.NewAuthHandler(authService)
	healthHandler := handler.NewHealthHandler()
	categoryHandler := handler.NewCategoryHandler(categoryService)
	questionHandler := handler.NewQuestionHandler(questionService)

	r := router.New(authHandler, healthHandler, categoryHandler, questionHandler, cfg.JWTSecret, cfg.AllowedOriginsList())

	srv := &http.Server{
		Addr:         fmt.Sprintf(":%d", cfg.Port),
		Handler:      r,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		log.Printf("server starting on port %d", cfg.Port)
		if err := srv.ListenAndServe(); err != nil && err != http.ErrServerClosed {
			log.Fatalf("server error: %v", err)
		}
	}()

	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGINT, syscall.SIGTERM)
	<-quit

	log.Println("shutting down server...")
	shutdownCtx, shutdownCancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer shutdownCancel()

	if err := srv.Shutdown(shutdownCtx); err != nil {
		log.Fatalf("server forced to shutdown: %v", err)
	}

	log.Println("server stopped")
}
