package service

import "errors"

var (
	ErrEmailAlreadyExists     = errors.New("email already exists")
	ErrInvalidCredentials     = errors.New("invalid credentials")
	ErrInvalidToken           = errors.New("invalid token")
	ErrCategoryNameRequired   = errors.New("category name is required")
	ErrCategoryNotFound       = errors.New("category not found")
	ErrParentCategoryNotFound = errors.New("parent category not found")
	ErrTooFewOptions          = errors.New("at least two options are required")
	ErrNoCorrectOption        = errors.New("exactly one correct option is required")
	ErrMultipleCorrectOptions = errors.New("only one correct option is allowed")
	ErrInvalidTimerSeconds    = errors.New("timer_seconds must be greater than zero")
)
