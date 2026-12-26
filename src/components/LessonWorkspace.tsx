import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Eye,
  Lightbulb,
  List,
  Moon,
  Play,
  Sun,
  Terminal,
  X,
  XCircle,
} from 'lucide-react';
import {
  ALL_LESSONS,
  CURRICULUM_CHAPTERS,
  getChapterForLesson,
  getNextLesson,
  getPrevLesson,
} from '../data/curriculum';
import { CodingLesson, Lesson } from '../data/types';
import { evaluateLessonCode, LessonEvaluationResult } from '../engine/evaluator';
import { GoRunResult, runGoCode } from '../engine/interpreter';
import { calculateLevel, SavedCodeEntry } from '../utils/progressStore';
import { launchCelebrationConfetti } from '../utils/confetti';
import { playErrorSound, playSuccessSound } from '../utils/soundEffects';
import { extractImportedPackages } from '../utils/goAutocomplete';
import { getGoErrorHint } from '../utils/goDiagnostics';
import { computeOutputDiff } from '../utils/outputDiff';
import { FormattedProse, GoCodeBlock } from './FormattedProse';
import { GoCodeEditor } from './GoCodeEditor';
import { QuizWorkspace } from './QuizWorkspace';

interface LessonWorkspaceProps {
  lesson: Lesson;
  completedLessonIds: string[];
  xp: number;
  savedCode: Record<string, SavedCodeEntry>;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectLesson: (lessonId: string) => void;
  onCodeChange: (lessonId: string, code: string) => void;
  onCompleteLesson: (lessonId: string, xpReward: number) => void;
}

