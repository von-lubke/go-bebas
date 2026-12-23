import test from 'node:test';
import assert from 'node:assert/strict';
import { runGoCode } from './interpreter';
import { evaluateLessonCode } from './evaluator';
import { ALL_LESSONS } from '../data/curriculum';
import { CHEATSHEET_ENTRIES, PLAYGROUND_TEMPLATES } from '../data/playgroundTemplates';
import { calculateLevel, DEFAULT_PROGRESS, markLessonCompleted, mergeProgress } from '../utils/progressStore';
import { getGoSuggestions, getInlineGhostText } from '../utils/goAutocomplete';
import { getGoErrorHint } from '../utils/goDiagnostics';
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


