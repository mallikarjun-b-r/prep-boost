package handler

import (
	"encoding/json"
	"errors"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/middleware"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/model"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/repository"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/service"
)

type QuestionHandler struct {
	questionService *service.QuestionService
}

func NewQuestionHandler(questionService *service.QuestionService) *QuestionHandler {
	return &QuestionHandler{questionService: questionService}
}

type createOptionRequest struct {
	Text        string  `json:"text"`
	IsCorrect   bool    `json:"is_correct"`
	Explanation *string `json:"explanation,omitempty"`
}

type createQuestionRequest struct {
	CategoryID   string                `json:"category_id"`
	Text         string                `json:"text"`
	ImageURL     *string               `json:"image_url,omitempty"`
	TimerSeconds int                   `json:"timer_seconds"`
	Options      []createOptionRequest `json:"options"`
}

func (h *QuestionHandler) Create(w http.ResponseWriter, r *http.Request) {
	var req createQuestionRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	userID := middleware.UserIDFromContext(r.Context())

	question := model.Question{
		CategoryID:   req.CategoryID,
		Text:         req.Text,
		ImageURL:     req.ImageURL,
		TimerSeconds: req.TimerSeconds,
		CreatedBy:    userID,
	}
	for _, opt := range req.Options {
		question.Options = append(question.Options, model.Option{
			Text:        opt.Text,
			IsCorrect:   opt.IsCorrect,
			Explanation: opt.Explanation,
		})
	}

	q, err := h.questionService.Create(r.Context(), question)
	if err != nil {
		switch {
		case errors.Is(err, service.ErrTooFewOptions),
			errors.Is(err, service.ErrNoCorrectOption),
			errors.Is(err, service.ErrMultipleCorrectOptions),
			errors.Is(err, service.ErrInvalidTimerSeconds),
			errors.Is(err, service.ErrCategoryNotFound):
			writeError(w, http.StatusBadRequest, err.Error())
		default:
			writeError(w, http.StatusInternalServerError, "internal server error")
		}
		return
	}

	writeJSON(w, http.StatusCreated, q)
}

func (h *QuestionHandler) ListByCategory(w http.ResponseWriter, r *http.Request) {
	categoryID := chi.URLParam(r, "categoryId")
	if categoryID == "" {
		writeError(w, http.StatusBadRequest, "category id is required")
		return
	}

	questions, err := h.questionService.ListByCategory(r.Context(), categoryID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "internal server error")
		return
	}

	if questions == nil {
		questions = []model.Question{}
	}
	writeJSON(w, http.StatusOK, questions)
}

func (h *QuestionHandler) GetByID(w http.ResponseWriter, r *http.Request) {
	id := chi.URLParam(r, "id")
	if id == "" {
		writeError(w, http.StatusBadRequest, "question id is required")
		return
	}

	q, err := h.questionService.GetByID(r.Context(), id)
	if err != nil {
		if errors.Is(err, repository.ErrQuestionNotFound) {
			writeError(w, http.StatusNotFound, "question not found")
			return
		}
		writeError(w, http.StatusInternalServerError, "internal server error")
		return
	}

	writeJSON(w, http.StatusOK, q)
}
