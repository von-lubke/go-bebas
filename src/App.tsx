import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { Cloud, CloudOff, Loader2 } from 'lucide-react';
import {
  ALL_LESSONS,
  getFirstIncompleteLesson,
  getLessonById,
} from './data/curriculum';
import { AuthModal, SyncStatus } from './components/AuthModal';
import { CheatsheetView } from './components/CheatsheetView';
import { LessonWorkspace } from './components/LessonWorkspace';
import { PlaygroundView } from './components/PlaygroundView';
import { RoadmapView } from './components/RoadmapView';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { fetchCloudProgress, upsertCloudProgress } from './utils/cloudProgress';
import {
  DEFAULT_PROGRESS,
  loadProgress,
  markLessonCompleted,
  mergeProgress,
  saveProgress,
  UserProgress,
} from './utils/progressStore';

type ActiveTab = 'roadmap' | 'workspace' | 'playground' | 'cheatsheet';

const LESSON_XP_BY_ID: Record<string, number> = Object.fromEntries(
  ALL_LESSONS.map((lesson) => [lesson.id, lesson.xp]),
);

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

  // Supabase auth & cloud sync state
  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const hydratedUserIdRef = useRef<string | null>(null);
  const progressRef = useRef<UserProgress>(progress);
  progressRef.current = progress;

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (progress.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [progress.theme]);

  // Persist progress changes to localStorage
  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  // Hydrate & merge cloud progress on sign-in
  const hydrateAndSyncUser = useCallback(async (signedInUser: User) => {
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const remote = await fetchCloudProgress(signedInUser.id);
      const merged = mergeProgress(progressRef.current, remote, LESSON_XP_BY_ID);
      hydratedUserIdRef.current = signedInUser.id;
      setProgress(merged);
      setActiveLessonId(merged.lastLessonId || ALL_LESSONS[0].id);
      await upsertCloudProgress(signedInUser.id, merged);
      setSyncStatus('synced');
    } catch (err) {
      hydratedUserIdRef.current = signedInUser.id;
      setSyncStatus('error');
      setSyncError(err instanceof Error ? err.message : 'Gagal menyinkronkan ke cloud.');
    }
  }, []);

  // Listen to Supabase auth session
  useEffect(() => {
    if (!supabase) return;
    let active = true;

    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      const currentUser = data.session?.user ?? null;
      setUser(currentUser);
      if (currentUser && hydratedUserIdRef.current !== currentUser.id) {
        void hydrateAndSyncUser(currentUser);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);
      if (nextUser) {
        if (hydratedUserIdRef.current !== nextUser.id) {
          void hydrateAndSyncUser(nextUser);
        }
      } else {
        hydratedUserIdRef.current = null;
        setSyncStatus('idle');
        setSyncError(null);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, [hydrateAndSyncUser]);

  // Debounced cloud sync on progress updates while logged in
  useEffect(() => {
    if (!supabase || !user || hydratedUserIdRef.current !== user.id) return;

    const timer = window.setTimeout(async () => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        await upsertCloudProgress(user.id, progress);
        setSyncStatus('synced');
      } catch (err) {
        setSyncStatus('error');
        setSyncError(err instanceof Error ? err.message : 'Gagal menyimpan ke cloud.');
      }
    }, 600);

    return () => window.clearTimeout(timer);
  }, [progress, user]);

  const handleManualSync = useCallback(async () => {
    if (!user) return;
    await hydrateAndSyncUser(user);
  }, [hydrateAndSyncUser, user]);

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

  const userShortLabel = user?.email ? user.email.split('@')[0] : 'Akun';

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

          {/* Zone 3: Cloud Sync / Auth + Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                title={user ? `Cloud Sync (${user.email})` : 'Masuk untuk simpan progres ke cloud'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user ? (
                  syncStatus === 'syncing' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-sky-500" />
                  ) : syncStatus === 'error' ? (
                    <CloudOff className="w-3.5 h-3.5 text-rose-500" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5 text-emerald-500" />
                  )
                ) : (
                  <Cloud className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                )}
                <span className="hidden md:inline max-w-[110px] truncate">
                  {user ? userShortLabel : 'Masuk'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleContinueLearning}
              className="hidden sm:inline-flex px-4 py-1.5 text-xs font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        user={user}
        syncStatus={syncStatus}
        syncError={syncError}
        onManualSync={handleManualSync}
      />
    </div>
  );
}

