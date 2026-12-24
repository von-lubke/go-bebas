export interface SavedCodeEntry {
  code: string;
  updatedAt: number;
}

export interface UserProgress {
  completedLessonIds: string[];
  xp: number;
  savedCode: Record<string, SavedCodeEntry>;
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

export function parseSavedCode(raw: unknown): Record<string, SavedCodeEntry> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, SavedCodeEntry> = {};
  for (const [lessonId, value] of Object.entries(raw)) {
    if (typeof value === 'string') {
      result[lessonId] = { code: value, updatedAt: 0 };
      continue;
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const candidate = value as { code?: unknown; updatedAt?: unknown };
      if (typeof candidate.code === 'string') {
        const ts =
          typeof candidate.updatedAt === 'number' && Number.isFinite(candidate.updatedAt)
            ? candidate.updatedAt
            : 0;
        result[lessonId] = { code: candidate.code, updatedAt: ts };
      }
    }
  }
  return result;
}

export function loadProgress(): UserProgress {
  if (typeof window === 'undefined') return { ...DEFAULT_PROGRESS };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<UserProgress>;
    return {
      completedLessonIds: Array.isArray(parsed.completedLessonIds) ? parsed.completedLessonIds : [],
      xp: typeof parsed.xp === 'number' ? parsed.xp : 0,
      savedCode: parseSavedCode(parsed.savedCode),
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

  const savedCode: Record<string, SavedCodeEntry> = {};
  const allLessonIds = new Set([
    ...Object.keys(remote.savedCode),
    ...Object.keys(local.savedCode),
  ]);
  for (const id of allLessonIds) {
    const localEntry = local.savedCode[id];
    const remoteEntry = remote.savedCode[id];
    if (localEntry && remoteEntry) {
      savedCode[id] = remoteEntry.updatedAt > localEntry.updatedAt ? remoteEntry : localEntry;
    } else if (localEntry) {
      savedCode[id] = localEntry;
    } else if (remoteEntry) {
      savedCode[id] = remoteEntry;
    }
  }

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
