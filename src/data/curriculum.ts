import { CHAPTERS_PART_1 } from './chaptersPart1';
import { CHAPTERS_PART_2 } from './chaptersPart2';
import { CHAPTERS_PART_3 } from './chaptersPart3';
import { Chapter, Lesson } from './types';

const RAW_CHAPTERS: Chapter[] = [...CHAPTERS_PART_1, ...CHAPTERS_PART_2, ...CHAPTERS_PART_3];

let lessonSeq = 1;
export const CURRICULUM_CHAPTERS: Chapter[] = RAW_CHAPTERS.map((chapter) => ({
  ...chapter,
  lessons: chapter.lessons.map((lesson) => ({
    ...lesson,
    number: lessonSeq++,
  })),
}));

export const ALL_LESSONS: Lesson[] = CURRICULUM_CHAPTERS.flatMap((c) => c.lessons);

export const TOTAL_COURSE_XP: number = ALL_LESSONS.reduce((acc, l) => acc + l.xp, 0);

export function getLessonById(id: string): Lesson | undefined {
  return ALL_LESSONS.find((l) => l.id === id);
}

export function getChapterForLesson(lessonId: string): Chapter | undefined {
  return CURRICULUM_CHAPTERS.find((c) => c.lessons.some((l) => l.id === lessonId));
}

export function getNextLesson(lessonId: string): Lesson | undefined {
  const idx = ALL_LESSONS.findIndex((l) => l.id === lessonId);
  if (idx === -1 || idx >= ALL_LESSONS.length - 1) return undefined;
  return ALL_LESSONS[idx + 1];
}

export function getPrevLesson(lessonId: string): Lesson | undefined {
  const idx = ALL_LESSONS.findIndex((l) => l.id === lessonId);
  if (idx <= 0) return undefined;
  return ALL_LESSONS[idx - 1];
}

export function getFirstIncompleteLesson(completedIds: string[]): Lesson {
  const found = ALL_LESSONS.find((l) => !completedIds.includes(l.id));
  return found ?? ALL_LESSONS[0];
}
