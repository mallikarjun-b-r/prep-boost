package repository

import (
	"context"
	"errors"
	"fmt"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/model"
)

var ErrQuestionNotFound = errors.New("question not found")

type QuestionRepository interface {
	Create(ctx context.Context, question model.Question) (model.Question, error)
	GetByID(ctx context.Context, id string) (model.Question, error)
	ListByCategory(ctx context.Context, categoryID string) ([]model.Question, error)
}

type PostgresQuestionRepository struct {
	pool *pgxpool.Pool
}

func NewPostgresQuestionRepository(pool *pgxpool.Pool) *PostgresQuestionRepository {
	return &PostgresQuestionRepository{pool: pool}
}

func (r *PostgresQuestionRepository) Create(ctx context.Context, question model.Question) (model.Question, error) {
	tx, err := r.pool.Begin(ctx)
	if err != nil {
		return model.Question{}, fmt.Errorf("beginning transaction: %w", err)
	}
	defer tx.Rollback(ctx)

	var q model.Question
	err = tx.QueryRow(ctx,
		`INSERT INTO questions (category_id, text, image_url, timer_seconds, created_by)
		 VALUES ($1, $2, $3, $4, $5)
		 RETURNING id, category_id, text, image_url, timer_seconds, created_by, created_at, updated_at`,
		question.CategoryID, question.Text, question.ImageURL, question.TimerSeconds, question.CreatedBy,
	).Scan(&q.ID, &q.CategoryID, &q.Text, &q.ImageURL, &q.TimerSeconds, &q.CreatedBy, &q.CreatedAt, &q.UpdatedAt)
	if err != nil {
		return model.Question{}, fmt.Errorf("inserting question: %w", err)
	}

	for i, opt := range question.Options {
		var o model.Option
		err = tx.QueryRow(ctx,
			`INSERT INTO options (question_id, text, is_correct, explanation, sort_order)
			 VALUES ($1, $2, $3, $4, $5)
			 RETURNING id, question_id, text, is_correct, explanation, sort_order, created_at, updated_at`,
			q.ID, opt.Text, opt.IsCorrect, opt.Explanation, i,
		).Scan(&o.ID, &o.QuestionID, &o.Text, &o.IsCorrect, &o.Explanation, &o.SortOrder, &o.CreatedAt, &o.UpdatedAt)
		if err != nil {
			return model.Question{}, fmt.Errorf("inserting option: %w", err)
		}
		q.Options = append(q.Options, o)
	}

	if err := tx.Commit(ctx); err != nil {
		return model.Question{}, fmt.Errorf("committing transaction: %w", err)
	}

	return q, nil
}

func (r *PostgresQuestionRepository) ListByCategory(ctx context.Context, categoryID string) ([]model.Question, error) {
	rows, err := r.pool.Query(ctx,
		`SELECT id, category_id, text, image_url, timer_seconds, created_by, created_at, updated_at
		 FROM questions WHERE category_id = $1 ORDER BY created_at`,
		categoryID,
	)
	if err != nil {
		return nil, fmt.Errorf("listing questions by category: %w", err)
	}
	defer rows.Close()

	var questions []model.Question
	for rows.Next() {
		var q model.Question
		if err := rows.Scan(&q.ID, &q.CategoryID, &q.Text, &q.ImageURL, &q.TimerSeconds, &q.CreatedBy, &q.CreatedAt, &q.UpdatedAt); err != nil {
			return nil, fmt.Errorf("scanning question: %w", err)
		}
		questions = append(questions, q)
	}
	if err := rows.Err(); err != nil {
		return nil, fmt.Errorf("iterating questions: %w", err)
	}

	for i := range questions {
		optRows, err := r.pool.Query(ctx,
			`SELECT id, question_id, text, is_correct, explanation, sort_order, created_at, updated_at
			 FROM options WHERE question_id = $1 ORDER BY sort_order`,
			questions[i].ID,
		)
		if err != nil {
			return nil, fmt.Errorf("getting options: %w", err)
		}

		for optRows.Next() {
			var o model.Option
			if err := optRows.Scan(&o.ID, &o.QuestionID, &o.Text, &o.IsCorrect, &o.Explanation, &o.SortOrder, &o.CreatedAt, &o.UpdatedAt); err != nil {
				optRows.Close()
				return nil, fmt.Errorf("scanning option: %w", err)
			}
			questions[i].Options = append(questions[i].Options, o)
		}
		optRows.Close()
		if err := optRows.Err(); err != nil {
			return nil, fmt.Errorf("iterating options: %w", err)
		}
	}

	return questions, nil
}

func (r *PostgresQuestionRepository) GetByID(ctx context.Context, id string) (model.Question, error) {
	var q model.Question
	err := r.pool.QueryRow(ctx,
		`SELECT id, category_id, text, image_url, timer_seconds, created_by, created_at, updated_at
		 FROM questions WHERE id = $1`,
		id,
	).Scan(&q.ID, &q.CategoryID, &q.Text, &q.ImageURL, &q.TimerSeconds, &q.CreatedBy, &q.CreatedAt, &q.UpdatedAt)
	if err != nil {
		if errors.Is(err, pgx.ErrNoRows) {
			return model.Question{}, ErrQuestionNotFound
		}
		return model.Question{}, fmt.Errorf("getting question by id: %w", err)
	}

	rows, err := r.pool.Query(ctx,
		`SELECT id, question_id, text, is_correct, explanation, sort_order, created_at, updated_at
		 FROM options WHERE question_id = $1 ORDER BY sort_order`,
		id,
	)
	if err != nil {
		return model.Question{}, fmt.Errorf("getting options: %w", err)
	}
	defer rows.Close()

	for rows.Next() {
		var o model.Option
		if err := rows.Scan(&o.ID, &o.QuestionID, &o.Text, &o.IsCorrect, &o.Explanation, &o.SortOrder, &o.CreatedAt, &o.UpdatedAt); err != nil {
			return model.Question{}, fmt.Errorf("scanning option: %w", err)
		}
		q.Options = append(q.Options, o)
	}
	if err := rows.Err(); err != nil {
		return model.Question{}, fmt.Errorf("iterating options: %w", err)
	}

	return q, nil
}
