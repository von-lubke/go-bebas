import React, { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import {
  ArrowRight,
  BookMarked,
  BookOpen,
  Cloud,
  CloudOff,
  Code2,
  Loader2,
  Moon,
  Sun,
  Terminal,
  Volume2,
  VolumeX,
} from 'lucide-react';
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
  isSoundEnabled,
  playSoundTogglePreview,
  setSoundEnabled,
} from './utils/soundEffects';
import {
  DailyGoalTarget,
  DEFAULT_PROGRESS,
  loadProgress,
  markLessonCompleted,
  mergeProgress,
  recordDailyActivity,
  saveProgress,
  UserProgress,
} from './utils/progressStore';
import { AppTab, buildAppUrl, parseAppUrlState } from './utils/urlState';

type ActiveTab = AppTab;

const LESSON_XP_BY_ID: Record<string, number> = Object.fromEntries(
  ALL_LESSONS.map((lesson) => [lesson.id, lesson.xp]),
);

export default function App() {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgress());
  const initialUrlState = useRef(
    typeof window !== 'undefined' ? parseAppUrlState(window.location.search) : { tab: 'roadmap' as ActiveTab },
  );
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => initialUrlState.current.tab);
  const [activeLessonId, setActiveLessonId] = useState<string>(() => {
    const urlLesson = initialUrlState.current.lessonId;
    if (urlLesson && getLessonById(urlLesson)) return urlLesson;
    return loadProgress().lastLessonId || ALL_LESSONS[0].id;
  });
  const [playgroundSeed, setPlaygroundSeed] = useState<{ code: string; stdin?: string } | null>(() => {
    if (initialUrlState.current.playgroundCode) {
      return {
        code: initialUrlState.current.playgroundCode,
        stdin: initialUrlState.current.playgroundStdin,
      };
    }
    return null;
  });
  const [soundEnabled, setSoundEnabledState] = useState<boolean>(() => isSoundEnabled());
  const skipNextHistoryPushRef = useRef<boolean>(true);

  // Supabase auth & cloud sync state
  const [user, setUser] = useState<User | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [syncError, setSyncError] = useState<string | null>(null);
  const hydratedUserIdRef = useRef<string | null>(null);
  const cloudUpdatedAtRef = useRef<string | null>(null);
  const skipNextSyncProgressRef = useRef<UserProgress | null>(null);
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

  // Sync navigation state to URL query params for deep-linking & browser Back/Forward
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (skipNextHistoryPushRef.current) {
      skipNextHistoryPushRef.current = false;
      return;
    }
    const nextUrl = buildAppUrl(window.location.href, {
      tab: activeTab,
      lessonId: activeTab === 'workspace' ? activeLessonId : undefined,
    });
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.pushState(null, '', nextUrl);
    }
  }, [activeTab, activeLessonId]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const parsed = parseAppUrlState(window.location.search);
      skipNextHistoryPushRef.current = true;
      setActiveTab(parsed.tab);
      if (parsed.lessonId && getLessonById(parsed.lessonId)) {
        setActiveLessonId(parsed.lessonId);
      }
      if (parsed.playgroundCode) {
        setPlaygroundSeed({ code: parsed.playgroundCode, stdin: parsed.playgroundStdin });
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Hydrate & merge cloud progress on sign-in
  const hydrateAndSyncUser = useCallback(async (signedInUser: User) => {
    setSyncStatus('syncing');
    setSyncError(null);
    try {
      const remote = await fetchCloudProgress(signedInUser.id);
      const merged = mergeProgress(progressRef.current, remote?.progress ?? null, LESSON_XP_BY_ID);
      hydratedUserIdRef.current = signedInUser.id;
      skipNextSyncProgressRef.current = merged;
      setProgress(merged);
      setActiveLessonId(merged.lastLessonId || ALL_LESSONS[0].id);
      const saved = await upsertCloudProgress(
        signedInUser.id,
        merged,
        remote?.updatedAt ?? null,
        LESSON_XP_BY_ID,
      );
      if (saved) {
        cloudUpdatedAtRef.current = saved.updatedAt;
        if (saved.progress !== merged) {
          skipNextSyncProgressRef.current = saved.progress;
          setProgress(saved.progress);
        }
      }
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
        cloudUpdatedAtRef.current = null;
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
    if (skipNextSyncProgressRef.current === progress) {
      skipNextSyncProgressRef.current = null;
      return;
    }

    const timer = window.setTimeout(async () => {
      setSyncStatus('syncing');
      setSyncError(null);
      try {
        const saved = await upsertCloudProgress(
          user.id,
          progress,
          cloudUpdatedAtRef.current,
          LESSON_XP_BY_ID,
        );
        if (saved) {
          cloudUpdatedAtRef.current = saved.updatedAt;
          if (saved.progress !== progress) {
            skipNextSyncProgressRef.current = saved.progress;
            setProgress(saved.progress);
          }
        }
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
      savedCode: {
        ...prev.savedCode,
        [lessonId]: { code, updatedAt: Date.now() },
      },
    }));
  };

  const handleCompleteLesson = (lessonId: string, xpReward: number) => {
    setProgress((prev) => {
      const { next, newlyEarnedXp } = markLessonCompleted(prev, lessonId, xpReward);
      return newlyEarnedXp > 0 ? next : recordDailyActivity(prev);
    });
  };

  const handleChangeDailyGoal = (dailyGoal: DailyGoalTarget) => {
    setProgress((prev) => ({
      ...prev,
      dailyGoal,
    }));
  };

  const handleToggleTheme = () => {
    setProgress((prev) => ({
      ...prev,
      theme: prev.theme === 'dark' ? 'light' : 'dark',
    }));
  };

  const handleToggleSound = () => {
    setSoundEnabledState((prev) => {
      const next = !prev;
      setSoundEnabled(next);
      if (next) {
        playSoundTogglePreview();
      }
      return next;
    });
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

  const navItems: { id: ActiveTab; label: string; Icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'roadmap', label: 'Kurikulum', Icon: BookOpen },
    { id: 'workspace', label: 'Latihan', Icon: Code2 },
    { id: 'playground', label: 'Playground', Icon: Terminal },
    { id: 'cheatsheet', label: 'Referensi', Icon: BookMarked },
  ];

  const userShortLabel = user?.email ? user.email.split('@')[0] : 'Akun';

  return (
    <div className="min-h-screen flex flex-col gb-canvas gb-ink">
      {/* Global Sticky Editorial Header */}
      <header className="sticky top-0 z-40 h-[57px] border-b gb-border gb-surface/95 backdrop-blur-xs">
        <div className="h-full max-w-7xl mx-auto px-3 sm:px-6 flex items-center justify-between gap-2.5 sm:gap-6">
          {/* Brand Wordmark matching favicon.svg */}
          <button
            type="button"
            onClick={() => setActiveTab('roadmap')}
            className="inline-flex items-center gap-2 text-base sm:text-[17px] font-display font-bold tracking-tight gb-ink whitespace-nowrap shrink-0 cursor-pointer"
          >
            <svg
              width="26"
              height="26"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
              className="shrink-0"
            >
              <defs>
                <linearGradient id="gb-header-grad" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#007D9C" />
                  <stop offset="100%" stopColor="#00ADD8" />
                </linearGradient>
              </defs>
              <rect x="4" y="4" width="56" height="56" rx="15" fill="url(#gb-header-grad)" />
              <rect x="11" y="14" width="42" height="36" rx="8" fill="#0A0C10" fillOpacity="0.92" />
              <rect x="15" y="19" width="6" height="2.6" rx="1.3" fill="#38BDF8" />
              <path d="M19 29L27.5 34.5L19 40" stroke="#00ADD8" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M32 40H44" stroke="#F8FAFC" strokeWidth="4.2" strokeLinecap="round" />
            </svg>
            <span>GoBebas</span>
          </button>

          {/* Navigation Links with Purposeful Icons */}
          <nav
            aria-label="Navigasi utama"
            className="flex items-center gap-3 sm:gap-6 h-full overflow-x-auto"
          >
            {navItems.map(({ id, label, Icon }) => {
              const active = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setActiveTab(id)}
                  aria-current={active ? 'page' : undefined}
                  style={active ? { borderBottomColor: 'var(--gb-accent)' } : undefined}
                  className={`h-full inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'gb-ink font-semibold'
                      : 'border-transparent gb-muted hover:text-[var(--gb-ink)]'
                  }`}
                >
                  <Icon className={`w-3.5 h-3.5 hidden sm:block ${active ? 'gb-accent' : ''}`} />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>

          {/* Global Controls: Sound Toggle + Theme Toggle + Cloud Sync + Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleSound}
              aria-pressed={soundEnabled}
              aria-label={soundEnabled ? 'Matikan efek suara' : 'Aktifkan efek suara'}
              title={soundEnabled ? 'Efek Suara: Aktif' : 'Efek Suara: Mati'}
              className="p-2 rounded-lg border gb-border gb-surface gb-secondary hover:bg-[var(--gb-subtle)] transition-colors cursor-pointer shrink-0"
            >
              {soundEnabled ? <Volume2 className="w-3.5 h-3.5 gb-accent" /> : <VolumeX className="w-3.5 h-3.5" />}
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              aria-label={progress.theme === 'dark' ? 'Aktifkan tema terang' : 'Aktifkan tema gelap'}
              title={progress.theme === 'dark' ? 'Tema Terang (Warm Paper)' : 'Tema Gelap (Obsidian)'}
              className="p-2 rounded-lg border gb-border gb-surface gb-secondary hover:bg-[var(--gb-subtle)] transition-colors cursor-pointer shrink-0"
            >
              {progress.theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>

            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(true)}
                title={user ? `Cloud Sync (${user.email})` : 'Masuk untuk simpan progres ke cloud'}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-lg border gb-border gb-surface gb-secondary hover:bg-[var(--gb-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {user ? (
                  syncStatus === 'syncing' ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin gb-accent" />
                  ) : syncStatus === 'error' ? (
                    <CloudOff className="w-3.5 h-3.5 text-rose-500" />
                  ) : (
                    <Cloud className="w-3.5 h-3.5 text-teal-600 dark:text-teal-400" />
                  )
                ) : (
                  <Cloud className="w-3.5 h-3.5 gb-accent" />
                )}
                <span className="hidden md:inline max-w-[110px] truncate">
                  {user ? userShortLabel : 'Masuk'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleContinueLearning}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-lg gb-accent-bg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Lanjut Belajar</span>
              <ArrowRight className="w-3.5 h-3.5" />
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
            dailyGoal={progress.dailyGoal}
            activityLog={progress.activityLog}
            theme={progress.theme}
            onToggleTheme={handleToggleTheme}
            onChangeDailyGoal={handleChangeDailyGoal}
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

