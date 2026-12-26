import test from 'node:test';
import assert from 'node:assert/strict';
import { runGoCode } from './interpreter';
import { evaluateLessonCode } from './evaluator';
import { ALL_LESSONS, CURRICULUM_CHAPTERS } from '../data/curriculum';
import { CHEATSHEET_ENTRIES, PLAYGROUND_TEMPLATES } from '../data/playgroundTemplates';
import {
  calculateLevel,
  computeStreakStats,
  DEFAULT_PROGRESS,
  markLessonCompleted,
  mergeProgress,
  parseSavedCode,
  recordDailyActivity,
} from '../utils/progressStore';
import { CloudClient, fetchCloudProgress, upsertCloudProgress } from '../utils/cloudProgress';
import { getGoSuggestions, getInlineGhostText } from '../utils/goAutocomplete';
import { getGoErrorHint } from '../utils/goDiagnostics';
import { computeOutputDiff } from '../utils/outputDiff';
import { formatGoCode } from '../utils/goFormat';
import {
  buildAppUrl,
  buildPlaygroundShareUrl,
  decodeBase64Url,
  encodeBase64Url,
  parseAppUrlState,
} from '../utils/urlState';
import {
  clearConfetti,
  createBurstParticles,
  launchCelebrationConfetti,
} from '../utils/confetti';
import {
  isSoundEnabled,
  playErrorSound,
  playSoundTogglePreview,
  playSuccessSound,
  resetAudioContextForTest,
  setSoundEnabled,
} from '../utils/soundEffects';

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

test('Go interpreter: native allocation fuel limits protect against huge strings.Repeat and make', () => {
  const repeatRes = runGoCode(`
package main
import (
    "fmt"
    "strings"
)
func main() {
    fmt.Println(len(strings.Repeat("a", 5000000)))
}`);
  assert.ok(repeatRes.error !== null);
  assert.match(repeatRes.error!, /Batas eksekusi/i);

  const makeRes = runGoCode(`
package main
func main() {
    s := make([]int, 5000000)
    _ = s
}`);
  assert.ok(makeRes.error !== null);
  assert.match(makeRes.error!, /Batas eksekusi/i);
});

test('Go interpreter: open empty channel receive triggers deadlock while closed channel yields zero + false', () => {
  const deadlockRes = runGoCode(`
package main
import "fmt"
func main() {
    ch := make(chan int)
    v := <-ch
    fmt.Println(v)
}`);
  assert.ok(deadlockRes.error !== null);
  assert.match(deadlockRes.error!, /deadlock/i);

  const closedRes = runGoCode(`
package main
import "fmt"
func main() {
    ch := make(chan int, 1)
    ch <- 42
    close(ch)
    a, ok1 := <-ch
    b, ok2 := <-ch
    fmt.Println(a, ok1, b, ok2)
}`);
  assert.equal(closedRes.error, null);
  assert.equal(closedRes.stdout.trim(), '42 true 0 false');
});

