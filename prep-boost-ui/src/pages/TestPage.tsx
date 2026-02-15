import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Question } from '../types';
import { getQuestionsByCategory } from '../services';

function TestPage() {
  const { categoryId } = useParams<{ categoryId: string }>();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const [totalTime, setTotalTime] = useState(0);
  const [animateIn, setAnimateIn] = useState(true);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!categoryId) return;
    getQuestionsByCategory(categoryId)
      .then((q) => {
        setQuestions(q);
        if (q.length > 0) {
          setTimeLeft(q[0].timer_seconds);
          setTotalTime(q[0].timer_seconds);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [categoryId]);

  const handleNext = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const nextIndex = currentIndex + 1;
    if (nextIndex >= questions.length) {
      setFinished(true);
    } else {
      setAnimateIn(false);
      setTimeout(() => {
        setCurrentIndex(nextIndex);
        setSelectedOptionId(null);
        setTimeLeft(questions[nextIndex].timer_seconds);
        setTotalTime(questions[nextIndex].timer_seconds);
        setAnimateIn(true);
      }, 150);
    }
  }, [currentIndex, questions]);

  // Timer countdown
  useEffect(() => {
    if (loading || finished || questions.length === 0 || selectedOptionId) return;

    timerRef.current = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          handleNext();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [currentIndex, loading, finished, questions.length, selectedOptionId, handleNext]);

  function handleSelectOption(optionId: string, isCorrect: boolean) {
    if (selectedOptionId) return;
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setSelectedOptionId(optionId);
    if (isCorrect) {
      setScore((s) => s + 1);
    }
  }

  // Circular timer helpers
  const timerFraction = totalTime > 0 ? timeLeft / totalTime : 1;
  const circumference = 2 * Math.PI * 40;
  const strokeDashoffset = circumference * (1 - timerFraction);
  const timerColor = timeLeft <= 5 ? '#ef4444' : timeLeft <= 10 ? '#f59e0b' : '#6366f1';

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50 flex items-center justify-center">
        <div className="text-center">
          <div className="inline-flex items-center justify-center w-12 h-12 mb-4">
            <svg className="animate-spin h-8 w-8 text-indigo-600" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
          <p className="text-gray-500 font-medium">Loading questions...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50 flex items-center justify-center">
        <div className="text-center max-w-sm">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-red-50 mb-4">
            <svg className="w-7 h-7 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-red-600 font-medium mb-4">{error}</p>
          <button onClick={() => navigate('/practice')} className="text-indigo-600 font-semibold hover:text-indigo-500 transition-colors">
            Back to Categories
          </button>
        </div>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50 flex items-center justify-center">
        <div className="text-center max-w-sm">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-gray-100 mb-4">
            <svg className="w-7 h-7 text-gray-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <p className="text-gray-500 font-medium mb-4">No questions in this category yet.</p>
          <button onClick={() => navigate('/practice')} className="text-indigo-600 font-semibold hover:text-indigo-500 transition-colors">
            Back to Categories
          </button>
        </div>
      </div>
    );
  }

  if (finished) {
    const percentage = Math.round((score / questions.length) * 100);
    const resultColor = percentage >= 80 ? 'text-green-600' : percentage >= 50 ? 'text-amber-600' : 'text-red-600';
    const resultBg = percentage >= 80 ? 'from-green-500 to-emerald-600' : percentage >= 50 ? 'from-amber-500 to-orange-600' : 'from-red-500 to-rose-600';
    const resultMessage = percentage >= 80 ? 'Excellent work!' : percentage >= 50 ? 'Good effort!' : 'Keep practicing!';

    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-cyan-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl border border-gray-100 shadow-xl shadow-gray-200/40 p-10 text-center max-w-md w-full">
          <div className={`inline-flex items-center justify-center w-24 h-24 rounded-full bg-gradient-to-br ${resultBg} mb-6 shadow-lg`}>
            <span className="text-3xl font-extrabold text-white">{percentage}%</span>
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-1">Test Complete!</h2>
          <p className={`text-sm font-semibold ${resultColor} mb-6`}>{resultMessage}</p>
          <div className="flex items-center justify-center gap-8 mb-8">
            <div className="text-center">
              <p className="text-3xl font-extrabold text-gray-900">{score}</p>
              <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mt-1">Correct</p>
            </div>
            <div className="w-px h-10 bg-gray-200" />
            <div className="text-center">
              <p className="text-3xl font-extrabold text-gray-900">{questions.length - score}</p>
              <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mt-1">Wrong</p>
            </div>
            <div className="w-px h-10 bg-gray-200" />
            <div className="text-center">
              <p className="text-3xl font-extrabold text-gray-900">{questions.length}</p>
              <p className="text-xs font-medium text-gray-400 uppercase tracking-wide mt-1">Total</p>
            </div>
          </div>
          <div className="space-y-3">
            <button
              onClick={() => {
                setCurrentIndex(0);
                setSelectedOptionId(null);
                setScore(0);
                setFinished(false);
                setTimeLeft(questions[0].timer_seconds);
                setTotalTime(questions[0].timer_seconds);
                setAnimateIn(true);
              }}
              className="w-full py-3.5 px-4 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-colors"
            >
              Try Again
            </button>
            <button
              onClick={() => navigate('/practice')}
              className="w-full py-3.5 px-4 rounded-xl bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200 transition-colors"
            >
              Back to Categories
            </button>
          </div>
        </div>
      </div>
    );
  }

  const question = questions[currentIndex];
  const progressPercent = ((currentIndex) / questions.length) * 100;
  const isLastQuestion = currentIndex + 1 >= questions.length;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-indigo-50/30">
      {/* Top bar */}
      <nav className="sticky top-0 z-10 border-b border-gray-200/60 bg-white/80 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16">
          <button
            onClick={() => navigate('/practice')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-900 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
            </svg>
            Exit
          </button>

          {/* Question step indicators */}
          <div className="flex items-center gap-1.5">
            {questions.map((_, i) => (
              <div
                key={i}
                className={`h-1.5 rounded-full transition-all duration-500 ease-out ${
                  i < currentIndex
                    ? 'w-1.5 bg-indigo-600'
                    : i === currentIndex
                    ? 'w-6 bg-indigo-600'
                    : 'w-1.5 bg-gray-200'
                }`}
              />
            ))}
          </div>

          {/* Circular timer */}
          <div className="relative w-11 h-11 flex items-center justify-center">
            <svg className="w-11 h-11 -rotate-90" viewBox="0 0 88 88">
              <circle
                cx="44"
                cy="44"
                r="40"
                fill="none"
                stroke="#e5e7eb"
                strokeWidth="4"
              />
              <circle
                cx="44"
                cy="44"
                r="40"
                fill="none"
                stroke={timerColor}
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-all duration-1000 ease-linear"
              />
            </svg>
            <span
              className="absolute text-xs font-bold tabular-nums transition-colors duration-300"
              style={{ color: timerColor }}
            >
              {timeLeft}
            </span>
          </div>
        </div>

        {/* Smooth progress bar */}
        <div className="h-0.5 bg-gray-100">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-700 ease-out"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </nav>

      <main className={`max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10 transition-all duration-300 ease-out ${
        animateIn ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
      }`}>
        {/* Question card — highlighted */}
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl p-8 mb-8 shadow-lg shadow-indigo-200/50">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-white/20 text-white tracking-wide mb-4">
            QUESTION {currentIndex + 1} OF {questions.length}
          </span>
          <h2 className="text-xl font-semibold text-white leading-relaxed">{question.text}</h2>
          {question.image_url && (
            <img
              src={question.image_url}
              alt="Question"
              className="mt-6 rounded-xl max-h-64 object-contain border border-white/20"
            />
          )}
        </div>

        {/* Options as radio list */}
        <div className="space-y-2.5">
          {question.options.map((option) => {
            const isSelected = option.id === selectedOptionId;
            const isAnswered = !!selectedOptionId;
            const isCorrect = option.is_correct;

            let rowClass = 'hover:bg-gray-50';
            let radioClass = 'border-gray-300';
            let labelClass = 'text-gray-900';
            let tagNode: React.ReactNode = null;

            if (isAnswered) {
              if (isCorrect) {
                rowClass = 'bg-green-50';
                radioClass = 'border-green-500 text-green-500';
                labelClass = 'text-green-800';
                tagNode = <span className="ml-2 text-xs font-semibold text-green-600 bg-green-100 px-2 py-0.5 rounded-md">Correct</span>;
              } else if (isSelected) {
                rowClass = 'bg-red-50';
                radioClass = 'border-red-500 text-red-500';
                labelClass = 'text-red-800';
                tagNode = <span className="ml-2 text-xs font-semibold text-red-600 bg-red-100 px-2 py-0.5 rounded-md">Incorrect</span>;
              } else {
                rowClass = 'opacity-50';
                radioClass = 'border-gray-300';
                labelClass = 'text-gray-500';
              }
            } else if (isSelected) {
              rowClass = 'bg-indigo-50';
              radioClass = 'border-indigo-600 text-indigo-600';
            }

            return (
              <label
                key={option.id}
                className={`flex items-start gap-3 p-4 rounded-xl border border-gray-100 cursor-pointer transition-all duration-150 ${rowClass} ${isAnswered ? 'pointer-events-none' : ''}`}
              >
                <input
                  type="radio"
                  name={`question-${question.id}`}
                  checked={isSelected}
                  onChange={() => handleSelectOption(option.id, option.is_correct)}
                  disabled={isAnswered}
                  className={`mt-0.5 h-4 w-4 shrink-0 focus:ring-indigo-500 ${radioClass}`}
                />
                <div className="flex-1">
                  <div className="flex items-center">
                    <span className={`font-medium ${labelClass}`}>{option.text}</span>
                    {tagNode}
                  </div>
                  {isAnswered && option.explanation && (
                    <p className="mt-1.5 text-sm text-gray-500 leading-relaxed">{option.explanation}</p>
                  )}
                </div>
              </label>
            );
          })}
        </div>

        {/* Always-visible navigation */}
        <div className="mt-8 flex items-center gap-3">
          <button
            onClick={handleNext}
            className="flex-1 py-3.5 px-4 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all duration-200 inline-flex items-center justify-center gap-2"
          >
            {isLastQuestion ? 'See Results' : (
              <>
                {selectedOptionId ? 'Next Question' : 'Skip'}
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                </svg>
              </>
            )}
          </button>
        </div>
      </main>
    </div>
  );
}

export default TestPage;
