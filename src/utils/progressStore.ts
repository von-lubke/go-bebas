export interface SavedCodeEntry {
  code: string;
  updatedAt: number;
}

export type DailyGoalTarget = 1 | 3 | 5;

export interface UserProgress {
  completedLessonIds: string[];
  xp: number;
  savedCode: Record<string, SavedCodeEntry>;
  lastLessonId: string;
  theme: 'light' | 'dark';
  dailyGoal: DailyGoalTarget;
  activityLog: Record<string, number>;
}

export interface ActivityDayCell {
  date: string;
  count: number;
  isToday: boolean;
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  todayCount: number;
  last14Days: ActivityDayCell[];
}

const STORAGE_KEY = 'gobebas_progress_v1';
const DATE_KEY_RE = /^\d{4}-\d{2}-\d{2}$/;

export const DEFAULT_PROGRESS: UserProgress = {
  completedLessonIds: [],
  xp: 0,
  savedCode: {},
  lastLessonId: 'go-01-halo',
  theme: 'light',
  dailyGoal: 3,
  activityLog: {},
};

export function formatLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  return formatLocalDateKey(dt);
}

export function parseDailyGoal(raw: unknown): DailyGoalTarget {
  if (raw === 1 || raw === 3 || raw === 5) return raw;
  return 3;
}

export function parseActivityLog(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw)) {
    if (DATE_KEY_RE.test(key) && typeof value === 'number' && Number.isFinite(value) && value > 0) {
      result[key] = Math.floor(value);
    }
  }
  return result;
}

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
      dailyGoal: parseDailyGoal(parsed.dailyGoal),
      activityLog: parseActivityLog(parsed.activityLog),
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

export function recordDailyActivity(
  progress: UserProgress,
  dateKey: string = formatLocalDateKey(),
): UserProgress {
  const prevCount = progress.activityLog[dateKey] ?? 0;
  return {
    ...progress,
    activityLog: {
      ...progress.activityLog,
      [dateKey]: prevCount + 1,
    },
  };
}

export function markLessonCompleted(
  progress: UserProgress,
  lessonId: string,
  xpReward: number,
  dateKey: string = formatLocalDateKey(),
): { next: UserProgress; newlyEarnedXp: number } {
  if (progress.completedLessonIds.includes(lessonId)) {
    return { next: progress, newlyEarnedXp: 0 };
  }
  const prevCount = progress.activityLog[dateKey] ?? 0;
  const next: UserProgress = {
    ...progress,
    completedLessonIds: [...progress.completedLessonIds, lessonId],
    xp: progress.xp + xpReward,
    activityLog: {
      ...progress.activityLog,
      [dateKey]: prevCount + 1,
    },
  };
  return { next, newlyEarnedXp: xpReward };
}

export function computeStreakStats(
  activityLog: Record<string, number>,
  todayKey: string = formatLocalDateKey(),
): StreakStats {
  const todayCount = activityLog[todayKey] ?? 0;

  // Build 14-day window ending today
  const last14Days: ActivityDayCell[] = [];
  for (let offset = -13; offset <= 0; offset++) {
    const date = addDaysToDateKey(todayKey, offset);
    last14Days.push({
      date,
      count: activityLog[date] ?? 0,
      isToday: offset === 0,
    });
  }

  // Current streak: count backwards from today if active today, else from yesterday
  let currentStreak = 0;
  let cursor = todayCount > 0 ? todayKey : addDaysToDateKey(todayKey, -1);
  while ((activityLog[cursor] ?? 0) > 0) {
    currentStreak++;
    cursor = addDaysToDateKey(cursor, -1);
  }

  // Longest streak across all recorded active dates
  const activeDates = Object.entries(activityLog)
    .filter(([k, v]) => DATE_KEY_RE.test(k) && v > 0)
    .map(([k]) => k)
    .sort();

  let longestStreak = 0;
  let run = 0;
  let prevDate: string | null = null;
  for (const date of activeDates) {
    if (prevDate && addDaysToDateKey(prevDate, 1) === date) {
      run++;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prevDate = date;
  }

  return {
    currentStreak,
    longestStreak,
    todayCount,
    last14Days,
  };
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

  const activityLog: Record<string, number> = {};
  const allActivityDates = new Set([
    ...Object.keys(remote.activityLog ?? {}),
    ...Object.keys(local.activityLog ?? {}),
  ]);
  for (const date of allActivityDates) {
    const count = Math.max(local.activityLog?.[date] ?? 0, remote.activityLog?.[date] ?? 0);
    if (count > 0) {
      activityLog[date] = count;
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
    dailyGoal: parseDailyGoal(local.dailyGoal ?? remote.dailyGoal),
    activityLog,
  };
}
