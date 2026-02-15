import React, { useState, useEffect, FormEvent } from 'react';
import { Category, Question, CreateOptionRequest, CreateQuestionRequest } from '../types';
import { getCategories, getQuestionsByCategory, createQuestion } from '../services/adminService';

const emptyOption = (): CreateOptionRequest => ({
  text: '',
  is_correct: false,
  explanation: '',
  sort_order: 0,
});

function QuestionsPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingQuestions, setLoadingQuestions] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Form state
  const [categoryId, setCategoryId] = useState('');
  const [text, setText] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [timerSeconds, setTimerSeconds] = useState(30);
  const [options, setOptions] = useState<CreateOptionRequest[]>([
    { ...emptyOption(), sort_order: 1 },
    { ...emptyOption(), sort_order: 2 },
  ]);

  // Filter state
  const [filterCategoryId, setFilterCategoryId] = useState('');

  useEffect(() => {
    async function fetchCategories() {
      try {
        const data = await getCategories();
        setCategories(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoadingCategories(false);
      }
    }
    fetchCategories();
  }, []);

  useEffect(() => {
    if (!filterCategoryId) {
      setQuestions([]);
      return;
    }
    async function fetchQuestions() {
      setLoadingQuestions(true);
      try {
        const data = await getQuestionsByCategory(filterCategoryId);
        setQuestions(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoadingQuestions(false);
      }
    }
    fetchQuestions();
  }, [filterCategoryId]);

  function addOption() {
    setOptions([...options, { ...emptyOption(), sort_order: options.length + 1 }]);
  }

  function removeOption(index: number) {
    if (options.length <= 2) return;
    const updated = options.filter((_, i) => i !== index).map((opt, i) => ({ ...opt, sort_order: i + 1 }));
    setOptions(updated);
  }

  function updateOption(index: number, field: keyof CreateOptionRequest, value: string | boolean | number) {
    const updated = options.map((opt, i) => (i === index ? { ...opt, [field]: value } : opt));
    setOptions(updated);
  }

  function setCorrectOption(index: number) {
    const updated = options.map((opt, i) => ({ ...opt, is_correct: i === index }));
    setOptions(updated);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!options.some((o) => o.is_correct)) {
      setError('Please select a correct option.');
      return;
    }

    setSubmitting(true);
    try {
      const request: CreateQuestionRequest = {
        category_id: categoryId,
        text,
        timer_seconds: timerSeconds,
        options: options.map((o) => ({
          text: o.text,
          is_correct: o.is_correct,
          explanation: o.explanation || undefined,
          sort_order: o.sort_order,
        })),
      };
      if (imageUrl) {
        request.image_url = imageUrl;
      }
      await createQuestion(request);
      setSuccess('Question created successfully.');
      setText('');
      setImageUrl('');
      setTimerSeconds(30);
      setOptions([
        { ...emptyOption(), sort_order: 1 },
        { ...emptyOption(), sort_order: 2 },
      ]);
      // Refresh list if viewing same category
      if (filterCategoryId === categoryId) {
        const data = await getQuestionsByCategory(filterCategoryId);
        setQuestions(data);
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Questions</h1>

      {/* Add Question Form */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Add Question</h2>

        {error && (
          <div role="alert" className="mb-4 flex items-center gap-3 p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 flex items-center gap-3 p-4 bg-green-50 border border-green-200 text-green-700 rounded-xl text-sm">
            <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
            {success}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="categoryId" className="block text-sm font-semibold text-gray-700 mb-1.5">
                Category
              </label>
              <select
                id="categoryId"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                required
                className="block w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:bg-white transition-colors"
              >
                <option value="">Select category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>{cat.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="timerSeconds" className="block text-sm font-semibold text-gray-700 mb-1.5">
                Timer (seconds)
              </label>
              <input
                id="timerSeconds"
                type="number"
                min={5}
                max={300}
                value={timerSeconds}
                onChange={(e) => setTimerSeconds(Number(e.target.value))}
                required
                className="block w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:bg-white transition-colors"
              />
            </div>
          </div>

          <div>
            <label htmlFor="text" className="block text-sm font-semibold text-gray-700 mb-1.5">
              Question Text
            </label>
            <textarea
              id="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              required
              rows={3}
              placeholder="Enter the question text..."
              className="block w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:bg-white transition-colors"
            />
          </div>

          <div>
            <label htmlFor="imageUrl" className="block text-sm font-semibold text-gray-700 mb-1.5">
              Image URL (optional)
            </label>
            <input
              id="imageUrl"
              type="url"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              placeholder="https://example.com/image.png"
              className="block w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:bg-white transition-colors"
            />
          </div>

          {/* Options */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-semibold text-gray-700">Options</label>
              <button
                type="button"
                onClick={addOption}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-500 transition-colors"
              >
                + Add Option
              </button>
            </div>
            <div className="space-y-3">
              {options.map((option, index) => (
                <div key={index} className="flex items-start gap-3 p-4 bg-gray-50 rounded-xl border border-gray-200">
                  <input
                    type="radio"
                    name="correctOption"
                    checked={option.is_correct}
                    onChange={() => setCorrectOption(index)}
                    className="mt-1.5 h-4 w-4 text-indigo-600 focus:ring-indigo-500"
                    title="Mark as correct"
                  />
                  <div className="flex-1 space-y-2">
                    <input
                      type="text"
                      value={option.text}
                      onChange={(e) => updateOption(index, 'text', e.target.value)}
                      required
                      placeholder={`Option ${index + 1}`}
                      className="block w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
                    />
                    <input
                      type="text"
                      value={option.explanation || ''}
                      onChange={(e) => updateOption(index, 'explanation', e.target.value)}
                      placeholder="Explanation (optional)"
                      className="block w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-colors"
                    />
                  </div>
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => removeOption(index)}
                      className="mt-1 text-gray-400 hover:text-red-500 transition-colors"
                      title="Remove option"
                    >
                      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || loadingCategories}
            className="px-6 py-2.5 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {submitting ? 'Creating...' : 'Create Question'}
          </button>
        </form>
      </div>

      {/* Questions List */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">Questions</h2>
          <div className="w-64">
            <select
              value={filterCategoryId}
              onChange={(e) => setFilterCategoryId(e.target.value)}
              className="block w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent focus:bg-white transition-colors"
            >
              <option value="">Filter by category</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </div>
        </div>

        {!filterCategoryId ? (
          <p className="text-gray-500 text-sm">Select a category to view questions.</p>
        ) : loadingQuestions ? (
          <p className="text-gray-500 text-sm">Loading questions...</p>
        ) : questions.length === 0 ? (
          <p className="text-gray-500 text-sm">No questions in this category.</p>
        ) : (
          <div className="space-y-4">
            {questions.map((q) => (
              <div key={q.id} className="p-4 bg-gray-50 rounded-xl border border-gray-200">
                <p className="text-sm font-medium text-gray-900 mb-2">{q.text}</p>
                {q.image_url && (
                  <p className="text-xs text-gray-500 mb-2">Image: {q.image_url}</p>
                )}
                <p className="text-xs text-gray-500 mb-3">Timer: {q.timer_seconds}s</p>
                <div className="space-y-1">
                  {q.options.map((opt) => (
                    <div
                      key={opt.id}
                      className={`text-xs px-3 py-1.5 rounded-lg ${
                        opt.is_correct
                          ? 'bg-green-50 text-green-700 border border-green-200'
                          : 'bg-white text-gray-600 border border-gray-100'
                      }`}
                    >
                      {opt.text}
                      {opt.explanation && (
                        <span className="ml-2 text-gray-400">— {opt.explanation}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default QuestionsPage;
