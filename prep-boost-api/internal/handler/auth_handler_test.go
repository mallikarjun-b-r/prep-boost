package handler

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/model"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/repository"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/service"
	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
	"golang.org/x/crypto/bcrypt"
)

const testJWTSecret = "test-secret-key"

type mockUserRepo struct {
	createFn     func(ctx context.Context, email, hashedPassword string) (model.User, error)
	getByEmailFn func(ctx context.Context, email string) (model.User, error)
}

func (m *mockUserRepo) Create(ctx context.Context, email, hashedPassword string) (model.User, error) {
	return m.createFn(ctx, email, hashedPassword)
}

func (m *mockUserRepo) GetByEmail(ctx context.Context, email string) (model.User, error) {
	return m.getByEmailFn(ctx, email)
}

func TestSignupHandler_Success(t *testing.T) {
	repo := &mockUserRepo{
		createFn: func(_ context.Context, email, _ string) (model.User, error) {
			return model.User{
				ID:        "user-123",
				Email:     email,
				Role:      model.RoleUser,
				CreatedAt: time.Date(2024, 1, 1, 0, 0, 0, 0, time.UTC),
				UpdatedAt: time.Date(2024, 1, 1, 0, 0, 0, 0, time.UTC),
			}, nil
		},
	}
	svc := service.NewAuthService(repo, testJWTSecret)
	h := NewAuthHandler(svc)

	body := `{"email":"test@example.com","password":"password123"}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/signup", bytes.NewBufferString(body))
	rec := httptest.NewRecorder()

	h.Signup(rec, req)

	assert.Equal(t, http.StatusCreated, rec.Code)

	var resp model.User
	require.NoError(t, json.NewDecoder(rec.Body).Decode(&resp))
	assert.Equal(t, "user-123", resp.ID)
	assert.Equal(t, "test@example.com", resp.Email)
}

func TestSignupHandler_MissingFields(t *testing.T) {
	svc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)
	h := NewAuthHandler(svc)

	body := `{"email":"","password":""}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/signup", bytes.NewBufferString(body))
	rec := httptest.NewRecorder()

	h.Signup(rec, req)

	assert.Equal(t, http.StatusBadRequest, rec.Code)
}

func TestSignupHandler_ShortPassword(t *testing.T) {
	svc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)
	h := NewAuthHandler(svc)

	body := `{"email":"test@example.com","password":"short"}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/signup", bytes.NewBufferString(body))
	rec := httptest.NewRecorder()

	h.Signup(rec, req)

	assert.Equal(t, http.StatusBadRequest, rec.Code)
}

func TestSignupHandler_InvalidJSON(t *testing.T) {
	svc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)
	h := NewAuthHandler(svc)

	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/signup", bytes.NewBufferString("not json"))
	rec := httptest.NewRecorder()

	h.Signup(rec, req)

	assert.Equal(t, http.StatusBadRequest, rec.Code)
}

func TestLoginHandler_Success(t *testing.T) {
	hashed, _ := bcrypt.GenerateFromPassword([]byte("password123"), bcrypt.DefaultCost)
	repo := &mockUserRepo{
		getByEmailFn: func(_ context.Context, email string) (model.User, error) {
			return model.User{
				ID:       "user-123",
				Email:    email,
				Password: string(hashed),
				Role:     model.RoleUser,
			}, nil
		},
	}
	svc := service.NewAuthService(repo, testJWTSecret)
	h := NewAuthHandler(svc)

	body := `{"email":"test@example.com","password":"password123"}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBufferString(body))
	rec := httptest.NewRecorder()

	h.Login(rec, req)

	assert.Equal(t, http.StatusOK, rec.Code)

	var resp service.TokenPair
	require.NoError(t, json.NewDecoder(rec.Body).Decode(&resp))
	assert.NotEmpty(t, resp.AccessToken)
	assert.NotEmpty(t, resp.RefreshToken)
}

