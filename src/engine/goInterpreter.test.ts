import test from 'node:test';
import assert from 'node:assert/strict';
import { runGoCode } from './interpreter';
import { evaluateLessonCode } from './evaluator';
import { ALL_LESSONS } from '../data/curriculum';
import { CHEATSHEET_ENTRIES, PLAYGROUND_TEMPLATES } from '../data/playgroundTemplates';
import { calculateLevel, DEFAULT_PROGRESS, markLessonCompleted, mergeProgress } from '../utils/progressStore';
import { getGoSuggestions, getInlineGhostText } from '../utils/goAutocomplete';
import { getGoErrorHint } from '../utils/goDiagnostics';

test('Go interpreter: basic arithmetic, integer division, and printf formatting', () => {
  const code = `
package main
import "fmt"
func main() {
    a := 17
    b := 5
    fmt.Printf("%d / %d = %d sisa %d (%.2f)\\n", a, b, a/b, a%b, float64(a)/float64(b))
}`;
  const res = runGoCode(code);
  assert.equal(res.error, null);
  assert.equal(res.stdout.trim(), '17 / 5 = 3 sisa 2 (3.40)');
});

test('Go interpreter: closures, defer LIFO order, and variadic spread', () => {
  const code = `
package main
import "fmt"

func sum(nums ...int) int {
    total := 0
    for _, n := range nums {
        total += n
    }
    return total
}

func makeCounter() func() int {
    c := 0
    return func() int {
        c++
        return c
    }
}

func main() {
    defer fmt.Println("first-deferred")
    defer fmt.Println("second-deferred")
    s := []int{1, 2, 3, 4}
    fmt.Println(sum(s...))
    next := makeCounter()
    fmt.Println(next(), next())
}`;
  const res = runGoCode(code);
  assert.equal(res.error, null);
  assert.equal(res.stdout.trim(), '10\n1 2\nsecond-deferred\nfirst-deferred');
});

test('Go interpreter: infinite loop guard triggers friendly runtime error', () => {
  const code = `
package main
func main() {
    for {
    }
}`;
  const res = runGoCode(code);
  assert.ok(res.error !== null);
  assert.match(res.error!, /infinite loop/i);
});

test('Go interpreter: syntax error returns line number', () => {
  const code = `
package main
import "fmt"
func main() {
    fmt.Println("unclosed string
}`;
  const res = runGoCode(code);
  assert.ok(res.error !== null);
  assert.match(res.error!, /Baris 5/);
});

test('Curriculum integrity: all 32 lessons exist and have sequential numbering', () => {
  assert.equal(ALL_LESSONS.length, 32);
  ALL_LESSONS.forEach((lesson, idx) => {
    assert.equal(lesson.number, idx + 1, `Lesson ${lesson.id} should be number ${idx + 1}`);
  });
});

test('All coding lessons: official solutionCode passes 100% of testCases and starterCode fails', () => {
  for (const lesson of ALL_LESSONS) {
    if (lesson.kind === 'quiz') {
      assert.ok(lesson.questions.length >= 3, `Quiz ${lesson.id} should have at least 3 questions`);
      continue;
    }

    const solEval = evaluateLessonCode(lesson.solutionCode, lesson.testCases);
    assert.equal(
      solEval.allPassed,
      true,
      `Solution for lesson ${lesson.id} failed: ${JSON.stringify(solEval.results)}`
    );

    const starterEval = evaluateLessonCode(lesson.starterCode, lesson.testCases);
    assert.equal(
      starterEval.allPassed,
      false,
      `Starter code for lesson ${lesson.id} should NOT already pass all tests`
    );
  }
});

test('All playground templates and cheatsheet snippets run cleanly with zero errors', () => {
  for (const tpl of PLAYGROUND_TEMPLATES) {
    const res = runGoCode(tpl.code, tpl.stdin ?? '');
    assert.equal(res.error, null, `Template ${tpl.id} failed: ${res.error}`);
    assert.ok(res.stdout.trim().length > 0, `Template ${tpl.id} produced empty output`);
  }

  for (const entry of CHEATSHEET_ENTRIES) {
    const res = runGoCode(entry.code);
    assert.equal(res.error, null, `Cheatsheet ${entry.id} failed: ${res.error}`);
    assert.ok(res.stdout.trim().length > 0, `Cheatsheet ${entry.id} produced empty output`);
  }
});

