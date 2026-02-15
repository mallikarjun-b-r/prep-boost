package service

import (
	"context"
	"errors"
	"fmt"
	"strings"

	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/model"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/repository"
)

type CategoryService struct {
	repo repository.CategoryRepository
}

func NewCategoryService(repo repository.CategoryRepository) *CategoryService {
	return &CategoryService{repo: repo}
}

func (s *CategoryService) Create(ctx context.Context, name string, parentID *string) (model.Category, error) {
	name = strings.TrimSpace(name)
	if name == "" {
		return model.Category{}, ErrCategoryNameRequired
	}

	if parentID != nil {
		_, err := s.repo.GetByID(ctx, *parentID)
		if err != nil {
			if errors.Is(err, repository.ErrCategoryNotFound) {
				return model.Category{}, ErrParentCategoryNotFound
			}
			return model.Category{}, fmt.Errorf("checking parent category: %w", err)
		}
	}

	cat, err := s.repo.Create(ctx, name, parentID)
	if err != nil {
		return model.Category{}, fmt.Errorf("creating category: %w", err)
	}
	return cat, nil
}

func (s *CategoryService) List(ctx context.Context) ([]model.Category, error) {
	categories, err := s.repo.List(ctx)
	if err != nil {
		return nil, fmt.Errorf("listing categories: %w", err)
	}
	return categories, nil
}
