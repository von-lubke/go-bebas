import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  Code2,
  HelpCircle,
  Moon,
  RotateCcw,
  Search,
  Sun,
  Trophy,
} from 'lucide-react';
import {
  ALL_LESSONS,
  CURRICULUM_CHAPTERS,
  getFirstIncompleteLesson,
  TOTAL_COURSE_XP,
} from '../data/curriculum';
import { Lesson } from '../data/types';
import { calculateLevel } from '../utils/progressStore';

interface RoadmapViewProps {
  completedLessonIds: string[];
  xp: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectLesson: (lessonId: string) => void;
  onOpenPlayground: () => void;
  onResetProgress: () => void;
}

type StatusFilter = 'all' | 'todo' | 'done';

export function RoadmapView({
  completedLessonIds,
  xp,
  theme,
  onToggleTheme,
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
    return 'Latihan Kode';
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      {/* Course Hero — Balanced 2-Column Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
          <div>
            <div className="flex items-center justify-between gap-4 mb-4">
              <div className="text-xs font-medium text-sky-700 dark:text-sky-400">
                Kurikulum Go Fundamentals · 9 Bab · 32 Materi · Tanpa Batas Energi
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Aktifkan tema terang' : 'Aktifkan tema gelap'}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight text-balance">
              Belajar Bahasa Go Interaktif, Langsung di Browser Tanpa Limit
            </h1>
            <p className="mt-3 text-[15px] text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
              Materi ringkas terstruktur dari dasar hingga struct, pointer, interface, dan goroutine. Jalankan kode Go sepuasnya, uji jawaban otomatis, dan buka petunjuk atau solusi kapan saja tanpa batasan harian.
            </p>
          </div>

          <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onSelectLesson(nextRecommended.id)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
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
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Code2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Buka Go Playground</span>
            </button>
          </div>
        </div>

        {/* Right Progress & Quick Resume Card */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8">
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Progres Belajar Kamu
              </h2>
              <span className="text-sm font-semibold text-sky-700 dark:text-sky-400 tabular-nums">
                {progressPct}%
              </span>
            </div>

            <div>
              <div
                className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden"
                role="progressbar"
                aria-valuenow={progressPct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Persentase penyelesaian kursus Go"
              >
                <div
                  className="h-full bg-sky-600 dark:bg-sky-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                <span>
                  {completedCount} / {totalLessons} Materi Selesai
                </span>
                <span>
                  {xp} / {TOTAL_COURSE_XP} XP
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-100 dark:border-slate-800">
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Level Saat Ini</div>
                <div className="mt-1 text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  Level {level}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums mt-0.5">
                  {currentXpInLevel}/{xpForNextLevel} XP ke level {level + 1}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Batas Harian</div>
                <div className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                  Tanpa Limit
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Semua bab & solusi terbuka
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs text-slate-500 dark:text-slate-400">Rekomendasi Berikutnya</div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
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
                    className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300 cursor-pointer whitespace-nowrap"
                  >
                    Batal
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  aria-label="Reset progres belajar"
                  className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )
            )}
          </div>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section aria-label="Filter kurikulum" className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 rounded-lg bg-slate-200/70 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 self-start">
          {(
            [
              { id: 'all', label: `Semua (${totalLessons})` },
              { id: 'todo', label: `Belum Selesai (${totalLessons - completedCount})` },
              { id: 'done', label: `Selesai (${completedCount})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums cursor-pointer ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="roadmap-search" className="sr-only">
            Cari materi Go
          </label>
          <input
            id="roadmap-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari topik (mis. slice, pointer, for)..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
          />
        </div>
      </section>

      {/* Chapters List */}
      {filteredChapters.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center space-y-2">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            Tidak ada materi yang cocok
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Coba ubah kata kunci pencarian atau pilih filter &ldquo;Semua&rdquo;.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setQuery('');
            }}
            className="mt-2 px-4 py-2 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 cursor-pointer"
          >
            Tampilkan Semua Materi
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredChapters.map((chap) => {
            const fullChapter = CURRICULUM_CHAPTERS.find((c) => c.id === chap.id)!;
            const chapDone = fullChapter.lessons.filter((l) =>
              completedLessonIds.includes(l.id)
            ).length;

            return (
              <section
                key={chap.id}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden"
              >
                {/* Chapter Header */}
                <div className="px-6 py-5 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                      {String(chap.number).padStart(2, '0')}. {chap.title}
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      {chap.subtitle}
                    </p>
                  </div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap shrink-0">
                    {chapDone}/{fullChapter.lessons.length} selesai
                  </div>
                </div>

                {/* Lesson Rows */}
                <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {chap.lessons.map((lesson) => {
                    const done = completedLessonIds.includes(lesson.id);
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => onSelectLesson(lesson.id)}
                        className="w-full text-left px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group cursor-pointer"
                      >
                        <div className="flex items-start sm:items-center gap-4 min-w-0">
                          <span className="mt-0.5 sm:mt-0 shrink-0" aria-hidden="true">
                            {done ? (
                              <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                            ) : (
                              <Circle className="w-5 h-5 text-slate-300 dark:text-slate-700 group-hover:text-sky-500 transition-colors" />
                            )}
                          </span>

                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono text-slate-400 tabular-nums shrink-0">
                                {String(lesson.number).padStart(2, '0')}
                              </span>
                              <span className="text-[15px] font-semibold text-slate-900 dark:text-slate-100 group-hover:text-sky-700 dark:group-hover:text-sky-400 transition-colors truncate">
                                {lesson.title}
                              </span>
                            </div>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                              {lesson.summary}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-4 shrink-0">
                          <div className="hidden md:flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                            {lesson.kind === 'quiz' ? (
                              <HelpCircle className="w-3.5 h-3.5 text-indigo-500" />
                            ) : lesson.kind === 'challenge' ? (
                              <Trophy className="w-3.5 h-3.5 text-amber-500" />
                            ) : (
                              <Code2 className="w-3.5 h-3.5 text-sky-500" />
                            )}
                            <span>{kindLabel(lesson)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{lesson.xp} XP</span>
                          </div>
                          <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-sky-600 dark:group-hover:text-sky-400 group-hover:translate-x-0.5 transition-all shrink-0" />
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
