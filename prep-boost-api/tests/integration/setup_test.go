//go:build integration

package integration

import (
	"context"
	"os"
	"path/filepath"
	"testing"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/testcontainers/testcontainers-go"
	"github.com/testcontainers/testcontainers-go/modules/postgres"
	"github.com/testcontainers/testcontainers-go/wait"
)

var testPool *pgxpool.Pool

func TestMain(m *testing.M) {
	ctx := context.Background()

	migrationsDir, err := filepath.Abs("../../migrations")
	if err != nil {
		panic("resolving migrations path: " + err.Error())
	}

	pgContainer, err := postgres.Run(ctx,
		"postgres:16-alpine",
		postgres.WithDatabase("prepboost_test"),
		postgres.WithUsername("test"),
		postgres.WithPassword("test"),
		postgres.WithInitScripts(
			filepath.Join(migrationsDir, "000001_create_users_table.up.sql"),
			filepath.Join(migrationsDir, "000002_add_role_to_users.up.sql"),
		),
		testcontainers.WithWaitStrategy(
			wait.ForLog("database system is ready to accept connections").
				WithOccurrence(2).
				WithStartupTimeout(30*time.Second),
		),
	)
	if err != nil {
		panic("starting postgres container: " + err.Error())
	}

	connStr, err := pgContainer.ConnectionString(ctx, "sslmode=disable")
	if err != nil {
		panic("getting connection string: " + err.Error())
	}

	// Retry connection to handle port mapping delays (e.g. Rancher Desktop)
	for i := range 10 {
		testPool, err = pgxpool.New(ctx, connStr)
		if err == nil {
			if pingErr := testPool.Ping(ctx); pingErr == nil {
				break
			}
			testPool.Close()
		}
		if i == 9 {
			panic("creating pool after retries: " + err.Error())
		}
		time.Sleep(500 * time.Millisecond)
	}

	code := m.Run()

	testPool.Close()
	_ = pgContainer.Terminate(ctx)

	os.Exit(code)
}

func cleanupUsers(t *testing.T) {
	t.Helper()
	_, err := testPool.Exec(context.Background(), "DELETE FROM users")
	if err != nil {
		t.Fatalf("cleaning up users: %v", err)
	}
}
