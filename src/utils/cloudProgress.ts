import { supabase } from '../lib/supabase';
import { DEFAULT_PROGRESS, UserProgress } from './progressStore';

interface UserProgressRow {
  user_id: string;
  completed_lesson_ids: string[] | null;
  xp: number | null;
  saved_code: Record<string, string> | null;
  last_lesson_id: string | null;
  theme: string | null;
  updated_at?: string;
}

export async function fetchCloudProgress(userId: string): Promise<UserProgress | null> {
  if (!supabase) return null;

  const { data, error } = await supabase
    .from('user_progress')
    .select('user_id, completed_lesson_ids, xp, saved_code, last_lesson_id, theme')
    .eq('user_id', userId)
    .maybeSingle<UserProgressRow>();

  if (error) {
    throw error;
  }

  if (!data) return null;

  return {
    completedLessonIds: Array.isArray(data.completed_lesson_ids)
      ? data.completed_lesson_ids
      : [],
    xp: typeof data.xp === 'number' ? data.xp : 0,
    savedCode:
      data.saved_code && typeof data.saved_code === 'object' ? data.saved_code : {},
    lastLessonId:
      typeof data.last_lesson_id === 'string' && data.last_lesson_id.length > 0
        ? data.last_lesson_id
        : DEFAULT_PROGRESS.lastLessonId,
    theme: data.theme === 'dark' ? 'dark' : 'light',
  };
}

export async function upsertCloudProgress(
  userId: string,
  progress: UserProgress,
): Promise<void> {
  if (!supabase) return;

  const { error } = await supabase.from('user_progress').upsert(
    {
      user_id: userId,
      completed_lesson_ids: progress.completedLessonIds,
      xp: progress.xp,
      saved_code: progress.savedCode,
      last_lesson_id: progress.lastLessonId,
      theme: progress.theme,
    },
    { onConflict: 'user_id' },
  );

  if (error) {
    throw error;
  }
}