test('Progress store: markLessonCompleted is idempotent and level calculation is accurate', () => {
  const first = markLessonCompleted(DEFAULT_PROGRESS, 'go-01-halo', 15);
  assert.equal(first.newlyEarnedXp, 15);
  assert.equal(first.next.xp, 15);
  assert.deepEqual(first.next.completedLessonIds, ['go-01-halo']);

  const duplicate = markLessonCompleted(first.next, 'go-01-halo', 15);
  assert.equal(duplicate.newlyEarnedXp, 0);
  assert.equal(duplicate.next.xp, 15);

  assert.deepEqual(calculateLevel(0), { level: 1, currentXpInLevel: 0, xpForNextLevel: 120 });
  assert.deepEqual(calculateLevel(250), { level: 3, currentXpInLevel: 10, xpForNextLevel: 120 });
});

test('Progress store: mergeProgress unions completed lessons, recalculates XP, and preserves savedCode', () => {
  const local = {
    completedLessonIds: ['go-01-halo', 'go-02-komentar-output'],
    xp: 35,
    savedCode: { 'go-01-halo': 'local-code-1' },
    lastLessonId: 'go-02-komentar-output',
    theme: 'dark' as const,
  };
  const remote = {
    completedLessonIds: ['go-01-halo', 'go-03-kuis-dasar'],
    xp: 35,
    savedCode: { 'go-01-halo': 'remote-code-1', 'go-03-kuis-dasar': 'remote-code-3' },
    lastLessonId: 'go-03-kuis-dasar',
    theme: 'light' as const,
  };
  const xpById = { 'go-01-halo': 15, 'go-02-komentar-output': 20, 'go-03-kuis-dasar': 20 };

  const merged = mergeProgress(local, remote, xpById);
  assert.deepEqual(new Set(merged.completedLessonIds), new Set(['go-01-halo', 'go-02-komentar-output', 'go-03-kuis-dasar']));
  assert.equal(merged.xp, 55);
  assert.equal(merged.savedCode['go-01-halo'], 'local-code-1');
  assert.equal(merged.savedCode['go-03-kuis-dasar'], 'remote-code-3');
  assert.equal(merged.theme, 'dark');
});

test('Go autocomplete: scopes suggestions by chapter, supports local vars and inline ghost text', () => {
  // Bab 1 should suggest fmt.Println/Print, but NOT fmt.Scan (Bab 3) or fmt.Errorf (Bab 6)
  const code1 = 'package main\nfunc main() {\n    fmt.\n}';
  const cursor1 = code1.indexOf('fmt.') + 'fmt.'.length;
  const bab1 = getGoSuggestions(code1, cursor1, false, { chapterNumber: 1 });
  assert.ok(bab1.items.some((i) => i.label === 'Println'));
  assert.ok(!bab1.items.some((i) => i.label === 'Scan'));
  assert.ok(!bab1.items.some((i) => i.label === 'Errorf'));

  // Bab 1 should NOT suggest goroutine/channel/interface keywords
  const codeKw = 'package main\nfunc main() {\n    ch\n}';
  const cursorKw = codeKw.indexOf('    ch') + '    ch'.length;
  const bab1Kw = getGoSuggestions(codeKw, cursorKw, false, { chapterNumber: 1 });
  assert.ok(!bab1Kw.items.some((i) => i.label === 'chan'));
  const bab9Kw = getGoSuggestions(codeKw, cursorKw, false, { chapterNumber: 9 });
  assert.ok(bab9Kw.items.some((i) => i.label === 'chan'));

  // Inline ghost text suffix for fmt.Pr -> intln()
  const codeGhost = 'package main\nfunc main() {\n    fmt.Pr\n}';
  const cursorGhost = codeGhost.indexOf('fmt.Pr') + 'fmt.Pr'.length;
  const resGhost = getGoSuggestions(codeGhost, cursorGhost, false, { chapterNumber: 1 });
  assert.equal(getInlineGhostText(codeGhost, resGhost, 0), 'intln()');

  // Local variable suggestion
  const code2 = 'package main\nfunc main() {\n    totalSkor := 100\n    tot\n}';
  const cursor2 = code2.indexOf('    tot') + '    tot'.length;
  const res2 = getGoSuggestions(code2, cursor2, false, { chapterNumber: 2 });
  assert.ok(res2.items.some((i) => i.label === 'totalSkor' && i.kind === 'var'));
});

test('Go diagnostics: returns actionable Indonesian fix hints for common errors', () => {
  const missingImport = getGoErrorHint("Baris 4: Variabel 'fmt' belum dideklarasikan", 'package main\nfunc main() { fmt.Println(1) }');
  assert.match(missingImport.title, /fmt/);
  assert.match(missingImport.example ?? '', /import "fmt"/);

  const loopHint = getGoErrorHint('Batas iterasi terlampaui (infinite loop)', 'for {}');
  assert.match(loopHint.title, /infinite loop/i);
});


