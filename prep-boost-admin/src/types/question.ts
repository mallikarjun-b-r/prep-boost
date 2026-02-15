export interface Category {
  id: string;
  name: string;
  parent_id?: string;
  created_at: string;
  updated_at: string;
}

export interface Option {
  id: string;
  question_id: string;
  text: string;
  is_correct: boolean;
  explanation?: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface Question {
  id: string;
  category_id: string;
  text: string;
  image_url?: string;
  timer_seconds: number;
  created_by: string;
  options: Option[];
  created_at: string;
  updated_at: string;
}

export interface CreateCategoryRequest {
  name: string;
  parent_id?: string;
}

export interface CreateOptionRequest {
  text: string;
  is_correct: boolean;
  explanation?: string;
  sort_order: number;
}

export interface CreateQuestionRequest {
  category_id: string;
  text: string;
  image_url?: string;
  timer_seconds: number;
  options: CreateOptionRequest[];
}
