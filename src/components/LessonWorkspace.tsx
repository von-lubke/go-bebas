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
import { calculateLevel } from '../utils/progressStore';
import { extractImportedPackages } from '../utils/goAutocomplete';
import { getGoErrorHint } from '../utils/goDiagnostics';
import { FormattedProse, GoCodeBlock } from './FormattedProse';
import { GoCodeEditor } from './GoCodeEditor';
import { QuizWorkspace } from './QuizWorkspace';

interface LessonWorkspaceProps {
  lesson: Lesson;
  completedLessonIds: string[];
  xp: number;
  savedCode: Record<string, string>;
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
  const [consoleTab, setConsoleTab] = useState<'tests' | 'output'>('tests');
  const [revealedHints, setRevealedHints] = useState(0);
  const [showSolution, setShowSolution] = useState(false);
  const [customStdin, setCustomStdin] = useState('');
  const [runResult, setRunResult] = useState<GoRunResult | null>(null);
  const [evalResult, setEvalResult] = useState<LessonEvaluationResult | null>(null);
  const [justEarnedXp, setJustEarnedXp] = useState<number>(0);

  const chapter = getChapterForLesson(lesson.id);
  const prevLesson = getPrevLesson(lesson.id);
  const nextLesson = getNextLesson(lesson.id);
  const isCompleted = completedLessonIds.includes(lesson.id);
  const { level } = calculateLevel(xp);

  const codingLesson: CodingLesson | null = lesson.kind !== 'quiz' ? lesson : null;
  const currentCode = codingLesson
    ? savedCode[codingLesson.id] ?? codingLesson.starterCode
    : '';

  useEffect(() => {
    setRevealedHints(0);
    setShowSolution(false);
    setRunResult(null);
    setEvalResult(null);
    setJustEarnedXp(0);
    setConsoleTab('tests');
    setCustomStdin(lesson.kind !== 'quiz' ? lesson.defaultStdin ?? '' : '');
  }, [lesson.id, lesson.kind]);

  const handleRunFree = () => {
    if (!codingLesson) return;
    const res = runGoCode(currentCode, customStdin);
    setRunResult(res);
    setConsoleTab('output');
  };

  const handleCheckAnswer = () => {
    if (!codingLesson) return;
    const evaluation = evaluateLessonCode(currentCode, codingLesson.testCases);
    setEvalResult(evaluation);
    setConsoleTab('tests');
    if (evaluation.allPassed) {
      const wasCompleted = completedLessonIds.includes(codingLesson.id);
      onCompleteLesson(codingLesson.id, codingLesson.xp);
      setJustEarnedXp(wasCompleted ? 0 : codingLesson.xp);
    }
  };

  const handleResetCode = () => {
    if (!codingLesson) return;
    onCodeChange(codingLesson.id, codingLesson.starterCode);
    setEvalResult(null);
    setRunResult(null);
  };

  const handleApplySolution = () => {
    if (!codingLesson) return;
    onCodeChange(codingLesson.id, codingLesson.solutionCode);
  };

