export interface UserProgress {
  completedLessonIds: string[];
  xp: number;
  savedCode: Record<string, string>;
  lastLessonId: string;
  theme: 'light' | 'dark';
}

const STORAGE_KEY = 'gobebas_progress_v1';

export const DEFAULT_PROGRESS: UserProgress = {
  completedLessonIds: [],
  xp: 0,
  savedCode: {},
  lastLessonId: 'go-01-halo',
  theme: 'light',
};

export function loadProgress(): UserProgress {
  if (typeof window === 'undefined') return { ...DEFAULT_PROGRESS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      savedCode: parsed.savedCode && typeof parsed.savedCode === 'object' ? parsed.savedCode : {},
      lastLessonId: typeof parsed.lastLessonId === 'string' ? parsed.lastLessonId : 'go-01-halo',
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(progress: UserProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function markLessonCompleted(
  progress: UserProgress,
  lessonId: string,
  xpReward: number
): { next: UserProgress; newlyEarnedXp: number } {
  if (progress.completedLessonIds.includes(lessonId)) {
    return { next: progress, newlyEarnedXp: 0 };
  }
  const next: UserProgress = {
    ...progress,
    completedLessonIds: [...progress.completedLessonIds, lessonId],
    xp: progress.xp + xpReward,
  };
  return { next, newlyEarnedXp: xpReward };
}

export function calculateLevel(xp: number): { level: number; currentXpInLevel: number; xpForNextLevel: number } {
  const xpPerLevel = 120;
  const level = Math.floor(xp / xpPerLevel) + 1;
  const currentXpInLevel = xp % xpPerLevel;
  return { level, currentXpInLevel, xpForNextLevel: xpPerLevel };
}

export function mergeProgress(
  local: UserProgress,
  remote: UserProgress | null,
  lessonXpById?: Record<string, number>,
): UserProgress {
  if (!remote) return { ...local };

  const completedSet = new Set<string>([
    ...remote.completedLessonIds,
    ...local.completedLessonIds,
  ]);
  const completedLessonIds = Array.from(completedSet);

  let xp: number;
  if (lessonXpById) {
    xp = completedLessonIds.reduce((sum, id) => sum + (lessonXpById[id] ?? 0), 0);
  } else {
    xp = Math.max(local.xp, remote.xp);
  }

  const savedCode: Record<string, string> = {
    ...remote.savedCode,
    ...local.savedCode,
  };

  const lastLessonId =
    remote.completedLessonIds.length > local.completedLessonIds.length
      ? remote.lastLessonId
      : local.lastLessonId || remote.lastLessonId;

  return {
    completedLessonIds,
    xp,
    savedCode,
    lastLessonId,
    theme: local.theme,
  };
}

