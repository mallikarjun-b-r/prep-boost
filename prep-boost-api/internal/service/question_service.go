package service

import (
	"context"
	"errors"
	"fmt"

	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/model"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/repository"
)

type QuestionService struct {
	questionRepo repository.QuestionRepository
	categoryRepo repository.CategoryRepository
}

func NewQuestionService(questionRepo repository.QuestionRepository, categoryRepo repository.CategoryRepository) *QuestionService {
	return &QuestionService{
		questionRepo: questionRepo,
		categoryRepo: categoryRepo,
	}
}

func (s *QuestionService) Create(ctx context.Context, question model.Question) (model.Question, error) {
	if question.TimerSeconds <= 0 {
		return model.Question{}, ErrInvalidTimerSeconds
	}

	if len(question.Options) < 2 {
		return model.Question{}, ErrTooFewOptions
	}

	correctCount := 0
	for _, opt := range question.Options {
		if opt.IsCorrect {
			correctCount++
		}
	}
	if correctCount == 0 {
		return model.Question{}, ErrNoCorrectOption
	}
	if correctCount > 1 {
		return model.Question{}, ErrMultipleCorrectOptions
	}

	_, err := s.categoryRepo.GetByID(ctx, question.CategoryID)
	if err != nil {
		if errors.Is(err, repository.ErrCategoryNotFound) {
			return model.Question{}, ErrCategoryNotFound
		}
		return model.Question{}, fmt.Errorf("checking category: %w", err)
	}

	q, err := s.questionRepo.Create(ctx, question)
	if err != nil {
		return model.Question{}, fmt.Errorf("creating question: %w", err)
	}
	return q, nil
}

func (s *QuestionService) ListByCategory(ctx context.Context, categoryID string) ([]model.Question, error) {
	questions, err := s.questionRepo.ListByCategory(ctx, categoryID)
	if err != nil {
		return nil, fmt.Errorf("listing questions by category: %w", err)
	}
	return questions, nil
}

func (s *QuestionService) GetByID(ctx context.Context, id string) (model.Question, error) {
	q, err := s.questionRepo.GetByID(ctx, id)
	if err != nil {
		if errors.Is(err, repository.ErrQuestionNotFound) {
			return model.Question{}, err
		}
		return model.Question{}, fmt.Errorf("getting question: %w", err)
	}
	return q, nil
}
