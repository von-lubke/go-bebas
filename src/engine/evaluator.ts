import { runGoCode } from './interpreter';

export interface LessonTestCase {
  id: string;
  label: string;
  stdin?: string;
  expectedOutput: string;
  /** Optional regex patterns that must exist in the user's code (e.g., to ensure they actually used a for loop or func) */
  requiredCodePattern?: {
    regex: string;
    message: string;
  };
}

export interface TestCaseResult {
  id: string;
  label: string;
  stdin: string;
  expectedOutput: string;
  actualOutput: string;
  passed: boolean;
  error: string | null;
  executionMs: number;
}

export interface LessonEvaluationResult {
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  results: TestCaseResult[];
}

export function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+$/g, ''))
    .join('\n')
    .trim();
}

export function evaluateLessonCode(
  source: string,
  testCases: LessonTestCase[]
): LessonEvaluationResult {
  const results: TestCaseResult[] = testCases.map((tc) => {
    const run = runGoCode(source, tc.stdin ?? '');

    if (run.error) {
      return {
        id: tc.id,
        label: tc.label,
        stdin: tc.stdin ?? '',
        expectedOutput: tc.expectedOutput,
        actualOutput: run.stdout,
        passed: false,
        error: run.error,
        executionMs: run.executionMs,
      };
    }

    if (tc.requiredCodePattern) {
      const re = new RegExp(tc.requiredCodePattern.regex, 'm');
      if (!re.test(source)) {
        return {
          id: tc.id,
          label: tc.label,
          stdin: tc.stdin ?? '',
          expectedOutput: tc.expectedOutput,
          actualOutput: run.stdout,
          passed: false,
          error: tc.requiredCodePattern.message,
          executionMs: run.executionMs,
        };
      }
    }

    const normExpected = normalizeOutput(tc.expectedOutput);
    const normActual = normalizeOutput(run.stdout);
    const passed = normActual === normExpected;

    return {
      id: tc.id,
      label: tc.label,
      stdin: tc.stdin ?? '',
      expectedOutput: tc.expectedOutput,
      actualOutput: run.stdout,
      passed,
      error: null,
      executionMs: run.executionMs,
    };
  });

  const passedCount = results.filter((r) => r.passed).length;
  return {
    allPassed: passedCount === results.length && results.length > 0,
    passedCount,
    totalCount: results.length,
    results,
  };
}