func TestLoginHandler_InvalidCredentials(t *testing.T) {
	repo := &mockUserRepo{
		getByEmailFn: func(_ context.Context, _ string) (model.User, error) {
			return model.User{}, repository.ErrUserNotFound
		},
	}
	svc := service.NewAuthService(repo, testJWTSecret)
	h := NewAuthHandler(svc)

	body := `{"email":"test@example.com","password":"password123"}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBufferString(body))
	rec := httptest.NewRecorder()

	h.Login(rec, req)

	assert.Equal(t, http.StatusUnauthorized, rec.Code)
}

func TestLoginHandler_MissingFields(t *testing.T) {
	svc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)
	h := NewAuthHandler(svc)

	body := `{"email":"","password":""}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBufferString(body))
	rec := httptest.NewRecorder()

	h.Login(rec, req)

	assert.Equal(t, http.StatusBadRequest, rec.Code)
}

func TestRefreshHandler_Success(t *testing.T) {
	repo := &mockUserRepo{}
	svc := service.NewAuthService(repo, testJWTSecret)
	h := NewAuthHandler(svc)

	// First generate a valid refresh token via login
	tokens := generateTestTokens(t, svc)

	body, _ := json.Marshal(refreshRequest{RefreshToken: tokens.RefreshToken})
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/refresh", bytes.NewBuffer(body))
	rec := httptest.NewRecorder()

	h.Refresh(rec, req)

	assert.Equal(t, http.StatusOK, rec.Code)

	var resp service.TokenPair
	require.NoError(t, json.NewDecoder(rec.Body).Decode(&resp))
	assert.NotEmpty(t, resp.AccessToken)
	assert.NotEmpty(t, resp.RefreshToken)
}

func TestRefreshHandler_InvalidToken(t *testing.T) {
	repo := &mockUserRepo{}
	svc := service.NewAuthService(repo, testJWTSecret)
	h := NewAuthHandler(svc)

	body := `{"refresh_token":"invalid-token"}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/refresh", bytes.NewBufferString(body))
	rec := httptest.NewRecorder()

	h.Refresh(rec, req)

	assert.Equal(t, http.StatusUnauthorized, rec.Code)
}

func TestRefreshHandler_MissingToken(t *testing.T) {
	svc := service.NewAuthService(&mockUserRepo{}, testJWTSecret)
	h := NewAuthHandler(svc)

	body := `{"refresh_token":""}`
	req := httptest.NewRequest(http.MethodPost, "/api/v1/auth/refresh", bytes.NewBufferString(body))
	rec := httptest.NewRecorder()

	h.Refresh(rec, req)

	assert.Equal(t, http.StatusBadRequest, rec.Code)
}

func TestHealthHandler(t *testing.T) {
	h := NewHealthHandler()

	req := httptest.NewRequest(http.MethodGet, "/health", nil)
	rec := httptest.NewRecorder()

	h.Health(rec, req)

	assert.Equal(t, http.StatusOK, rec.Code)

	var resp map[string]string
	require.NoError(t, json.NewDecoder(rec.Body).Decode(&resp))
	assert.Equal(t, "ok", resp["status"])
}

// generateTestTokens creates a token pair using the service's internal method via Login with a mock.
func generateTestTokens(t *testing.T, svc *service.AuthService) service.TokenPair {
	t.Helper()
	hashed, _ := bcrypt.GenerateFromPassword([]byte("password123"), bcrypt.DefaultCost)
	mockRepo := &mockUserRepo{
		getByEmailFn: func(_ context.Context, email string) (model.User, error) {
			return model.User{ID: "user-123", Email: email, Password: string(hashed), Role: model.RoleUser}, nil
		},
	}
	loginSvc := service.NewAuthService(mockRepo, testJWTSecret)
	tokens, err := loginSvc.Login(context.Background(), "test@example.com", "password123")
	require.NoError(t, err)
	return tokens
}
