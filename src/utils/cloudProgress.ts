import { supabase } from '../lib/supabase';
import {
  DEFAULT_PROGRESS,
  mergeProgress,
  parseActivityLog,
  parseDailyGoal,
  parseSavedCode,
  UserProgress,
} from './progressStore';

interface UserProgressRow {
  user_id: string;
  completed_lesson_ids: string[] | null;
  xp: number | null;
  saved_code: unknown;
  last_lesson_id: string | null;
  theme: string | null;
  daily_goal?: number | null;
  activity_log?: unknown;
  updated_at?: string | null;
}

export interface CloudProgressSnapshot {
  progress: UserProgress;
  updatedAt: string | null;
}

export interface CloudClient {
  from: NonNullable<typeof supabase>['from'];
}

const FULL_SELECT =
  'user_id, completed_lesson_ids, xp, saved_code, last_lesson_id, theme, daily_goal, activity_log, updated_at';
const LEGACY_SELECT =
  'user_id, completed_lesson_ids, xp, saved_code, last_lesson_id, theme, updated_at';

function isMissingActivityColumnError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { code?: unknown; message?: unknown; details?: unknown };
  const code = typeof e.code === 'string' ? e.code : '';
  const msg = `${typeof e.message === 'string' ? e.message : ''} ${typeof e.details === 'string' ? e.details : ''}`.toLowerCase();
  return (
    code === '42703' ||
    code === 'PGRST204' ||
    msg.includes('daily_goal') ||
    msg.includes('activity_log')
  );
}

function rowToSnapshot(data: UserProgressRow): CloudProgressSnapshot {
  return {
    progress: {
      completedLessonIds: Array.isArray(data.completed_lesson_ids)
        ? data.completed_lesson_ids
        : [],
      xp: typeof data.xp === 'number' ? data.xp : 0,
      savedCode: parseSavedCode(data.saved_code),
      lastLessonId:
        typeof data.last_lesson_id === 'string' && data.last_lesson_id.length > 0
          ? data.last_lesson_id
          : DEFAULT_PROGRESS.lastLessonId,
      theme: data.theme === 'dark' ? 'dark' : 'light',
      dailyGoal: parseDailyGoal(data.daily_goal),
      activityLog: parseActivityLog(data.activity_log),
    },
    updatedAt: typeof data.updated_at === 'string' ? data.updated_at : null,
  };
}

export async function fetchCloudProgress(
  userId: string,
  client: CloudClient | null = supabase,
): Promise<CloudProgressSnapshot | null> {
  if (!client) return null;

  const { data, error } = await client
    .from('user_progress')
    .select(FULL_SELECT)
    .eq('user_id', userId)
    .maybeSingle<UserProgressRow>();

  if (error) {
    if (!isMissingActivityColumnError(error)) {
      throw error;
    }
    const legacy = await client
      .from('user_progress')
      .select(LEGACY_SELECT)
      .eq('user_id', userId)
      .maybeSingle<UserProgressRow>();
    if (legacy.error) throw legacy.error;
    return legacy.data ? rowToSnapshot(legacy.data) : null;
  }

  return data ? rowToSnapshot(data) : null;
}

function toProgressFields(progress: UserProgress, includeActivityColumns: boolean) {
  const base = {
    completed_lesson_ids: progress.completedLessonIds,
    xp: progress.xp,
    saved_code: progress.savedCode,
    last_lesson_id: progress.lastLessonId,
    theme: progress.theme,
  };
  if (!includeActivityColumns) {
    return base;
  }
  return {
    ...base,
    daily_goal: progress.dailyGoal,
    activity_log: progress.activityLog,
  };
}

function toRowPayload(
  userId: string,
  progress: UserProgress,
  includeActivityColumns: boolean,
) {
  return {
    user_id: userId,
    ...toProgressFields(progress, includeActivityColumns),
  };
}

async function runWriteWithColumnFallback<T>(
  operation: (includeActivityColumns: boolean) => Promise<{ data: T; error: unknown }>,
): Promise<T> {
  const first = await operation(true);
  if (!first.error) {
    return first.data;
  }
  if (!isMissingActivityColumnError(first.error)) {
    throw first.error;
  }
  const fallback = await operation(false);
  if (fallback.error) {
    throw fallback.error;
  }
  return fallback.data;
}

export async function upsertCloudProgress(
  userId: string,
  progress: UserProgress,
  expectedUpdatedAt?: string | null,
  lessonXpById?: Record<string, number>,
  client: CloudClient | null = supabase,
): Promise<CloudProgressSnapshot | null> {
  if (!client) return null;

  if (expectedUpdatedAt) {
    const updatedRow = await runWriteWithColumnFallback(async (includeActivity) => {
      return await client
        .from('user_progress')
        .update(toProgressFields(progress, includeActivity))
        .eq('user_id', userId)
        .eq('updated_at', expectedUpdatedAt)
        .select('updated_at')
        .maybeSingle<{ updated_at: string }>();
    });

    if (updatedRow) {
      return {
        progress,
        updatedAt: updatedRow.updated_at,
      };
    }

    const latest = await fetchCloudProgress(userId, client);
    const merged = mergeProgress(progress, latest?.progress ?? null, lessonXpById);
    if (latest?.updatedAt) {
      const retriedRow = await runWriteWithColumnFallback(async (includeActivity) => {
        return await client
          .from('user_progress')
          .update(toProgressFields(merged, includeActivity))
          .eq('user_id', userId)
          .eq('updated_at', latest.updatedAt!)
          .select('updated_at')
          .maybeSingle<{ updated_at: string }>();
      });

      if (retriedRow) {
        return {
          progress: merged,
          updatedAt: retriedRow.updated_at,
        };
      }
    }

    const insertedRow = await runWriteWithColumnFallback(async (includeActivity) => {
      return await client
        .from('user_progress')
        .upsert(toRowPayload(userId, merged, includeActivity), { onConflict: 'user_id' })
        .select('updated_at')
        .single<{ updated_at: string }>();
    });

    return {
      progress: merged,
      updatedAt: insertedRow?.updated_at ?? null,
    };
  }

  const data = await runWriteWithColumnFallback(async (includeActivity) => {
    return await client
      .from('user_progress')
      .upsert(toRowPayload(userId, progress, includeActivity), { onConflict: 'user_id' })
      .select('updated_at')
      .single<{ updated_at: string }>();
  });

  return {
    progress,
    updatedAt: data?.updated_at ?? null,
  };
}
