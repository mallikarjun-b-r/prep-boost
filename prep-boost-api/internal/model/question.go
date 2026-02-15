package model

import "time"

type Category struct {
	ID        string    `json:"id"`
	Name      string    `json:"name"`
	ParentID  *string   `json:"parent_id,omitempty"`
	CreatedAt time.Time `json:"created_at"`
	UpdatedAt time.Time `json:"updated_at"`
}

type Question struct {
	ID           string    `json:"id"`
	CategoryID   string    `json:"category_id"`
	Text         string    `json:"text"`
	ImageURL     *string   `json:"image_url,omitempty"`
	TimerSeconds int       `json:"timer_seconds"`
	CreatedBy    string    `json:"created_by"`
	CreatedAt    time.Time `json:"created_at"`
	UpdatedAt    time.Time `json:"updated_at"`
	Options      []Option  `json:"options"`
}

type Option struct {
	ID          string    `json:"id"`
	QuestionID  string    `json:"question_id"`
	Text        string    `json:"text"`
	IsCorrect   bool      `json:"is_correct"`
	Explanation *string   `json:"explanation,omitempty"`
	SortOrder   int       `json:"sort_order"`
	CreatedAt   time.Time `json:"created_at"`
	UpdatedAt   time.Time `json:"updated_at"`
}
