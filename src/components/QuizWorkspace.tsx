import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { QuizLesson } from '../data/types';
import { launchCelebrationConfetti } from '../utils/confetti';
import { playErrorSound, playSuccessSound } from '../utils/soundEffects';
import { GoCodeBlock } from './FormattedProse';

interface QuizWorkspaceProps {
  lesson: QuizLesson;
  isCompleted: boolean;
  hasNextLesson: boolean;
  onComplete: (lessonId: string, xp: number) => void;
  onNextLesson: () => void;
}

export function QuizWorkspace({
  lesson,
  isCompleted,
  hasNextLesson,
  onComplete,
  onNextLesson,
}: QuizWorkspaceProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [submitSeq, setSubmitSeq] = useState(0);

  useEffect(() => {
    setSelectedAnswers({});
    setSubmitted(false);
    setSubmitSeq(0);
  }, [lesson.id]);

  const totalQuestions = lesson.questions.length;
  const answeredCount = Object.keys(selectedAnswers).length;
  const correctCount = lesson.questions.filter(
    (q, idx) => selectedAnswers[idx] === q.correctIndex
  ).length;
  const allCorrect = submitted && correctCount === totalQuestions;

  const handleSelect = (qIdx: number, optIdx: number) => {
    if (submitted && allCorrect) return;
    setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optIdx }));
    if (submitted) setSubmitted(false);
  };

  const handleSubmit = () => {
    setSubmitted(true);
    setSubmitSeq((s) => s + 1);
    const correct = lesson.questions.filter(
      (q, idx) => selectedAnswers[idx] === q.correctIndex
    ).length;
    if (correct === totalQuestions) {
      onComplete(lesson.id, lesson.xp);
      launchCelebrationConfetti({ intensity: 'grand' });
      playSuccessSound('grand');
    } else {
      playErrorSound();
    }
  };

  const handleRetry = () => {
    setSelectedAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="mb-8 pb-5 border-b gb-border">
        <div className="flex items-center gap-2 font-mono text-xs gb-muted mb-2 tabular-nums">
          <span className="gb-accent font-semibold">MATERI {String(lesson.number).padStart(2, '0')}</span>
          <span aria-hidden="true">·</span>
          <span>Kuis Interaktif</span>
          <span aria-hidden="true">·</span>
          <span>{lesson.xp} XP</span>
          {isCompleted && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold" style={{ color: 'var(--gb-emerald)' }}>Selesai</span>
            </>
          )}
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold gb-ink text-balance">
          {lesson.title}
        </h1>
        <p className="mt-2 text-[15px] gb-secondary leading-relaxed">
          {lesson.intro}
        </p>
      </div>

      <div className="space-y-6">
        {lesson.questions.map((q, qIdx) => {
          const picked = selectedAnswers[qIdx];
          const isQuestionCorrect = submitted && picked === q.correctIndex;
          const isQuestionWrong = submitted && picked !== undefined && picked !== q.correctIndex;

          return (
            <section
              key={qIdx}
              className="rounded-xl border gb-border gb-surface p-5 sm:p-6"
            >
              <div className="flex items-baseline justify-between gap-4 mb-3">
                <h2 className="text-base font-display font-bold gb-ink">
                  {qIdx + 1}. {q.prompt}
                </h2>
                <span className="font-mono text-xs gb-muted tabular-nums whitespace-nowrap shrink-0">
                  {qIdx + 1}/{totalQuestions}
                </span>
              </div>

              {q.codeSnippet && <GoCodeBlock code={q.codeSnippet} caption="Cuplikan Go" compact />}

              <div className="mt-4 space-y-2.5" role="radiogroup" aria-label={`Pertanyaan ${qIdx + 1}`}>
                {q.options.map((opt, optIdx) => {
                  const isSelected = picked === optIdx;
                  const showCorrect = submitted && optIdx === q.correctIndex;
                  const showWrong = submitted && isSelected && optIdx !== q.correctIndex;

                  let styleClass =
                    'gb-border hover:border-[var(--gb-accent)] gb-subtle gb-ink';
                  let inlineStyle: React.CSSProperties | undefined;
                  if (showCorrect) {
                    styleClass =
                      'border-teal-600 dark:border-teal-400 bg-teal-500/10 text-teal-900 dark:text-teal-200';
                  } else if (showWrong) {
                    styleClass =
                      'border-rose-500 bg-rose-500/10 text-rose-900 dark:text-rose-200';
                  } else if (isSelected) {
                    styleClass = 'gb-ink font-semibold';
                    inlineStyle = {
                      borderColor: 'var(--gb-accent)',
                      backgroundColor: 'var(--gb-accent-soft)',
                    };
                  }

                  return (
                    <button
                      key={optIdx}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      style={inlineStyle}
                      onClick={() => handleSelect(qIdx, optIdx)}
                      className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-colors flex items-center justify-between gap-3 cursor-pointer ${styleClass}`}
                    >
                      <span className="font-mono whitespace-pre-wrap">{opt}</span>
                      {showCorrect && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 dark:text-teal-300 whitespace-nowrap shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                          Benar
                        </span>
                      )}
                      {showWrong && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-700 dark:text-rose-300 whitespace-nowrap shrink-0">
                          <XCircle className="w-4 h-4" />
                          Salah
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {submitted && (isQuestionCorrect || isQuestionWrong) && (
                <div className="mt-4 pt-3 border-t gb-border text-sm gb-secondary">
                  <strong className="font-semibold gb-ink">Penjelasan: </strong>
                  {q.explanation}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Action Footer */}
      <div className="mt-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="text-sm text-slate-600 dark:text-slate-300">
          {!submitted ? (
            <span className="tabular-nums">
              Terjawab: <strong className="text-slate-900 dark:text-white">{answeredCount}</strong> dari {totalQuestions} pertanyaan
            </span>
          ) : allCorrect ? (
            <div
              key={`quiz-pass-${submitSeq}`}
              className="gb-pop-in flex items-center gap-2 text-emerald-700 dark:text-emerald-400 font-medium"
            >
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>Luar biasa! Semua jawaban benar (+{lesson.xp} XP).</span>
            </div>
          ) : (
            <div
              key={`quiz-fail-${submitSeq}`}
              className="gb-shake flex items-center gap-2 text-rose-700 dark:text-rose-400 font-medium"
            >
              <XCircle className="w-5 h-5 shrink-0" />
              <span>
                Benar {correctCount} dari {totalQuestions}. Periksa penjelasan lalu coba lagi.
              </span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {submitted && !allCorrect && (
            <button
              type="button"
              onClick={handleRetry}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Ulangi Kuis</span>
            </button>
          )}

          {!allCorrect ? (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={answeredCount < totalQuestions}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg gb-accent-bg disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Periksa Kuis</span>
            </button>
          ) : hasNextLesson ? (
            <button
              type="button"
              onClick={onNextLesson}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Lanjut Materi Berikutnya</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
