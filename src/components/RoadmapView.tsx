import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Code2,
  Compass,
  Flame,
  HelpCircle,
  Play,
  RotateCcw,
  Search,
  Target,
  Terminal,
  Trophy,
} from 'lucide-react';
import {
  ALL_LESSONS,
  CURRICULUM_CHAPTERS,
  getFirstIncompleteLesson,
  TOTAL_COURSE_XP,
} from '../data/curriculum';
import { Lesson } from '../data/types';
import {
  calculateLevel,
  computeStreakStats,
  DailyGoalTarget,
} from '../utils/progressStore';

interface RoadmapViewProps {
  completedLessonIds: string[];
  xp: number;
  dailyGoal: DailyGoalTarget;
  activityLog: Record<string, number>;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onChangeDailyGoal: (goal: DailyGoalTarget) => void;
  onSelectLesson: (lessonId: string) => void;
  onOpenPlayground: () => void;
  onResetProgress: () => void;
}

type StatusFilter = 'all' | 'todo' | 'done';

export function RoadmapView({
  completedLessonIds,
  xp,
  dailyGoal,
  activityLog,
  onChangeDailyGoal,
  onSelectLesson,
  onOpenPlayground,
  onResetProgress,
}: RoadmapViewProps) {
  const [filter, setFilter] = useState<StatusFilter>('all');
  const [query, setQuery] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const completedCount = completedLessonIds.length;
  const totalLessons = ALL_LESSONS.length;
  const progressPct = Math.round((completedCount / totalLessons) * 100);
  const nextRecommended = getFirstIncompleteLesson(completedLessonIds);
  const { level, currentXpInLevel, xpForNextLevel } = calculateLevel(xp);
  const streak = useMemo(() => computeStreakStats(activityLog), [activityLog]);
  const dailyPct = Math.min(100, Math.round((streak.todayCount / dailyGoal) * 100));
  const dailyGoalReached = streak.todayCount >= dailyGoal;

  const filteredChapters = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CURRICULUM_CHAPTERS.map((chap) => {
      const lessons = chap.lessons.filter((lesson) => {
        const done = completedLessonIds.includes(lesson.id);
        if (filter === 'done' && !done) return false;
        if (filter === 'todo' && done) return false;
        if (q) {
          const hay = `${lesson.title} ${lesson.summary} ${chap.title}`.toLowerCase();
          return hay.includes(q);
        }
        return true;
      });
      return { ...chap, lessons };
    }).filter((chap) => chap.lessons.length > 0);
  }, [completedLessonIds, filter, query]);

  const kindLabel = (lesson: Lesson) => {
    if (lesson.kind === 'quiz') return 'Kuis';
    if (lesson.kind === 'challenge') return 'Tantangan';
    return 'Latihan';
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12 space-y-10">
      {/* Editorial Split Hero (Un-cardified) */}
      <section className="pb-9 border-b gb-border grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-end">
        <div className="lg:col-span-7 space-y-4">
          <div className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider font-semibold gb-accent">
            <BookOpen className="w-3.5 h-3.5" />
            <span>
              Go Fundamentals · {String(CURRICULUM_CHAPTERS.length).padStart(2, '0')} Bab · {ALL_LESSONS.length} Materi
            </span>
          </div>

          <h1 className="text-3xl sm:text-[42px] font-display font-bold gb-ink leading-[1.12] text-balance">
            Belajar Bahasa Go Interaktif, Langsung di Browser
          </h1>
          <p className="text-[15px] gb-secondary leading-relaxed max-w-2xl">
            Materi ringkas terstruktur dari dasar hingga struct, pointer, interface, dan goroutine. Jalankan kode Go langsung di browser, uji jawaban otomatis, dan buka petunjuk atau solusi kapan saja.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectLesson(nextRecommended.id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg gb-accent-bg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>
                {completedCount === 0
                  ? 'Mulai Belajar dari Materi 1'
                  : completedCount === totalLessons
                    ? 'Ulas Kembali Materi'
                    : `Lanjut: Materi ${nextRecommended.number}`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenPlayground}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border gb-border gb-surface gb-ink hover:bg-[var(--gb-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Terminal className="w-4 h-4 gb-accent" />
              <span>Buka Go Playground</span>
            </button>
          </div>
        </div>

        {/* Compact Workbench Progress Strip */}
        <div className="lg:col-span-5 lg:border-l gb-border lg:pl-8 space-y-5">
          <div className="space-y-2.5">
            <div className="flex items-baseline justify-between gap-3">
              <h2 className="font-mono text-xs uppercase tracking-wider font-semibold gb-muted">
                Progres Belajar Kamu
              </h2>
              <span className="font-mono text-lg font-bold gb-accent tabular-nums">
                {progressPct}%
              </span>
            </div>

            <div
              className="w-full h-2 rounded-full gb-subtle overflow-hidden"
              role="progressbar"
              aria-valuenow={progressPct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Persentase penyelesaian kursus Go"
            >
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%`, backgroundColor: 'var(--gb-accent)' }}
              />
            </div>

            <div className="flex items-center justify-between text-xs font-mono gb-muted tabular-nums">
              <span>{completedCount} / {totalLessons} Materi Selesai</span>
              <span>{xp} / {TOTAL_COURSE_XP} XP</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 pt-4 border-t gb-border">
            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1 text-[11px] gb-muted">
                <Award className="w-3.5 h-3.5 gb-accent" />
                <span>Level</span>
              </div>
              <div className="text-base font-display font-bold gb-ink tabular-nums">
                Level {level}
              </div>
              <div className="text-[11px] font-mono gb-muted tabular-nums">
                {currentXpInLevel}/{xpForNextLevel} XP
              </div>
            </div>

            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1 text-[11px] gb-muted">
                <CheckCircle2 className="w-3.5 h-3.5" style={{ color: 'var(--gb-emerald)' }} />
                <span>Selesai</span>
              </div>
              <div className="text-base font-display font-bold gb-ink tabular-nums">
                {completedCount}/{totalLessons}
              </div>
              <div className="text-[11px] gb-muted">Materi inti</div>
            </div>

            <div className="space-y-0.5">
              <div className="inline-flex items-center gap-1 text-[11px] gb-muted">
                <Trophy className="w-3.5 h-3.5" style={{ color: 'var(--gb-amber)' }} />
                <span>Total XP</span>
              </div>
              <div className="text-base font-display font-bold gb-ink tabular-nums">
                {xp} XP
              </div>
              <div className="text-[11px] font-mono gb-muted tabular-nums">
                dari {TOTAL_COURSE_XP} XP
              </div>
            </div>
          </div>

          {/* Streak, Daily Target & 14-Day Activity Heatmap (Zero-Token, Positive Reinforcement) */}
          <div className="pt-4 border-t gb-border space-y-3" data-testid="consistency-panel">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <Flame
                  className="w-4 h-4 shrink-0"
                  style={{ color: streak.currentStreak > 0 ? 'var(--gb-amber)' : 'var(--gb-ink-muted)' }}
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold gb-ink tabular-nums">
                    Streak {streak.currentStreak} hari
                    <span className="font-normal gb-muted ml-1.5">
                      · Rekor {streak.longestStreak}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0" role="group" aria-label="Target belajar harian">
                <Target className="w-3.5 h-3.5 gb-muted mr-0.5" aria-hidden="true" />
                {([1, 3, 5] as const).map((goal) => {
                  const active = dailyGoal === goal;
                  return (
                    <button
                      key={goal}
                      type="button"
                      onClick={() => onChangeDailyGoal(goal)}
                      aria-pressed={active}
                      title={`Target ${goal} materi per hari`}
                      className={`px-1.5 py-0.5 text-[11px] font-mono rounded transition-colors tabular-nums cursor-pointer ${
                        active
                          ? 'gb-accent-bg font-semibold'
                          : 'gb-subtle gb-muted hover:text-[var(--gb-ink)]'
                      }`}
                    >
                      {goal}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span className="gb-muted">
                  Target hari ini: <strong className="gb-ink">{streak.todayCount}/{dailyGoal}</strong> materi
                </span>
                <span
                  className="font-semibold"
                  style={{ color: dailyGoalReached ? 'var(--gb-emerald)' : 'var(--gb-ink-muted)' }}
                >
                  {dailyGoalReached ? 'Target tercapai' : 'Tanpa batas harian'}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full gb-subtle overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-300"
                  style={{
                    width: `${dailyPct}%`,
                    backgroundColor: dailyGoalReached ? 'var(--gb-emerald)' : 'var(--gb-accent)',
                  }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] font-mono gb-muted">
                <span>Aktivitas 14 hari terakhir</span>
                <span>Hari ini</span>
              </div>
              <div className="grid grid-cols-14 gap-1" aria-label="Heatmap aktivitas belajar 14 hari terakhir">
                {streak.last14Days.map((cell) => {
                  const intensity =
                    cell.count === 0
                      ? 'var(--gb-subtle)'
                      : cell.count === 1
                        ? 'color-mix(in srgb, var(--gb-accent) 35%, transparent)'
                        : cell.count === 2
                          ? 'color-mix(in srgb, var(--gb-accent) 68%, transparent)'
                          : 'var(--gb-accent)';
                  return (
                    <div
                      key={cell.date}
                      title={`${cell.date}: ${cell.count} aktivitas`}
                      data-heatmap-cell={cell.date}
                      data-count={cell.count}
                      className={`h-3.5 rounded-[3px] border ${
                        cell.isToday ? 'border-[var(--gb-ink)]' : 'gb-border'
                      }`}
                      style={{ backgroundColor: intensity }}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t gb-border flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="inline-flex items-center gap-1 text-[11px] gb-muted">
                <Compass className="w-3 h-3 gb-accent" />
                <span>Rekomendasi Berikutnya</span>
              </div>
              <div className="text-sm font-semibold gb-ink truncate mt-0.5">
                {nextRecommended.number}. {nextRecommended.title}
              </div>
            </div>

            {completedCount > 0 && (
              confirmReset ? (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      onResetProgress();
                      setConfirmReset(false);
                    }}
                    className="px-2.5 py-1 text-xs font-semibold rounded-md bg-rose-600 text-white hover:bg-rose-700 cursor-pointer whitespace-nowrap"
                  >
                    Ya, Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-2.5 py-1 text-xs font-medium rounded-md border gb-border gb-secondary cursor-pointer whitespace-nowrap"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  aria-label="Reset progres belajar"
                  className="inline-flex items-center gap-1.5 text-xs gb-muted hover:text-rose-600 dark:hover:text-rose-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )
            )}
          </div>
        </div>
      </section>

      {/* Minimal Filter Tabs & Search */}
      <section aria-label="Filter kurikulum" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-5 border-b gb-border sm:border-b-0">
          {(
            [
              { id: 'all', label: `Semua (${totalLessons})` },
              { id: 'todo', label: `Belum Selesai (${totalLessons - completedCount})` },
              { id: 'done', label: `Selesai (${completedCount})` },
            ] as const
          ).map((tab) => {
            const active = filter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                style={active ? { borderBottomColor: 'var(--gb-accent)' } : undefined}
                className={`pb-2 sm:pb-1.5 text-xs font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                  active
                    ? 'gb-ink font-semibold'
                    : 'border-transparent gb-muted hover:text-[var(--gb-ink)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 gb-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="roadmap-search" className="sr-only">
            Cari materi Go
          </label>
          <input
            id="roadmap-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari topik (mis. slice, pointer, for)..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border gb-border gb-surface gb-ink placeholder:text-[var(--gb-ink-muted)] focus:outline-none focus:border-[var(--gb-accent)] transition-colors"
          />
        </div>
      </section>

      {/* Un-cardified Technical Book Syllabus */}
      {filteredChapters.length === 0 ? (
        <div className="py-14 border-y gb-border text-center space-y-2">
          <p className="text-base font-display font-semibold gb-ink">
            Tidak ada materi yang cocok
          </p>
          <p className="text-sm gb-muted">
            Coba ubah kata kunci pencarian atau pilih filter &ldquo;Semua&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="mt-2 px-4 py-2 text-xs font-semibold rounded-lg gb-accent-bg cursor-pointer"
          >
            Tampilkan Semua Materi
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {filteredChapters.map((chap) => {
            const fullChapter = CURRICULUM_CHAPTERS.find((c) => c.id === chap.id)!;
            const chapDone = fullChapter.lessons.filter((l) =>
              completedLessonIds.includes(l.id)
            ).length;

            return (
              <section key={chap.id}>
                {/* Chapter Index Header */}
                <div className="pb-3.5 border-b gb-border flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-3.5">
                    <span className="font-mono text-sm font-bold gb-accent tabular-nums shrink-0">
                      {String(chap.number).padStart(2, '0')}
                    </span>
                    <div>
                      <h2 className="text-lg font-display font-bold gb-ink">
                        {chap.title}
                      </h2>
                      <p className="text-xs sm:text-sm gb-muted mt-0.5">
                        {chap.subtitle}
                      </p>
                    </div>
                  </div>
                  <div className="font-mono text-xs gb-muted tabular-nums whitespace-nowrap shrink-0 pl-8 sm:pl-0">
                    {chapDone}/{fullChapter.lessons.length} selesai
                  </div>
                </div>

                {/* Syllabus Lesson Rows */}
                <div className="divide-y" style={{ borderColor: 'var(--gb-border)' }}>
                  {chap.lessons.map((lesson) => {
                    const done = completedLessonIds.includes(lesson.id);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => onSelectLesson(lesson.id)}
                        className="gb-lesson-row w-full text-left px-3 sm:px-4 py-3.5 flex items-center justify-between gap-4 group cursor-pointer"
                      >
                        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                          <span className="mt-0.5 sm:mt-0 shrink-0" aria-hidden="true">
                            {done ? (
                              <CheckCircle2
                                className="w-[18px] h-[18px]"
                                style={{ color: 'var(--gb-emerald)' }}
                              />
                            ) : (
                              <Circle className="w-[18px] h-[18px] gb-muted opacity-45 group-hover:opacity-100 group-hover:text-[var(--gb-accent)] transition-all" />
                            )}
                          </span>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2.5">
                              <span className="text-xs font-mono gb-muted tabular-nums shrink-0">
                                {String(lesson.number).padStart(2, '0')}
                              </span>
                              <span className="text-[15px] font-semibold gb-ink group-hover:text-[var(--gb-accent)] transition-colors truncate">
                                {lesson.title}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm gb-muted mt-0.5 truncate">
                              {lesson.summary}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <div className="hidden md:flex items-center gap-1.5 font-mono text-xs gb-muted tabular-nums whitespace-nowrap">
                            {lesson.kind === 'quiz' ? (
                              <HelpCircle className="w-3.5 h-3.5 gb-accent" />
                            ) : lesson.kind === 'challenge' ? (
                              <Trophy className="w-3.5 h-3.5" style={{ color: 'var(--gb-amber)' }} />
                            ) : (
                              <Code2 className="w-3.5 h-3.5 gb-accent" />
                            )}
                            <span>{kindLabel(lesson)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{lesson.xp} XP</span>
                          </div>
                          <ArrowRight className="w-4 h-4 gb-muted group-hover:text-[var(--gb-accent)] group-hover:translate-x-0.5 transition-all shrink-0" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
