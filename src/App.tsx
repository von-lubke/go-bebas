import React, { useEffect, useState } from 'react';
import {
  ALL_LESSONS,
  getFirstIncompleteLesson,
  getLessonById,
} from './data/curriculum';
import { CheatsheetView } from './components/CheatsheetView';
import { LessonWorkspace } from './components/LessonWorkspace';
import { PlaygroundView } from './components/PlaygroundView';
import { RoadmapView } from './components/RoadmapView';
import {
  DEFAULT_PROGRESS,
  loadProgress,
  markLessonCompleted,
  saveProgress,
  UserProgress,
} from './utils/progressStore';

type ActiveTab = 'roadmap' | 'workspace' | 'playground' | 'cheatsheet';

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('autostart') === '1') return 'workspace';
    }
    return 'roadmap';
  });
  const [activeLessonId, setActiveLessonId] = useState<string>(
    () => loadProgress().lastLessonId || ALL_LESSONS[0].id
  );
  const [playgroundSeed, setPlaygroundSeed] = useState<{ code: string; stdin?: string } | null>(
    null
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (progress.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [progress.theme]);

  // Persist progress changes
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const activeLesson = getLessonById(activeLessonId) ?? ALL_LESSONS[0];

  const handleSelectLesson = (lessonId: string) => {
    setActiveLessonId(lessonId);
    setProgress((prev) => ({ ...prev, lastLessonId: lessonId }));
    setActiveTab('workspace');
  };

  const handleCodeChange = (lessonId: string, code: string) => {
    setProgress((prev) => ({
      ...prev,
      savedCode: { ...prev.savedCode, [lessonId]: code },
    }));
  };

  const handleCompleteLesson = (lessonId: string, xpReward: number) => {
    setProgress((prev) => markLessonCompleted(prev, lessonId, xpReward).next);
  };

  const handleToggleTheme = () => {
    setProgress((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleResetProgress = () => {
    setProgress((prev) => ({
      ...DEFAULT_PROGRESS,
      theme: prev.theme,
    }));
    setActiveLessonId(ALL_LESSONS[0].id);
  };

  const handleContinueLearning = () => {
    const next = getFirstIncompleteLesson(progress.completedLessonIds);
    handleSelectLesson(next.id);
  };

  const handleOpenInPlayground = (code: string) => {
    setPlaygroundSeed({ code });
    setActiveTab('playground');
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'roadmap', label: 'Kurikulum' },
    { id: 'workspace', label: 'Latihan' },
    { id: 'playground', label: 'Playground' },
    { id: 'cheatsheet', label: 'Referensi' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 h-[57px] border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xs">
        <div className="h-full max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2.5 sm:gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('roadmap')}
            className="inline-flex items-center gap-1.5 sm:gap-2 text-base sm:text-lg font-display font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className="text-sky-600 dark:text-sky-400 shrink-0"
            >
              <rect x="2" y="4" width="20" height="16" rx="4" stroke="currentColor" strokeWidth="2" />
              <path d="M7.5 10L10 12L7.5 14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M12.5 14H16.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <span>GoBebas</span>
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-3 sm:gap-7"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'border-sky-600 dark:border-sky-400 text-slate-900 dark:text-white'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="hidden sm:flex items-center shrink-0">
            <button
              type="button"
              onClick={handleContinueLearning}
              className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lanjut Belajar
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {activeTab === 'roadmap' && (
          <RoadmapView
            completedLessonIds={progress.completedLessonIds}
            xp={progress.xp}
            theme={progress.theme}
            onToggleTheme={handleToggleTheme}
            onSelectLesson={handleSelectLesson}
            onOpenPlayground={() => setActiveTab('playground')}
            onResetProgress={handleResetProgress}
          />
        )}

        {activeTab === 'workspace' && (
          <LessonWorkspace
            lesson={activeLesson}
            completedLessonIds={progress.completedLessonIds}
            xp={progress.xp}
            savedCode={progress.savedCode}
            theme={progress.theme}
            onToggleTheme={handleToggleTheme}
            onSelectLesson={handleSelectLesson}
            onCodeChange={handleCodeChange}
            onCompleteLesson={handleCompleteLesson}
          />
        )}

        {activeTab === 'playground' && (
          <PlaygroundView
            initialCode={playgroundSeed?.code}
            initialStdin={playgroundSeed?.stdin}
          />
        )}

        {activeTab === 'cheatsheet' && (
          <CheatsheetView onOpenInPlayground={handleOpenInPlayground} />
        )}
      </main>
    </div>
  );
}
