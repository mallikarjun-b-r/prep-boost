package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/model"
	"github.com/mallikarjunabr/prep-boost/prep-boost-api/internal/repository"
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

func TestSignup_Success(t *testing.T) {
	repo := &mockUserRepo{
		createFn: func(_ context.Context, email, hashedPassword string) (model.User, error) {
			return model.User{
				ID:        "user-123",
				Email:     email,
				Password:  hashedPassword,
				Role:      model.RoleUser,
				CreatedAt: time.Now(),
				UpdatedAt: time.Now(),
			}, nil
		},
	}

	svc := NewAuthService(repo, testJWTSecret)
	user, err := svc.Signup(context.Background(), "Test@Example.com", "password123")

	require.NoError(t, err)
	assert.Equal(t, "user-123", user.ID)
	assert.Equal(t, "test@example.com", user.Email)
}

func TestSignup_DuplicateEmail(t *testing.T) {
	repo := &mockUserRepo{
		createFn: func(_ context.Context, _, _ string) (model.User, error) {
			return model.User{}, errors.New("duplicate key value violates unique constraint")
		},
	}

	svc := NewAuthService(repo, testJWTSecret)
	_, err := svc.Signup(context.Background(), "test@example.com", "password123")

	assert.ErrorIs(t, err, ErrEmailAlreadyExists)
}

func TestLogin_Success(t *testing.T) {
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

	svc := NewAuthService(repo, testJWTSecret)
	tokens, err := svc.Login(context.Background(), "test@example.com", "password123")

	require.NoError(t, err)
	assert.NotEmpty(t, tokens.AccessToken)
	assert.NotEmpty(t, tokens.RefreshToken)

	// Verify access token claims
	accessClaims := parseTestToken(t, tokens.AccessToken)
	assert.Equal(t, "user-123", accessClaims["sub"])
	assert.Equal(t, "access", accessClaims["type"])
	assert.Equal(t, "user", accessClaims["role"])

	// Verify refresh token claims
	refreshClaims := parseTestToken(t, tokens.RefreshToken)
	assert.Equal(t, "user-123", refreshClaims["sub"])
	assert.Equal(t, "refresh", refreshClaims["type"])
	assert.Equal(t, "user", refreshClaims["role"])
}

func TestLogin_UserNotFound(t *testing.T) {
	repo := &mockUserRepo{
		getByEmailFn: func(_ context.Context, _ string) (model.User, error) {
			return model.User{}, repository.ErrUserNotFound
		},
	}

	svc := NewAuthService(repo, testJWTSecret)
	_, err := svc.Login(context.Background(), "test@example.com", "password123")

	assert.ErrorIs(t, err, ErrInvalidCredentials)
}

func TestLogin_WrongPassword(t *testing.T) {
	hashed, _ := bcrypt.GenerateFromPassword([]byte("correct-password"), bcrypt.DefaultCost)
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

	svc := NewAuthService(repo, testJWTSecret)
	_, err := svc.Login(context.Background(), "test@example.com", "wrong-password")

	assert.ErrorIs(t, err, ErrInvalidCredentials)
}

func TestRefresh_Success(t *testing.T) {
	repo := &mockUserRepo{}
	svc := NewAuthService(repo, testJWTSecret)

	// Generate a valid refresh token
	refreshToken, err := svc.generateToken("user-123", "user", tokenTypeRefresh, refreshTokenExpiry)
	require.NoError(t, err)

	tokens, err := svc.Refresh(context.Background(), refreshToken)

	require.NoError(t, err)
	assert.NotEmpty(t, tokens.AccessToken)
	assert.NotEmpty(t, tokens.RefreshToken)

	// Verify role claim is preserved
	accessClaims := parseTestToken(t, tokens.AccessToken)
	assert.Equal(t, "user", accessClaims["role"])
}

func TestRefresh_WithAccessToken(t *testing.T) {
	repo := &mockUserRepo{}
	svc := NewAuthService(repo, testJWTSecret)

	// Generate an access token (not refresh)
	accessToken, err := svc.generateToken("user-123", "user", tokenTypeAccess, accessTokenExpiry)
	require.NoError(t, err)

	_, err = svc.Refresh(context.Background(), accessToken)

	assert.ErrorIs(t, err, ErrInvalidToken)
}

func TestRefresh_InvalidToken(t *testing.T) {
	repo := &mockUserRepo{}
	svc := NewAuthService(repo, testJWTSecret)

	_, err := svc.Refresh(context.Background(), "invalid-token")

	assert.ErrorIs(t, err, ErrInvalidToken)
}

func TestRefresh_ExpiredToken(t *testing.T) {
	repo := &mockUserRepo{}
	svc := NewAuthService(repo, testJWTSecret)

	// Generate an already-expired refresh token
	expiredToken, err := svc.generateToken("user-123", "user", tokenTypeRefresh, -1*time.Hour)
	require.NoError(t, err)

	_, err = svc.Refresh(context.Background(), expiredToken)

	assert.ErrorIs(t, err, ErrInvalidToken)
}

func parseTestToken(t *testing.T, tokenString string) jwt.MapClaims {
	t.Helper()
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (any, error) {
		return []byte(testJWTSecret), nil
	})
	require.NoError(t, err)
	claims, ok := token.Claims.(jwt.MapClaims)
	require.True(t, ok)
	return claims
}