export function LessonWorkspace({
  lesson,
  completedLessonIds,
  xp,
  savedCode,
  theme,
  onToggleTheme,
  onSelectLesson,
  onCodeChange,
  onCompleteLesson,
}: LessonWorkspaceProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<'materi' | 'editor' | 'tes'>('materi');
  const [consoleTab, setConsoleTab] = useState<'tests' | 'output'>('tests');
  const [revealedHints, setRevealedHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [customStdin, setCustomStdin] = useState('');
  const [runResult, setRunResult] = useState<GoRunResult | null>(null);
  const [evalResult, setEvalResult] = useState<LessonEvaluationResult | null>(null);
  const [editorErrorLine, setEditorErrorLine] = useState<number | null>(null);
  const [justEarnedXp, setJustEarnedXp] = useState<number>(0);
  const [feedbackSeq, setFeedbackSeq] = useState<number>(0);

  const chapter = getChapterForLesson(lesson.id);
  const prevLesson = getPrevLesson(lesson.id);
  const nextLesson = getNextLesson(lesson.id);
  const isCompleted = completedLessonIds.includes(lesson.id);
  const { level } = calculateLevel(xp);

  const codingLesson: CodingLesson | null = lesson.kind !== 'quiz' ? lesson : null;
  const currentCode = codingLesson
    ? savedCode[codingLesson.id]?.code ?? codingLesson.starterCode
    : '';

  useEffect(() => {
    setRevealedHints(0);
    setShowSolution(false);
    setRunResult(null);
    setEvalResult(null);
    setEditorErrorLine(null);
    setJustEarnedXp(0);
    setFeedbackSeq(0);
    setConsoleTab('tests');
    setMobilePane('materi');
    setCustomStdin(lesson.kind !== 'quiz' ? lesson.defaultStdin ?? '' : '');
  }, [lesson.id, lesson.kind]);

  const handleRunFree = () => {
    if (!codingLesson) return;
    const res = runGoCode(currentCode, customStdin);
    setRunResult(res);
    setEditorErrorLine(res.errorMeta?.line ?? null);
    setConsoleTab('output');
    setMobilePane('tes');
  };

  const handleCheckAnswer = () => {
    if (!codingLesson) return;
    const evaluation = evaluateLessonCode(currentCode, codingLesson.testCases);
    setEvalResult(evaluation);
    const firstErrLine = evaluation.results.find((r) => !r.passed && r.errorMeta?.line)?.errorMeta?.line ?? null;
    setEditorErrorLine(firstErrLine);
    setConsoleTab('tests');
    setMobilePane('tes');
    setFeedbackSeq((s) => s + 1);
    if (evaluation.allPassed) {
      const wasCompleted = completedLessonIds.includes(codingLesson.id);
      onCompleteLesson(codingLesson.id, codingLesson.xp);
      setJustEarnedXp(wasCompleted ? 0 : codingLesson.xp);
      const intensity = codingLesson.kind === 'challenge' || !nextLesson ? 'grand' : 'normal';
      launchCelebrationConfetti({ intensity });
      playSuccessSound(intensity);
    } else {
      playErrorSound();
    }
  };

  const handleResetCode = () => {
    if (!codingLesson) return;
    onCodeChange(codingLesson.id, codingLesson.starterCode);
    setEvalResult(null);
    setRunResult(null);
    setEditorErrorLine(null);
  };

  const handleApplySolution = () => {
    if (!codingLesson) return;
    onCodeChange(codingLesson.id, codingLesson.solutionCode);
    setEditorErrorLine(null);
    setMobilePane('editor');
  };

  return (
    <div className="flex flex-col h-[calc(100vh-57px)] min-h-[600px] gb-canvas">
      {/* Secondary Workspace Toolbar */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-2 border-b gb-border gb-surface shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka daftar semua materi"
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border gb-border gb-surface gb-ink hover:bg-[var(--gb-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <List className="w-3.5 h-3.5 gb-accent" />
            <span>Daftar Materi</span>
          </button>

          <div className="hidden md:flex items-center gap-2 text-xs font-mono gb-muted truncate">
            <span className="font-semibold gb-accent shrink-0">
              BAB {String(chapter?.number ?? 1).padStart(2, '0')}
            </span>
            <span aria-hidden="true">/</span>
            <span className="font-sans font-medium gb-ink truncate">
              {chapter?.title}
            </span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums whitespace-nowrap">
              {lesson.number}/{ALL_LESSONS.length}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-xs font-mono gb-muted tabular-nums whitespace-nowrap">
            <span>Lv.{level}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold gb-ink">{xp} XP</span>
            <span aria-hidden="true">·</span>
            <span>{completedLessonIds.length}/{ALL_LESSONS.length} selesai</span>
          </div>

          <div className="flex items-center gap-1 border-l gb-border pl-3">
            <button
              type="button"
              onClick={() => prevLesson && onSelectLesson(prevLesson.id)}
              disabled={!prevLesson}
              aria-label="Materi sebelumnya"
              className="p-1.5 rounded-md gb-secondary hover:bg-[var(--gb-subtle)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => nextLesson && onSelectLesson(nextLesson.id)}
              disabled={!nextLesson}
              aria-label="Materi berikutnya"
              className="p-1.5 rounded-md gb-secondary hover:bg-[var(--gb-subtle)] disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Segmented Bar (< lg) */}
      {lesson.kind !== 'quiz' && (
        <div
          role="tablist"
          aria-label="Bagian ruang belajar"
          className="lg:hidden grid grid-cols-3 border-b gb-border gb-surface px-3 py-1.5 gap-1.5 shrink-0"
        >
          {(
            [
              { id: 'materi', label: 'Materi' },
              { id: 'editor', label: 'Editor' },
              {
                id: 'tes',
                label: evalResult
                  ? `Tes (${evalResult.passedCount}/${evalResult.totalCount})`
                  : `Hasil Tes`,
              },
            ] as const
          ).map((seg) => {
            const active = mobilePane === seg.id;
            return (
              <button
                key={seg.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobilePane(seg.id)}
                className={`py-1.5 px-2 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap truncate ${
                  active
                    ? 'gb-accent-bg'
                    : 'gb-subtle gb-secondary hover:text-[var(--gb-ink)]'
                }`}
              >
                {seg.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Main Content Area: Quiz vs Split Coding Workspace */}
      {lesson.kind === 'quiz' ? (
        <div className="flex-1 overflow-y-auto">
          <QuizWorkspace
            lesson={lesson}
            isCompleted={isCompleted}
            hasNextLesson={Boolean(nextLesson)}
            onComplete={onCompleteLesson}
            onNextLesson={() => nextLesson && onSelectLesson(nextLesson.id)}
          />
        </div>
      ) : (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
          {/* Left Pane: Editorial Reading Pane */}
          <div
            className={`${
              mobilePane === 'materi' ? 'block' : 'hidden'
            } lg:block lg:col-span-5 min-w-0 h-full overflow-y-auto lg:border-r gb-border gb-surface p-5 sm:p-7 space-y-6`}
          >
            {/* Header */}
            <div>
              <div className="flex items-center flex-wrap gap-2 font-mono text-xs gb-muted mb-2 tabular-nums">
                <span className="gb-accent font-semibold">MATERI {String(lesson.number).padStart(2, '0')}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.kind === 'challenge' ? 'Tantangan Bab' : 'Latihan Kode'}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.xp} XP</span>
                <span aria-hidden="true">·</span>
                <span>~{lesson.estimatedMinutes} menit</span>
                {isCompleted && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--gb-emerald)' }}>
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Selesai
                    </span>
                  </>
                )}
              </div>
              <h1 className="text-2xl font-display font-bold gb-ink text-balance">
                {lesson.title}
              </h1>
            </div>

            {/* Concept Explanation Sections */}
            <div className="space-y-5">
              {codingLesson!.sections.map((sec, idx) => (
                <section key={idx} className="space-y-2.5">
                  {sec.heading && (
                    <h2 className="text-base font-display font-bold gb-ink">
                      {sec.heading}
                    </h2>
                  )}
                  <FormattedProse text={sec.body} />
                  {sec.codeExample && (
                    <GoCodeBlock code={sec.codeExample} caption={sec.codeCaption} />
                  )}
                </section>
              ))}
            </div>

            {/* Task Instructions (Clean hairline section instead of heavy card) */}
            <section className="pt-5 border-t gb-border space-y-3">
              <div className="flex items-center gap-2 gb-ink">
                <Code2 className="w-4 h-4 gb-accent shrink-0" />
                <h2 className="text-base font-display font-bold">Tugas: {codingLesson!.taskTitle}</h2>
              </div>
              <ol className="space-y-2.5 text-sm gb-secondary">
                {codingLesson!.taskSteps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="font-mono text-xs font-bold gb-accent mt-1 tabular-nums shrink-0">
                      {idx + 1}.
                    </span>
                    <div className="flex-1 min-w-0">
                      <FormattedProse text={step} />
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Unlimited Hints & Solution Controls */}
            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setRevealedHints((h) => Math.min(codingLesson!.hints.length, h + 1))
                  }
                  disabled={revealedHints >= codingLesson!.hints.length}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border gb-border gb-surface gb-ink hover:bg-[var(--gb-subtle)] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5" style={{ color: 'var(--gb-amber)' }} />
                  <span>
                    {revealedHints === 0
                      ? 'Lihat Petunjuk'
                      : revealedHints < codingLesson!.hints.length
                        ? `Petunjuk Berikutnya (${revealedHints}/${codingLesson!.hints.length})`
                        : `Semua Petunjuk Terbuka (${revealedHints}/${codingLesson!.hints.length})`}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowSolution((s) => !s)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border gb-border gb-surface gb-ink hover:bg-[var(--gb-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 gb-accent" />
                  <span>{showSolution ? 'Sembunyikan Solusi' : 'Lihat Solusi'}</span>
                  {showSolution ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>

              {revealedHints > 0 && (
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/8 p-4 space-y-2.5">
                  <div className="text-xs font-semibold" style={{ color: 'var(--gb-amber)' }}>
                    Petunjuk
                  </div>
                  <ol className="space-y-2 text-sm gb-secondary">
                    {codingLesson!.hints.slice(0, revealedHints).map((hint, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                        <span className="font-mono text-xs font-semibold mt-1 tabular-nums shrink-0" style={{ color: 'var(--gb-amber)' }}>
                          {idx + 1}.
                        </span>
                        <div className="flex-1 min-w-0">
                          <FormattedProse text={hint} />
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {showSolution && (
                <div className="rounded-xl border gb-border gb-subtle p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold gb-ink">
                      Referensi Solusi
                    </span>
                    <button
                      type="button"
                      onClick={handleApplySolution}
                      className="px-3 py-1 text-xs font-semibold rounded-md gb-accent-bg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Terapkan ke Editor
                    </button>
                  </div>
                  <GoCodeBlock code={codingLesson!.solutionCode} caption="solusi.go" compact />
                </div>
              )}
            </div>
          </div>

          {/* Right Pane: Code Editor + Action Bar + Console / Tests */}
          <div
            className={`${
              mobilePane === 'materi' ? 'hidden' : 'flex'
            } lg:flex lg:col-span-7 min-w-0 h-full flex-col min-h-0 p-3 sm:p-4 gap-3 gb-subtle`}
          >
            {/* Editor + Action Bar Wrapper */}
            <div
              className={`${
                mobilePane === 'editor' ? 'flex' : 'hidden'
              } lg:flex flex-col flex-1 min-h-0 gap-3`}
            >
              {/* Code Editor */}
              <GoCodeEditor
                value={currentCode}
                onChange={(next) => {
                  setEditorErrorLine(null);
                  onCodeChange(codingLesson!.id, next);
                }}
                onReset={handleResetCode}
                onShortcutRun={handleCheckAnswer}
                errorLine={editorErrorLine}
                minHeightClass="min-h-[260px] lg:min-h-[160px]"
                autocompleteContext={{
                  chapterNumber: chapter?.number,
                  allowedPackages: extractImportedPackages(
                    `${codingLesson!.starterCode}\n${codingLesson!.solutionCode}`,
                  ),
                  scopeLabel: chapter ? `Bab ${chapter.number} · ${chapter.title}` : undefined,
                }}
              />

              {/* Primary Action Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
                <div className="hidden sm:block text-xs gb-muted">
                  Pintasan: <kbd className="font-mono px-1.5 py-0.5 rounded gb-surface border gb-border gb-ink">Ctrl</kbd> + <kbd className="font-mono px-1.5 py-0.5 rounded gb-surface border gb-border gb-ink">Enter</kbd> untuk periksa jawaban
                </div>

                <div className="flex items-center gap-2.5 shrink-0 ml-auto">
                  <button
                    type="button"
                    onClick={handleRunFree}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border gb-border gb-surface gb-ink hover:opacity-85 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="w-4 h-4 gb-accent" />
                    <span>Jalankan</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCheckAnswer}
                    className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg gb-accent-bg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Periksa Jawaban</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Console & Test Results Panel */}
            <div
              className={`${
                mobilePane === 'tes' ? 'flex flex-1 min-h-0' : 'hidden'
              } lg:flex lg:flex-none lg:h-[225px] xl:h-[265px] shrink-0 flex-col rounded-xl border gb-border gb-surface overflow-hidden`}
            >
              {/* Tabs */}
              <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b gb-border gb-subtle shrink-0">
                <div className="flex items-center gap-3 sm:gap-4 min-w-0" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={consoleTab === 'tests'}
                    onClick={() => setConsoleTab('tests')}
                    style={consoleTab === 'tests' ? { borderBottomColor: 'var(--gb-accent)' } : undefined}
                    className={`pb-1 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      consoleTab === 'tests'
                        ? 'gb-ink font-semibold'
                        : 'border-transparent gb-muted hover:text-[var(--gb-ink)]'
                    }`}
                  >
                    Hasil Tes ({codingLesson!.testCases.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={consoleTab === 'output'}
                    onClick={() => setConsoleTab('output')}
                    style={consoleTab === 'output' ? { borderBottomColor: 'var(--gb-accent)' } : undefined}
                    className={`pb-1 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      consoleTab === 'output'
                        ? 'gb-ink font-semibold'
                        : 'border-transparent gb-muted hover:text-[var(--gb-ink)]'
                    }`}
                  >
                    Output<span className="hidden sm:inline"> & Input (Stdin)</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {evalResult && consoleTab === 'tests' && (
                    <div
                      className={`flex items-center gap-1 text-xs font-semibold tabular-nums whitespace-nowrap ${
                        evalResult.allPassed
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {evalResult.allPassed ? (
                        <CheckCircle2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                      )}
                      <span>
                        {evalResult.passedCount}/{evalResult.totalCount}
                        <span className="hidden sm:inline"> Tes Lulus</span>
                      </span>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setMobilePane('editor')}
                    className="lg:hidden px-2.5 py-1 text-[11px] font-medium rounded-md border gb-border gb-surface gb-ink whitespace-nowrap cursor-pointer"
                  >
                    Ke Editor
                  </button>
                </div>
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto p-4">
                {consoleTab === 'tests' ? (
                  !evalResult ? (
                    <div className="space-y-3">
                      <p className="text-xs gb-muted">
                        Klik <strong className="gb-ink">Periksa Jawaban</strong> untuk menjalankan semua kasus uji otomatis berikut:
                      </p>
                      <div className="space-y-2">
                        {codingLesson!.testCases.map((tc, i) => (
                          <div
                            key={tc.id}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border gb-border gb-subtle text-xs"
                          >
                            <span className="font-medium gb-ink">
                              Kasus {i + 1}: {tc.label}
                            </span>
                            <span className="gb-muted whitespace-nowrap">Belum diuji</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {evalResult.allPassed ? (
                        <div
                          key={`pass-${feedbackSeq}`}
                          className="gb-pop-in flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/80 dark:bg-emerald-950/30"
                        >
                          <div className="flex items-center gap-2.5 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                            <CheckCircle2 className="w-5 h-5 shrink-0" />
                            <span>
                              Semua tes lulus!{' '}
                              {justEarnedXp > 0 ? `+${justEarnedXp} XP diperoleh.` : 'Materi selesai dikerjakan.'}
                            </span>
                          </div>
                          {nextLesson && (
                            <button
                              type="button"
                              onClick={() => onSelectLesson(nextLesson.id)}
                              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <span>Lanjut: {nextLesson.title}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      ) : (
                        <div
                          key={`fail-${feedbackSeq}`}
                          className="gb-shake flex items-center gap-2.5 p-3 rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50/80 dark:bg-rose-950/30 text-xs sm:text-sm font-semibold text-rose-800 dark:text-rose-300"
                        >
                          <XCircle className="w-4 h-4 shrink-0" />
                          <span>
                            Belum semua tes lulus ({evalResult.passedCount}/{evalResult.totalCount}). Periksa detail di bawah lalu coba lagi!
                          </span>
                        </div>
                      )}

                      {evalResult.results.map((r, i) => {
                        const diff = !r.error && !r.passed ? computeOutputDiff(r.expectedOutput, r.actualOutput) : null;
                        const errHint =
                          r.error && r.errorCode
                            ? getGoErrorHint({
                                error: r.error,
                                errorCode: r.errorCode,
                                errorMeta: r.errorMeta,
                              })
                            : null;
                        return (
                          <div
                            key={r.id}
                            className={`rounded-lg border p-3.5 space-y-2 text-xs ${
                              r.passed
                                ? 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                                : 'border-rose-200 dark:border-rose-900/70 bg-rose-50/40 dark:bg-rose-950/20'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold gb-ink">
                                Kasus {i + 1}: {r.label}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 font-semibold whitespace-nowrap ${
                                  r.passed
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-rose-700 dark:text-rose-400'
                                }`}
                              >
                                {r.passed ? (
                                  <>
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    LULUS
                                  </>
                                ) : (
                                  <>
                                    <XCircle className="w-3.5 h-3.5" />
                                    GAGAL
                                  </>
                                )}
                              </span>
                            </div>

                            {r.stdin && (
                              <div className="gb-muted font-mono">
                                Input: <span className="gb-ink">{r.stdin}</span>
                              </div>
                            )}

                            {r.error ? (
                              <div className="space-y-2">
                                <pre className="font-mono text-rose-700 dark:text-rose-300 whitespace-pre-wrap break-words gb-surface p-2.5 rounded border border-rose-200/70 dark:border-rose-900/60">
                                  {r.error}
                                </pre>
                                {errHint && (
                                  <div className="rounded-md border border-amber-500/35 bg-amber-500/10 p-2.5 text-[11px] gb-secondary space-y-1">
                                    <div className="font-semibold" style={{ color: 'var(--gb-amber)' }}>
                                      Saran Perbaikan: {errHint.title}
                                    </div>
                                    <p className="leading-relaxed">{errHint.suggestion}</p>
                                    {errHint.example && (
                                      <pre className="mt-1 p-1.5 rounded bg-slate-950 border border-slate-800 font-mono text-[11px] text-sky-300 overflow-x-auto">
                                        {errHint.example}
                                      </pre>
                                    )}
                                  </div>
                                )}
                              </div>
                            ) : !r.passed && diff ? (
                              <div className="space-y-2 pt-1">
                                {diff.hint && (
                                  <div className="text-[11px] font-medium px-2.5 py-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 gb-ink">
                                    {diff.hint}
                                  </div>
                                )}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-medium gb-muted mb-1">
                                      Output Diharapkan
                                    </div>
                                    <pre className="font-mono p-2 rounded gb-surface border gb-border gb-ink whitespace-pre-wrap break-words">
                                      {diff.lines.map((line) => (
                                        <div key={`exp-${line.lineNumber}`}>
                                          {line.missingExpected ? (
                                            <span className="gb-muted italic">(tidak ada baris {line.lineNumber})</span>
                                          ) : (
                                            line.expectedSegments.map((seg, sIdx) => (
                                              <span
                                                key={sIdx}
                                                className={
                                                  seg.changed
                                                    ? 'bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 rounded-[2px] px-0.5'
                                                    : undefined
                                                }
                                              >
                                                {seg.text}
                                              </span>
                                            ))
                                          )}
                                        </div>
                                      ))}
                                    </pre>
                                  </div>
                                  <div className="min-w-0">
                                    <div className="text-[11px] font-medium gb-muted mb-1">
                                      Output Kamu
                                    </div>
                                    <pre className="font-mono p-2 rounded gb-surface border border-rose-300/70 dark:border-rose-900/60 gb-ink whitespace-pre-wrap break-words">
                                      {r.actualOutput ? (
                                        diff.lines.map((line) => (
                                          <div key={`act-${line.lineNumber}`}>
                                            {line.missingActual ? (
                                              <span className="text-rose-500/80 italic">(baris {line.lineNumber} kosong)</span>
                                            ) : (
                                              line.actualSegments.map((seg, sIdx) => (
                                                <span
                                                  key={sIdx}
                                                  className={
                                                    seg.changed
                                                      ? 'bg-rose-500/20 text-rose-900 dark:text-rose-200 rounded-[2px] px-0.5'
                                                      : undefined
                                                  }
                                                >
                                                  {seg.text}
                                                </span>
                                              ))
                                            )}
                                          </div>
                                        ))
                                      ) : (
                                        <span className="gb-muted">(kosong)</span>
                                      )}
                                    </pre>
                                  </div>
                                </div>
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 h-full">
                    <div className="md:col-span-4 min-w-0 flex flex-col">
                      <label
                        htmlFor="lesson-stdin"
                        className="text-xs font-medium gb-secondary mb-1.5"
                      >
                        Input (Stdin) Opsional
                      </label>
                      <textarea
                        id="lesson-stdin"
                        value={customStdin}
                        onChange={(e) => setCustomStdin(e.target.value)}
                        placeholder="Contoh: Siti 20"
                        className="flex-1 min-h-[100px] w-full rounded-lg border gb-border gb-subtle p-2.5 font-mono text-xs gb-ink focus:outline-none focus:border-[var(--gb-accent)] resize-none"
                      />
                    </div>
                    <div className="md:col-span-8 min-w-0 flex flex-col">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium gb-secondary">
                          <Terminal className="w-3.5 h-3.5" />
                          Output Program
                        </span>
                        {runResult && (
                          <span className="text-[11px] gb-muted tabular-nums">
                            {runResult.executionMs} ms
                          </span>
                        )}
                      </div>
                      <div className="gb-code-scroll flex-1 min-h-[100px] rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs leading-5 overflow-auto whitespace-pre-wrap break-words">
                        {!runResult ? (
                          <span className="text-slate-500">
                            Klik &ldquo;Jalankan&rdquo; untuk melihat output program di sini.
                          </span>
                        ) : runResult.error ? (
                          <div className="space-y-2.5">
                            <div className="text-rose-400">{runResult.error}</div>
                            {(() => {
                              const hint = getGoErrorHint({
                                error: runResult.error,
                                errorCode: runResult.errorCode,
                                errorMeta: runResult.errorMeta,
                              });
                              return (
                                <div className="rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 font-sans text-[11px] text-amber-200 space-y-1">
                                  <div className="font-semibold text-amber-300">
                                    Saran Perbaikan: {hint.title}
                                  </div>
                                  <p className="text-amber-100/90 leading-relaxed">{hint.suggestion}</p>
                                  {hint.example && (
                                    <pre className="mt-1 p-1.5 rounded bg-slate-950/80 border border-slate-800 font-mono text-[11px] text-sky-300 overflow-x-auto">
                                      {hint.example}
                                    </pre>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        ) : runResult.stdout ? (
                          <span className="text-emerald-300">{runResult.stdout}</span>
                        ) : (
                          <span className="text-slate-500">(Program selesai tanpa output)</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Slide-Over Curriculum Drawer (Quick Jump Between Any of the 32 Lessons) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex"
          role="dialog"
          aria-modal="true"
          aria-label="Daftar materi kursus Go"
        >
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-[1px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-full max-w-sm gb-surface h-full flex flex-col border-r gb-border shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b gb-border">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 gb-accent" />
                <h2 className="text-base font-display font-bold gb-ink">
                  Daftar Materi ({ALL_LESSONS.length})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup daftar materi"
                className="p-1.5 rounded-md gb-muted hover:bg-[var(--gb-subtle)] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {CURRICULUM_CHAPTERS.map((chap) => (
                <div key={chap.id}>
                  <div className="text-xs font-semibold gb-muted px-2 mb-2">
                    Bab {chap.number}. {chap.title}
                  </div>
                  <div className="space-y-1">
                    {chap.lessons.map((item) => {
                      const done = completedLessonIds.includes(item.id);
                      const active = item.id === lesson.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            onSelectLesson(item.id);
                            setDrawerOpen(false);
                          }}
                          style={
                            active
                              ? {
                                  backgroundColor: 'var(--gb-accent-soft)',
                                  color: 'var(--gb-accent)',
                                }
                              : undefined
                          }
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'font-semibold'
                              : 'gb-secondary hover:bg-[var(--gb-subtle)] hover:text-[var(--gb-ink)]'
                          }`}
                        >
                          <span className="truncate">
                            <span className="tabular-nums text-xs gb-muted mr-2">
                              {String(item.number).padStart(2, '0')}
                            </span>
                            {item.title}
                          </span>
                          {done && (
                            <CheckCircle2
                              className="w-4 h-4 shrink-0"
                              style={{ color: 'var(--gb-emerald)' }}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
