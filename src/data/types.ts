import { LessonTestCase } from '../engine/evaluator';

export type LessonKind = 'lesson' | 'challenge' | 'quiz';

export interface LessonSection {
  heading?: string;
  body: string;
  codeExample?: string;
  codeCaption?: string;
}

export interface QuizQuestion {
  prompt: string;
  codeSnippet?: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface BaseLesson {
  id: string;
  number: number;
  chapterId: string;
  title: string;
  summary: string;
  kind: LessonKind;
  xp: number;
  estimatedMinutes: number;
}

export interface CodingLesson extends BaseLesson {
  kind: 'lesson' | 'challenge';
  sections: LessonSection[];
  taskTitle: string;
  taskSteps: string[];
  starterCode: string;
  solutionCode: string;
  hints: string[];
  defaultStdin?: string;
  testCases: LessonTestCase[];
}

export interface QuizLesson extends BaseLesson {
  kind: 'quiz';
  intro: string;
  questions: QuizQuestion[];
}

export type Lesson = CodingLesson | QuizLesson;

export interface Chapter {
  id: string;
  number: number;
  title: string;
  subtitle: string;
  lessons: Lesson[];
}

export interface PlaygroundTemplate {
  id: string;
  title: string;
  category: string;
  description: string;
  code: string;
  stdin?: string;
}

export interface CheatsheetEntry {
  id: string;
  category: string;
  title: string;
  description: string;
  code: string;
}