  return (
    <div className="flex flex-col h-[calc(100vh-57px)] min-h-[600px] bg-slate-50 dark:bg-slate-950">
      {/* Secondary Workspace Toolbar */}
      <div className="flex items-center justify-between gap-4 px-4 sm:px-6 py-2.5 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Buka daftar semua materi"
            className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <List className="w-3.5 h-3.5" />
            <span>Daftar Materi</span>
          </button>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
            <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
              Bab {chapter?.number}: {chapter?.title}
            </span>
            <span aria-hidden="true">/</span>
            <span className="tabular-nums whitespace-nowrap">
              {lesson.number} dari {ALL_LESSONS.length}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
            <span>Level {level}</span>
            <span aria-hidden="true">·</span>
            <span className="font-semibold text-slate-900 dark:text-white">{xp} XP</span>
            <span aria-hidden="true">·</span>
            <span>{completedLessonIds.length}/{ALL_LESSONS.length} selesai</span>
          </div>

          <div className="flex items-center gap-1 border-l border-slate-200 dark:border-slate-800 pl-3">
            <button
              type="button"
              onClick={() => prevLesson && onSelectLesson(prevLesson.id)}
              disabled={!prevLesson}
              aria-label="Materi sebelumnya"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => nextLesson && onSelectLesson(nextLesson.id)}
              disabled={!nextLesson}
              aria-label="Materi berikutnya"
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan tema terang' : 'Aktifkan tema gelap'}
              className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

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
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
          {/* Left Pane: Lesson Content, Task & Unlimited Hints */}
          <div className="lg:col-span-5 lg:h-full lg:overflow-y-auto border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/70 p-5 sm:p-6 space-y-6">
            {/* Header */}
            <div>
              <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2 tabular-nums">
                <span>Materi {lesson.number}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.kind === 'challenge' ? 'Tantangan Bab' : 'Latihan Kode'}</span>
                <span aria-hidden="true">·</span>
                <span>{lesson.xp} XP</span>
                <span aria-hidden="true">·</span>
                <span>~{lesson.estimatedMinutes} menit</span>
                {isCompleted && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Selesai
                    </span>
                  </>
                )}
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white text-balance">
                {lesson.title}
              </h1>
            </div>

            {/* Concept Explanation Sections */}
            <div className="space-y-5">
              {codingLesson!.sections.map((sec, idx) => (
                <section key={idx} className="space-y-2.5">
                  {sec.heading && (
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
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

            {/* Task Instructions */}
            <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4 sm:p-5 space-y-3">
              <div className="flex items-center gap-2 text-slate-900 dark:text-white">
                <Code2 className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                <h2 className="text-base font-semibold">Tugas: {codingLesson!.taskTitle}</h2>
              </div>
              <ol className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                {codingLesson!.taskSteps.map((step, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                    <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400 mt-1 tabular-nums shrink-0">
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
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    setRevealedHints((h) => Math.min(codingLesson!.hints.length, h + 1))
                  }
                  disabled={revealedHints >= codingLesson!.hints.length}
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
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
                  className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                  <span>{showSolution ? 'Sembunyikan Solusi' : 'Lihat Solusi'}</span>
                  {showSolution ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>
              </div>

              {revealedHints > 0 && (
                <div className="rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50/70 dark:bg-amber-950/20 p-4 space-y-2.5">
                  <div className="text-xs font-semibold text-amber-800 dark:text-amber-300">
                    Petunjuk (Gratis & Tanpa Limit)
                  </div>
                  <ol className="space-y-2 text-sm text-slate-700 dark:text-slate-300">
                    {codingLesson!.hints.slice(0, revealedHints).map((hint, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                        <span className="font-mono text-xs font-semibold text-amber-700 dark:text-amber-400 mt-1 tabular-nums shrink-0">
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
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Referensi Solusi
                    </span>
                    <button
                      type="button"
                      onClick={handleApplySolution}
                      className="px-3 py-1 text-xs font-medium rounded-md bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          <div className="lg:col-span-7 lg:h-full flex flex-col min-h-[640px] lg:min-h-0 p-4 gap-3 bg-slate-100/70 dark:bg-slate-950">
            {/* Code Editor */}
            <GoCodeEditor
              value={currentCode}
              onChange={(next) => onCodeChange(codingLesson!.id, next)}
              onReset={handleResetCode}
              onShortcutRun={handleCheckAnswer}
              minHeightClass="min-h-[260px]"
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
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Pintasan: <kbd className="font-mono px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300">Ctrl</kbd> + <kbd className="font-mono px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300">Enter</kbd> untuk periksa jawaban · Eksekusi tanpa batas
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={handleRunFree}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Play className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                  <span>Jalankan</span>
                </button>

                <button
                  type="button"
                  onClick={handleCheckAnswer}
                  className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Periksa Jawaban</span>
                </button>
              </div>
            </div>

            {/* Bottom Console & Test Results Panel */}
            <div className="h-[250px] lg:h-[265px] shrink-0 flex flex-col rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              {/* Tabs */}
              <div className="flex items-center justify-between gap-4 px-3 py-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900 shrink-0">
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-slate-200/70 dark:bg-slate-800" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={consoleTab === 'tests'}
                    onClick={() => setConsoleTab('tests')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      consoleTab === 'tests'
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Hasil Tes ({codingLesson!.testCases.length})
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={consoleTab === 'output'}
                    onClick={() => setConsoleTab('output')}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      consoleTab === 'output'
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-white shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    Output & Input (Stdin)
                  </button>
                </div>

                {evalResult && consoleTab === 'tests' && (
                  <div
                    className={`flex items-center gap-1.5 text-xs font-semibold tabular-nums whitespace-nowrap ${
                      evalResult.allPassed
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {evalResult.allPassed ? (
                      <CheckCircle2 className="w-4 h-4" />
                    ) : (
                      <XCircle className="w-4 h-4" />
                    )}
                    <span>
                      {evalResult.passedCount}/{evalResult.totalCount} Tes Lulus
                    </span>
                  </div>
                )}
              </div>

              {/* Tab Content */}
              <div className="flex-1 overflow-y-auto p-4">
                {consoleTab === 'tests' ? (
                  !evalResult ? (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Klik <strong className="text-slate-800 dark:text-slate-200">Periksa Jawaban</strong> untuk menjalankan semua kasus uji otomatis berikut:
                      </p>
                      <div className="space-y-2">
                        {codingLesson!.testCases.map((tc, i) => (
                          <div
                            key={tc.id}
                            className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 text-xs"
                          >
                            <span className="font-medium text-slate-700 dark:text-slate-300">
                              Kasus {i + 1}: {tc.label}
                            </span>
                            <span className="text-slate-400 whitespace-nowrap">Belum diuji</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {evalResult.allPassed && (
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border border-emerald-200 dark:border-emerald-900 bg-emerald-50/80 dark:bg-emerald-950/30">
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
                      )}

                      {evalResult.results.map((r, i) => (
                        <div
                          key={r.id}
                          className={`rounded-lg border p-3.5 space-y-2 text-xs ${
                            r.passed
                              ? 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                              : 'border-rose-200 dark:border-rose-900/70 bg-rose-50/40 dark:bg-rose-950/20'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-slate-800 dark:text-slate-100">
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
                            <div className="text-slate-500 dark:text-slate-400 font-mono">
                              Input: <span className="text-slate-800 dark:text-slate-200">{r.stdin}</span>
                            </div>
                          )}

                          {r.error ? (
                            <pre className="font-mono text-rose-700 dark:text-rose-300 whitespace-pre-wrap bg-white/80 dark:bg-slate-950/60 p-2.5 rounded border border-rose-200/70 dark:border-rose-900/60">
                              {r.error}
                            </pre>
                          ) : !r.passed ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                              <div>
                                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                                  Output Diharapkan
                                </div>
                                <pre className="font-mono p-2 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 whitespace-pre-wrap">
                                  {r.expectedOutput}
                                </pre>
                              </div>
                              <div>
                                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                                  Output Kamu
                                </div>
                                <pre className="font-mono p-2 rounded bg-white dark:bg-slate-950 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-200 whitespace-pre-wrap">
                                  {r.actualOutput || '(kosong)'}
                                </pre>
                              </div>
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 h-full">
                    <div className="md:col-span-4 flex flex-col">
                      <label
                        htmlFor="lesson-stdin"
                        className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5"
                      >
                        Input (Stdin) Opsional
                      </label>
                      <textarea
                        id="lesson-stdin"
                        value={customStdin}
                        onChange={(e) => setCustomStdin(e.target.value)}
                        placeholder="Contoh: Siti 20"
                        className="flex-1 min-h-[100px] w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2.5 font-mono text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500 resize-none"
                      />
                    </div>
                    <div className="md:col-span-8 flex flex-col">
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400">
                          <Terminal className="w-3.5 h-3.5" />
                          Output Program
                        </span>
                        {runResult && (
                          <span className="text-[11px] text-slate-400 tabular-nums">
                            {runResult.executionMs} ms
                          </span>
                        )}
                      </div>
                      <div className="flex-1 min-h-[100px] rounded-lg border border-slate-800 bg-slate-950 p-3 font-mono text-xs leading-5 overflow-auto whitespace-pre-wrap">
                        {!runResult ? (
                          <span className="text-slate-500">
                            Klik &ldquo;Jalankan&rdquo; untuk melihat output program di sini.
                          </span>
                        ) : runResult.error ? (
                          <div className="space-y-2.5">
                            <div className="text-rose-400">{runResult.error}</div>
                            {(() => {
                              const hint = getGoErrorHint(runResult.error, currentCode);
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
          <div className="relative z-10 w-full max-w-sm bg-white dark:bg-slate-900 h-full flex flex-col border-r border-slate-200 dark:border-slate-800 shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-sky-600 dark:text-sky-400" />
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  Daftar Materi (32)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Tutup daftar materi"
                className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-5">
              {CURRICULUM_CHAPTERS.map((chap) => (
                <div key={chap.id}>
                  <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 px-2 mb-2">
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
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            active
                              ? 'bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 font-semibold'
                              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          <span className="truncate">
                            <span className="tabular-nums text-xs text-slate-400 mr-2">
                              {String(item.number).padStart(2, '0')}
                            </span>
                            {item.title}
                          </span>
                          {done && (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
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
