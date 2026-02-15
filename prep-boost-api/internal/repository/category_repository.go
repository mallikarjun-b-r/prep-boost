package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/model"
)

var ErrCategoryNotFound = errors.New("category not found")

type CategoryRepository interface {
	Create(ctx context.Context, name string, parentID *string) (model.Category, error)
	GetByID(ctx context.Context, id string) (model.Category, error)
	List(ctx context.Context) ([]model.Category, error)
}

type PostgresCategoryRepository struct {
	pool *pgxpool.Pool
}

func NewPostgresCategoryRepository(pool *pgxpool.Pool) *PostgresCategoryRepository {
	return &PostgresCategoryRepository{pool: pool}
}

func (r *PostgresCategoryRepository) Create(ctx context.Context, name string, parentID *string) (model.Category, error) {
	var cat model.Category
	err := r.pool.QueryRow(ctx,
		`INSERT INTO categories (name, parent_id) VALUES ($1, $2)
		 RETURNING id, name, parent_id, created_at, updated_at`,
		name, parentID,
	).Scan(&cat.ID, &cat.Name, &cat.ParentID, &cat.CreatedAt, &cat.UpdatedAt)
	if err != nil {
		return model.Category{}, fmt.Errorf("creating category: %w", err)
	}
	return cat, nil
}

func (r *PostgresCategoryRepository) GetByID(ctx context.Context, id string) (model.Category, error) {
	var cat model.Category
	err := r.pool.QueryRow(ctx,
		`SELECT id, name, parent_id, created_at, updated_at FROM categories WHERE id = $1`,
		id,
	).Scan(&cat.ID, &cat.Name, &cat.ParentID, &cat.CreatedAt, &cat.UpdatedAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.Category{}, ErrCategoryNotFound
		}
		return model.Category{}, fmt.Errorf("getting category by id: %w", err)
	}
	return cat, nil
}

func (r *PostgresCategoryRepository) List(ctx context.Context) ([]model.Category, error) {
	rows, err := r.pool.Query(ctx,
		`SELECT id, name, parent_id, created_at, updated_at FROM categories ORDER BY name`)
	if err != nil {
		return nil, fmt.Errorf("listing categories: %w", err)
	}
	defer rows.Close()

	var categories []model.Category
	for rows.Next() {
		var cat model.Category
		if err := rows.Scan(&cat.ID, &cat.Name, &cat.ParentID, &cat.CreatedAt, &cat.UpdatedAt); err != nil {
			return nil, fmt.Errorf("scanning category: %w", err)
		}
		categories = append(categories, cat)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterating categories: %w", err)
	}
	return categories, nil
}
