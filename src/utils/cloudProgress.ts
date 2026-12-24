import { supabase } from '../lib/supabase';
import {
  DEFAULT_PROGRESS,
  mergeProgress,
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
  updated_at?: string | null;
}

export interface CloudProgressSnapshot {
  progress: UserProgress;
  updatedAt: string | null;
}

export interface CloudClient {
  from: NonNullable<typeof supabase>['from'];
}

export async function fetchCloudProgress(
  userId: string,
  client: CloudClient | null = supabase,
): Promise<CloudProgressSnapshot | null> {
  if (!client) return null;

  const { data, error } = await client
    .from('user_progress')
    .select('user_id, completed_lesson_ids, xp, saved_code, last_lesson_id, theme, updated_at')
    .eq('user_id', userId)
    .maybeSingle<UserProgressRow>();

  if (error) {
    throw error;
  }

  if (!data) return null;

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
    },
    updatedAt: typeof data.updated_at === 'string' ? data.updated_at : null,
  };
}

function toProgressFields(progress: UserProgress) {
  return {
    completed_lesson_ids: progress.completedLessonIds,
    xp: progress.xp,
    saved_code: progress.savedCode,
    last_lesson_id: progress.lastLessonId,
    theme: progress.theme,
  };
}

function toRowPayload(userId: string, progress: UserProgress) {
  return {
    user_id: userId,
    ...toProgressFields(progress),
  };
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
    const { data: updatedRow, error: updateError } = await client
      .from('user_progress')
      .update(toProgressFields(progress))
      .eq('user_id', userId)
      .eq('updated_at', expectedUpdatedAt)
      .select('updated_at')
      .maybeSingle<{ updated_at: string }>();

    if (updateError) {
      throw updateError;
    }

    if (updatedRow) {
      return {
        progress,
        updatedAt: updatedRow.updated_at,
      };
    }

    const latest = await fetchCloudProgress(userId, client);
    const merged = mergeProgress(progress, latest?.progress ?? null, lessonXpById);
    if (latest?.updatedAt) {
      const { data: retriedRow, error: retryError } = await client
        .from('user_progress')
        .update(toProgressFields(merged))
        .eq('user_id', userId)
        .eq('updated_at', latest.updatedAt)
        .select('updated_at')
        .maybeSingle<{ updated_at: string }>();

      if (retryError) {
        throw retryError;
      }

      if (retriedRow) {
        return {
          progress: merged,
          updatedAt: retriedRow.updated_at,
        };
      }
    }

    const { data: insertedRow, error: upsertError } = await client
      .from('user_progress')
      .upsert(toRowPayload(userId, merged), { onConflict: 'user_id' })
      .select('updated_at')
      .single<{ updated_at: string }>();

    if (upsertError) {
      throw upsertError;
    }

    return {
      progress: merged,
      updatedAt: insertedRow.updated_at,
    };
  }

  const { data, error } = await client
    .from('user_progress')
    .upsert(toRowPayload(userId, progress), { onConflict: 'user_id' })
    .select('updated_at')
    .single<{ updated_at: string }>();

  if (error) {
    throw error;
  }

  return {
    progress,
    updatedAt: data.updated_at,
  };
}