test('Go typechecker: catches type mismatches, mismatched return types, and dead-branch undefined identifiers', () => {
  const assignMismatch = runGoCode('package main\nfunc main() {\n\tx := 10\n\tx = "halo"\n\t_ = x\n}');
  assert.equal(assignMismatch.errorCode, 'TYPE_MISMATCH');

  const deadBranch = runGoCode('package main\nfunc main() {\n\tif false {\n\t\t_ = tidakAda\n\t}\n}');
  assert.equal(deadBranch.errorCode, 'UNDEFINED_IDENT');

  const returnMismatch = runGoCode('package main\nfunc f() int {\n\treturn "salah"\n}\nfunc main() { _ = f() }');
  assert.equal(returnMismatch.errorCode, 'TYPE_MISMATCH');

  const validFloat = runGoCode('package main\nimport "fmt"\nfunc main() {\n\tr := 10.0\n\tr = 5\n\tfmt.Println(r)\n}');
  assert.equal(validFloat.error, null);
  assert.equal(validFloat.stdout.trim(), '5');

  const namedType = runGoCode('package main\nimport "fmt"\ntype Skor int\nfunc main() {\n\tvar s Skor = 10\n\tfmt.Println(s, Skor(25))\n}');
  assert.equal(namedType.error, null);
  assert.equal(namedType.stdout.trim(), '10 25');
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

test('Curriculum integrity: all 12 chapters and 51 lessons exist with sequential numbering and unique IDs', () => {
  assert.equal(CURRICULUM_CHAPTERS.length, 12);
  assert.equal(ALL_LESSONS.length, 51);
  const ids = new Set<string>();
  ALL_LESSONS.forEach((lesson, idx) => {
    assert.equal(lesson.number, idx + 1, `Lesson ${lesson.id} should be number ${idx + 1}`);
    assert.equal(ids.has(lesson.id), false, `Duplicate lesson id ${lesson.id}`);
    ids.add(lesson.id);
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

test('Lesson evaluator: AST structural checks reject comments or hardcoded strings mimicking syntax', () => {
  const cheatCode = `
package main
import "fmt"
func main() {
    // for i := 0; i < 5; i++ {}
    _ = "for loop"
    fmt.Println(15)
}`;
  const res = evaluateLessonCode(cheatCode, [
    {
      id: 'tc-ast',
      label: 'For loop required',
      expectedOutput: '15',
      requiredCodeCheck: {
        ast: { kind: 'forLoop' },
        message: 'Gunakan perulangan for untuk menghitung jumlah.',
      },
    },
  ]);
  assert.equal(res.allPassed, false);
  assert.equal(res.results[0].error, 'Gunakan perulangan for untuk menghitung jumlah.');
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

test('Progress store: mergeProgress unions completed lessons, recalculates XP, and merges savedCode via LWW timestamp', () => {
  const local = {
    completedLessonIds: ['go-01-halo', 'go-02-komentar-output'],
    xp: 35,
    savedCode: {
      'go-01-halo': { code: 'local-stale-code-1', updatedAt: 1000 },
      'go-02-komentar-output': { code: 'local-newer-code-2', updatedAt: 3000 },
    },
    lastLessonId: 'go-02-komentar-output',
    theme: 'dark' as const,
    dailyGoal: 3 as const,
    activityLog: { '2026-12-25': 2, '2026-12-26': 1 },
  };
  const remote = {
    completedLessonIds: ['go-01-halo', 'go-03-kuis-dasar'],
    xp: 35,
    savedCode: {
      'go-01-halo': { code: 'remote-newer-code-1', updatedAt: 2000 },
      'go-02-komentar-output': { code: 'remote-older-code-2', updatedAt: 1500 },
      'go-03-kuis-dasar': { code: 'remote-code-3', updatedAt: 1800 },
    },
    lastLessonId: 'go-03-kuis-dasar',
    theme: 'light' as const,
    dailyGoal: 5 as const,
    activityLog: { '2026-12-25': 4, '2026-12-24': 1 },
  };
  const xpById = { 'go-01-halo': 15, 'go-02-komentar-output': 20, 'go-03-kuis-dasar': 20 };

  const merged = mergeProgress(local, remote, xpById);
  assert.deepEqual(new Set(merged.completedLessonIds), new Set(['go-01-halo', 'go-02-komentar-output', 'go-03-kuis-dasar']));
  assert.equal(merged.xp, 55);
  assert.equal(merged.savedCode['go-01-halo']?.code, 'remote-newer-code-1');
  assert.equal(merged.savedCode['go-02-komentar-output']?.code, 'local-newer-code-2');
  assert.equal(merged.savedCode['go-03-kuis-dasar']?.code, 'remote-code-3');
  assert.equal(merged.theme, 'dark');
  assert.deepEqual(merged.activityLog, { '2026-12-24': 1, '2026-12-25': 4, '2026-12-26': 1 });

  const legacyParsed = parseSavedCode({
    'go-01-halo': 'legacy-string',
    'go-02-komentar-output': { code: 'valid', updatedAt: 500 },
    invalid: 123,
  });
  assert.deepEqual(legacyParsed, {
    'go-01-halo': { code: 'legacy-string', updatedAt: 0 },
    'go-02-komentar-output': { code: 'valid', updatedAt: 500 },
  });
});

test('Cloud progress: fetchCloudProgress and upsertCloudProgress resolve concurrent update conflict via LWW', async () => {
  let row = {
    user_id: 'user-1',
    completed_lesson_ids: ['go-01-halo'],
    xp: 15,
    saved_code: {
      'go-01-halo': { code: 'cloud-newer-1', updatedAt: 5000 },
      'go-02-komentar-output': { code: 'cloud-only-2', updatedAt: 4000 },
    },
    last_lesson_id: 'go-02-komentar-output',
    theme: 'light',
    updated_at: '2026-12-23T12:00:00Z',
  };

  const fakeClient: CloudClient = {
    from: (() => ({
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: row, error: null }),
        }),
      }),
      update: (fields: Record<string, unknown>) => ({
        eq: (_col1: string, uid: string) => ({
          eq: (_col2: string, expectedAt: string) => ({
            select: () => ({
              maybeSingle: async () => {
                if (uid !== row.user_id || expectedAt !== row.updated_at) {
                  return { data: null, error: null };
                }
                row = {
                  ...row,
                  ...(fields as typeof row),
                  updated_at: '2026-12-23T12:05:00Z',
                };
                return { data: { updated_at: row.updated_at }, error: null };
              },
            }),
          }),
        }),
      }),
      upsert: (payload: Record<string, unknown>) => ({
        select: () => ({
          single: async () => {
            row = { ...(payload as typeof row), updated_at: '2026-12-23T12:06:00Z' };
            return { data: { updated_at: row.updated_at }, error: null };
          },
        }),
      }),
    })) as unknown as CloudClient['from'],
  };

  const fetched = await fetchCloudProgress('user-1', fakeClient);
  assert.equal(fetched?.updatedAt, '2026-12-23T12:00:00Z');

  const localStaleEdit = {
    completedLessonIds: ['go-01-halo'],
    xp: 15,
    savedCode: {
      'go-01-halo': { code: 'local-older-1', updatedAt: 1000 },
      'go-03-kuis-dasar': { code: 'local-new-3', updatedAt: 6000 },
    },
    lastLessonId: 'go-03-kuis-dasar',
    theme: 'dark' as const,
    dailyGoal: 3 as const,
    activityLog: {},
  };

  const res = await upsertCloudProgress(
    'user-1',
    localStaleEdit,
    '2026-12-23T11:50:00Z',
    { 'go-01-halo': 15 },
    fakeClient,
  );

  assert.equal(res?.updatedAt, '2026-12-23T12:05:00Z');
  assert.equal(res?.progress.savedCode['go-01-halo']?.code, 'cloud-newer-1');
  assert.equal(res?.progress.savedCode['go-02-komentar-output']?.code, 'cloud-only-2');
  assert.equal(res?.progress.savedCode['go-03-kuis-dasar']?.code, 'local-new-3');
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

test('Go diagnostics: returns actionable Indonesian fix hints via structured error codes', () => {
  const missingFmtRun = runGoCode('package main\nfunc main() { fmt.Println(1) }');
  assert.equal(missingFmtRun.errorCode, 'MISSING_IMPORT');
  const missingImport = getGoErrorHint({
    error: missingFmtRun.error!,
    errorCode: missingFmtRun.errorCode,
    errorMeta: missingFmtRun.errorMeta,
  });
  assert.match(missingImport.title, /fmt/);
  assert.match(missingImport.example ?? '', /import "fmt"/);

  const loopRun = runGoCode('package main\nfunc main() { for {} }');
  assert.equal(loopRun.errorCode, 'EXECUTION_LIMIT');
  const loopHint = getGoErrorHint({
    error: loopRun.error!,
    errorCode: loopRun.errorCode,
    errorMeta: loopRun.errorMeta,
  });
  assert.match(loopHint.title, /infinite loop/i);

  const divZeroRun = runGoCode('package main\nfunc main() { _ = 10 / 0 }');
  assert.equal(divZeroRun.errorCode, 'DIVIDE_BY_ZERO');
  const divZeroHint = getGoErrorHint({
    error: divZeroRun.error!,
    errorCode: divZeroRun.errorCode,
  });
  assert.match(divZeroHint.title, /nol/i);

  const deadlockRun = runGoCode('package main\nfunc main() { ch := make(chan int); _ = <-ch }');
  assert.equal(deadlockRun.errorCode, 'DEADLOCK');
  const deadlockHint = getGoErrorHint({
    error: deadlockRun.error!,
    errorCode: deadlockRun.errorCode,
  });
  assert.match(deadlockHint.title, /deadlock/i);
});

test('Confetti engine: creates valid burst particles and safely handles non-DOM and reduced-motion environments', () => {
  const particles = createBurstParticles(100, 200, 25, -Math.PI / 2, 0.6, 400, 800);
  assert.equal(particles.length, 25);
  for (const p of particles) {
    assert.ok(Number.isFinite(p.vx) && Number.isFinite(p.vy));
    assert.ok(p.vy < 0, 'Upward burst particles should have negative initial vertical velocity');
    assert.ok(p.maxLife > 0);
    assert.ok(p.color.startsWith('#'));
  }

  // Safe no-op without DOM
  assert.doesNotThrow(() => launchCelebrationConfetti());
  assert.doesNotThrow(() => clearConfetti());

  const g = globalThis as unknown as { window?: unknown; document?: unknown };
  const prevWindow = g.window;
  const prevDocument = g.document;
  try {
    let appended = 0;
    let rafScheduled = 0;
    const fakeCanvas = {
      id: '',
      width: 0,
      height: 0,
      style: {} as Record<string, string>,
      parentNode: null as null | { removeChild: (el: unknown) => void },
      setAttribute: () => {},
      getContext: () => ({
        setTransform: () => {},
        clearRect: () => {},
        save: () => {},
        restore: () => {},
        translate: () => {},
        rotate: () => {},
        scale: () => {},
        fillRect: () => {},
        beginPath: () => {},
        arc: () => {},
        moveTo: () => {},
        lineTo: () => {},
        closePath: () => {},
        fill: () => {},
      }),
    };

    const children: unknown[] = [];
    g.document = {
      getElementById: () => null,
      createElement: () => fakeCanvas,
      body: {
        contains: (el: unknown) => children.includes(el),
        appendChild: (el: unknown) => {
          appended++;
          children.push(el);
          fakeCanvas.parentNode = {
            removeChild: (target: unknown) => {
              const idx = children.indexOf(target);
              if (idx >= 0) children.splice(idx, 1);
            },
          };
        },
      },
    };

    // Respects prefers-reduced-motion: reduce
    g.window = {
      innerWidth: 1280,
      innerHeight: 800,
      devicePixelRatio: 2,
      matchMedia: () => ({ matches: true }),
      addEventListener: () => {},
      removeEventListener: () => {},
      requestAnimationFrame: () => {
        rafScheduled++;
        return 1;
      },
      cancelAnimationFrame: () => {},
      setTimeout: () => 1,
      clearTimeout: () => {},
    };
    launchCelebrationConfetti({ intensity: 'normal' });
    assert.equal(appended, 0);
    assert.equal(rafScheduled, 0);

    // Launches when reduced motion is off
    (g.window as { matchMedia: () => { matches: boolean } }).matchMedia = () => ({ matches: false });
    launchCelebrationConfetti({ intensity: 'grand' });
    assert.equal(appended, 1);
    assert.equal(rafScheduled, 1);
    clearConfetti();
    assert.equal(children.length, 0);
  } finally {
    clearConfetti();
    g.window = prevWindow;
    g.document = prevDocument;
  }
});

test('Sound effects: synthesizes pass/fail audio cues and respects mute preference', () => {
  // Safe no-op without DOM/AudioContext
  assert.equal(isSoundEnabled(), true);
  assert.doesNotThrow(() => playSuccessSound('normal'));
  assert.doesNotThrow(() => playSuccessSound('grand'));
  assert.doesNotThrow(() => playErrorSound());
  assert.doesNotThrow(() => playSoundTogglePreview());

  const g = globalThis as unknown as { window?: unknown };
  const prevWindow = g.window;

  try {
    const store = new Map<string, string>();
    const startedOscs: Array<{ type: string; freq: number }> = [];
    const startedNoise: number[] = [];

    class MockAudioParam {
      value = 0;
      setValueAtTime(v: number) {
        this.value = v;
      }
      linearRampToValueAtTime() {}
      exponentialRampToValueAtTime() {}
    }

    class MockAudioNode {
      connect() {
        return this;
      }
    }

    class MockAudioContext {
      state = 'running';
      currentTime = 1.0;
      sampleRate = 44100;
      destination = new MockAudioNode();
      createGain() {
        return Object.assign(new MockAudioNode(), { gain: new MockAudioParam() });
      }
      createDynamicsCompressor() {
        return Object.assign(new MockAudioNode(), {
          threshold: new MockAudioParam(),
          knee: new MockAudioParam(),
          ratio: new MockAudioParam(),
          attack: new MockAudioParam(),
          release: new MockAudioParam(),
        });
      }
      createBiquadFilter() {
        return Object.assign(new MockAudioNode(), {
          type: 'lowpass',
          frequency: new MockAudioParam(),
          Q: new MockAudioParam(),
        });
      }
      createOscillator() {
        const osc = Object.assign(new MockAudioNode(), {
          type: 'sine',
          frequency: new MockAudioParam(),
          start: () => {
            startedOscs.push({ type: osc.type, freq: osc.frequency.value });
          },
          stop: () => {},
        });
        return osc;
      }
      createBuffer(_channels: number, length: number) {
        const arr = new Float32Array(length);
        return {
          sampleRate: this.sampleRate,
          getChannelData: () => arr,
        };
      }
      createBufferSource() {
        return Object.assign(new MockAudioNode(), {
          buffer: null,
          start: () => {
            startedNoise.push(1);
          },
          stop: () => {},
        });
      }
      resume() {
        this.state = 'running';
        return Promise.resolve();
      }
    }

    g.window = {
      AudioContext: MockAudioContext,
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => {
          store.set(k, v);
        },
      },
    };

    resetAudioContextForTest();
    assert.equal(isSoundEnabled(), true);

    playSuccessSound('normal');
    assert.equal(startedNoise.length, 1, 'Normal success sound should include subtle confetti air puff');
    assert.ok(startedOscs.length >= 9, 'Normal success sound should schedule confetti pop + 4 chime notes');

    const countBeforeGrand = startedOscs.length;
    playSuccessSound('grand');
    assert.ok(
      startedOscs.length - countBeforeGrand > 9,
      'Grand success sound should schedule extra fanfare and chord shimmer',
    );

    const countBeforeError = startedOscs.length;
    playErrorSound();
    assert.equal(startedOscs.length - countBeforeError, 4, 'Error sound should schedule 2 warm layered descending tones');

    // Mute suppresses all playback
    setSoundEnabled(false);
    assert.equal(isSoundEnabled(), false);
    const countWhenMuted = startedOscs.length;
    playSuccessSound('grand');
    playErrorSound();
    playSoundTogglePreview();
    assert.equal(startedOscs.length, countWhenMuted, 'No oscillators should start while muted');

    setSoundEnabled(true);
    assert.equal(isSoundEnabled(), true);
    playSoundTogglePreview();
    assert.equal(startedOscs.length - countWhenMuted, 2, 'Toggle preview plays a single gentle chime');
  } finally {
    resetAudioContextForTest();
    g.window = prevWindow;
  }
});

test('Lesson evaluator: propagates errorCode and errorMeta for failed runs', () => {
  const missingImport = `package main\nfunc main() {\n    fmt.Println("hi")\n}`;
  const res = evaluateLessonCode(missingImport, [
    { id: 'tc-1', label: 'Basic', expectedOutput: 'hi' },
  ]);
  assert.equal(res.allPassed, false);
  assert.equal(res.results[0].errorCode, 'MISSING_IMPORT');
  assert.equal(res.results[0].errorMeta?.pkg, 'fmt');
  assert.equal(res.results[0].errorMeta?.line, 3);
});

test('Output diff: highlights character changes and detects casing/whitespace hints', () => {
  const casing = computeOutputDiff('Halo, Go!', 'halo, go!');
  assert.equal(casing.lines[0].equal, false);
  assert.match(casing.hint ?? '', /kapitalisasi/i);

  const spacing = computeOutputDiff('Go Lang', 'GoLang');
  assert.match(spacing.hint ?? '', /spasi/i);

  const partial = computeOutputDiff('Halo, Go!', 'Halo, World!');
  assert.deepEqual(
    partial.lines[0].actualSegments.filter((s) => s.changed).map((s) => s.text),
    ['World'],
  );
  assert.deepEqual(
    partial.lines[0].expectedSegments.filter((s) => s.changed).map((s) => s.text),
    ['Go'],
  );
});

test('Go formatter: normalizes indentation idempotently while preserving strings and switch cases', () => {
  const messy = `package main
import "fmt"
func main(){
x := "{not a brace}"
switch x {
    case "a":
fmt.Println(x)
    default:
fmt.Println("ok")
}
}`;
  const formatted = formatGoCode(messy);
  assert.equal(formatGoCode(formatted), formatted, 'formatGoCode should be idempotent');
  assert.ok(formatted.includes('func main() {'));
  assert.ok(formatted.includes('    x := "{not a brace}"'));
  assert.ok(formatted.includes('    case "a":\n        fmt.Println(x)'));
  assert.ok(formatted.includes('    default:\n        fmt.Println("ok")'));
});

test('URL state: supports lesson deep-linking and UTF-8 playground share roundtrip', () => {
  const lessonUrl = buildAppUrl('https://von-lubke.github.io/go-bebas/', {
    tab: 'workspace',
    lessonId: 'go-12-if-else',
  });
  assert.equal(lessonUrl, '/go-bebas/?tab=workspace&lesson=go-12-if-else');
  assert.deepEqual(parseAppUrlState('?tab=workspace&lesson=go-12-if-else'), {
    tab: 'workspace',
    lessonId: 'go-12-if-else',
  });

  const sampleCode = 'package main\nimport "fmt"\nfunc main() {\n    fmt.Println("Halo 🚀")\n}';
  const encoded = encodeBase64Url(sampleCode);
  assert.equal(decodeBase64Url(encoded), sampleCode);

  const shared = buildPlaygroundShareUrl('https://von-lubke.github.io/go-bebas/', sampleCode, 'Budi 21');
  assert.equal(shared.tooLarge, false);
  assert.ok(shared.url);
  const parsedShared = parseAppUrlState(new URL(shared.url!).search);
  assert.equal(parsedShared.tab, 'playground');
  assert.equal(parsedShared.playgroundCode, sampleCode);
  assert.equal(parsedShared.playgroundStdin, 'Budi 21');
});

test('Streak stats: tracks active streak, yesterday grace period, year rollover, and 14-day heatmap', () => {
  const after1 = recordDailyActivity(DEFAULT_PROGRESS, '2026-12-31');
  const after2 = recordDailyActivity(after1, '2027-01-01');
  const after3 = recordDailyActivity(after2, '2027-01-01');

  const statsToday = computeStreakStats(after3.activityLog, '2027-01-01');
  assert.equal(statsToday.currentStreak, 2);
  assert.equal(statsToday.longestStreak, 2);
  assert.equal(statsToday.todayCount, 2);
  assert.equal(statsToday.last14Days.length, 14);
  assert.equal(statsToday.last14Days[13].date, '2027-01-01');
  assert.equal(statsToday.last14Days[13].isToday, true);

  // Grace period: next day before completing today's first lesson keeps yesterday's streak
  const statsNextMorning = computeStreakStats(after3.activityLog, '2027-01-02');
  assert.equal(statsNextMorning.currentStreak, 2);
  assert.equal(statsNextMorning.todayCount, 0);

  // Missing a full day resets currentStreak while preserving longestStreak
  const statsAfterGap = computeStreakStats(after3.activityLog, '2027-01-03');
  assert.equal(statsAfterGap.currentStreak, 0);
  assert.equal(statsAfterGap.longestStreak, 2);
});

test('Cloud progress: falls back gracefully when Supabase schema lacks daily_goal/activity_log columns', async () => {
  const legacyRow = {
    user_id: 'user-legacy',
    completed_lesson_ids: ['go-01-halo'],
    xp: 15,
    saved_code: {},
    last_lesson_id: 'go-01-halo',
    theme: 'light',
    updated_at: '2026-12-26T00:00:00Z',
  };
  let legacyUpsertedPayload: Record<string, unknown> | null = null;

  const legacyClient: CloudClient = {
    from: (() => ({
      select: (cols: string) => ({
        eq: () => ({
          maybeSingle: async () => {
            if (cols.includes('activity_log')) {
              return { data: null, error: { code: '42703', message: 'column user_progress.activity_log does not exist' } };
            }
            return { data: legacyRow, error: null };
          },
        }),
      }),
      upsert: (payload: Record<string, unknown>) => ({
        select: () => ({
          single: async () => {
            if ('activity_log' in payload || 'daily_goal' in payload) {
              return { data: null, error: { code: 'PGRST204', message: 'Could not find the daily_goal column' } };
            }
            legacyUpsertedPayload = payload;
            return { data: { updated_at: '2026-12-26T00:05:00Z' }, error: null };
          },
        }),
      }),
    })) as unknown as CloudClient['from'],
  };

  const fetched = await fetchCloudProgress('user-legacy', legacyClient);
  assert.ok(fetched);
  assert.equal(fetched!.progress.dailyGoal, 3);
  assert.deepEqual(fetched!.progress.activityLog, {});

  const saved = await upsertCloudProgress(
    'user-legacy',
    { ...DEFAULT_PROGRESS, completedLessonIds: ['go-01-halo'], xp: 15, dailyGoal: 5, activityLog: { '2026-12-26': 1 } },
    null,
    { 'go-01-halo': 15 },
    legacyClient,
  );
  assert.equal(saved?.updatedAt, '2026-12-26T00:05:00Z');
  assert.ok(legacyUpsertedPayload);
  assert.equal('daily_goal' in legacyUpsertedPayload!, false);
  assert.equal('activity_log' in legacyUpsertedPayload!, false);
});

test('Go interpreter: UTF-8 byte/rune length, strings.Builder, encoding/json, slices, and select', () => {
  const utf8Code = `
package main
import (
    "fmt"
    "strings"
)
func main() {
    s := "Go🚀"
    var b strings.Builder
    for i, r := range s {
        b.WriteString(fmt.Sprintf("%d:%c ", i, r))
    }
    fmt.Println(len(s), len([]rune(s)), strings.TrimSpace(b.String()))
}`;
  const utf8Res = runGoCode(utf8Code);
  assert.equal(utf8Res.error, null, utf8Res.error ?? '');
  assert.equal(utf8Res.stdout.trim(), '6 3 0:G 1:o 2:🚀');

  const jsonCode = `
package main
import (
    "encoding/json"
    "fmt"
)
type Item struct {
    Nama   string \`json:"nama"\`
    Harga  int    \`json:"harga"\`
    Diskon int    \`json:"diskon,omitempty"\`
    Secret string \`json:"-"\`
    hidden string
}
func main() {
    raw, err := json.Marshal(Item{Nama: "Kopi", Harga: 15000, Secret: "x", hidden: "y"})
    if err != nil {
        panic(err)
    }
    fmt.Println(string(raw))
    var out Item
    if err := json.Unmarshal(raw, &out); err != nil {
        panic(err)
    }
    fmt.Println(out.Nama, out.Harga)
}`;
  const jsonRes = runGoCode(jsonCode);
  assert.equal(jsonRes.error, null, jsonRes.error ?? '');
  assert.equal(jsonRes.stdout.trim(), '{"nama":"Kopi","harga":15000}\nKopi 15000');

  const slicesAndSelectCode = `
package main
import (
    "fmt"
    "slices"
)
func main() {
    nums := []int{30, 10, 20}
    slices.Sort(nums)
    fmt.Println(nums, slices.Contains(nums, 20), slices.Index(nums, 30))

    ch := make(chan string, 1)
    select {
    case v := <-ch:
        fmt.Println(v)
    default:
        fmt.Println("empty")
    }
    ch <- "ok"
    select {
    case v, ok := <-ch:
        fmt.Println(v, ok)
    }
}`;
  const ssRes = runGoCode(slicesAndSelectCode);
  assert.equal(ssRes.error, null, ssRes.error ?? '');
  assert.equal(ssRes.stdout.trim(), '[10 20 30] true 2\nempty\nok true');

  const selectDeadlock = runGoCode(`
package main
func main() {
    ch := make(chan int)
    select {
    case <-ch:
    }
}`);
  assert.equal(selectDeadlock.errorCode, 'DEADLOCK');
});



