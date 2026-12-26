import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ALL_LESSONS } from '../data/curriculum';
import { CHEATSHEET_ENTRIES, PLAYGROUND_TEMPLATES } from '../data/playgroundTemplates';
import { normalizeOutput } from './evaluator';
import { runGoCode } from './interpreter';

function resolveGoBinary(): string {
  const candidates = process.env.GO_BIN ? [process.env.GO_BIN, 'go'] : ['go'];
  for (const candidate of candidates) {
    const res = spawnSync(candidate, ['version'], { encoding: 'utf8' });
    if (res.status === 0) return candidate;
  }
  throw new Error('Go toolchain binary not found in PATH (or GO_BIN)');
}

function runRealGo(
  goBin: string,
  workDir: string,
  source: string,
  stdin = '',
): { stdout: string; ok: boolean; stderr: string } {
  const filePath = path.join(workDir, 'main.go');
  fs.writeFileSync(filePath, source, 'utf8');
  try {
    const stdout = execFileSync(goBin, ['run', filePath], {
      input: stdin,
      encoding: 'utf8',
      timeout: 15000,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    return { stdout, ok: true, stderr: '' };
  } catch (err) {
    const e = err as { stdout?: string; stderr?: string; message?: string };
    return {
      stdout: e.stdout ?? '',
      ok: false,
      stderr: e.stderr ?? e.message ?? 'go run failed',
    };
  }
}

function sortedLines(text: string): string {
  return normalizeOutput(text)
    .split('\n')
    .sort()
    .join('\n');
}

const NONDETERMINISTIC_ORDER_IDS = new Set(['tpl-goroutine']);
const FLOAT_ROUNDED_LESSON_IDS = new Set(['go-05-short-const']);

test('Differential: all coding lesson solutions match real go run output', () => {
  const goBin = resolveGoBinary();
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gobebas-diff-lessons-'));
  try {
    for (const lesson of ALL_LESSONS) {
      if (lesson.kind === 'quiz') continue;
      for (const tc of lesson.testCases) {
        const stdin = tc.stdin ?? '';
        const interp = runGoCode(lesson.solutionCode, stdin);
        const real = runRealGo(goBin, workDir, lesson.solutionCode, stdin);

        assert.equal(real.ok, true, `Real Go failed for ${lesson.id}/${tc.id}: ${real.stderr}`);
        assert.equal(interp.error, null, `Interpreter failed for ${lesson.id}/${tc.id}: ${interp.error}`);
        if (FLOAT_ROUNDED_LESSON_IDS.has(lesson.id)) {
          assert.ok(
            Math.abs(Number(normalizeOutput(interp.stdout)) - Number(normalizeOutput(real.stdout))) < 1e-12,
            `Numeric mismatch for ${lesson.id}/${tc.id}: ${interp.stdout} vs ${real.stdout}`,
          );
        } else {
          assert.equal(
            normalizeOutput(interp.stdout),
            normalizeOutput(real.stdout),
            `Output mismatch for ${lesson.id}/${tc.id}`,
          );
        }
      }
    }
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});

test('Differential: all playground templates and cheatsheet snippets match real go run', () => {
  const goBin = resolveGoBinary();
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gobebas-diff-tpl-'));
  try {
    const items = [
      ...PLAYGROUND_TEMPLATES.map((t) => ({ id: t.id, code: t.code, stdin: t.stdin ?? '' })),
      ...CHEATSHEET_ENTRIES.map((c) => ({ id: c.id, code: c.code, stdin: '' })),
    ];
    for (const item of items) {
      const interp = runGoCode(item.code, item.stdin);
      const real = runRealGo(goBin, workDir, item.code, item.stdin);

      assert.equal(real.ok, true, `Real Go failed for ${item.id}: ${real.stderr}`);
      assert.equal(interp.error, null, `Interpreter failed for ${item.id}: ${interp.error}`);

      if (NONDETERMINISTIC_ORDER_IDS.has(item.id)) {
        assert.equal(
          sortedLines(interp.stdout),
          sortedLines(real.stdout),
          `Line-set mismatch for ${item.id}`,
        );
      } else {
        assert.equal(
          normalizeOutput(interp.stdout),
          normalizeOutput(real.stdout),
          `Output mismatch for ${item.id}`,
        );
      }
    }
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});

test('Differential: language edge cases match real go run', () => {
  const goBin = resolveGoBinary();
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gobebas-diff-valid-'));
  try {
    const validCases: Array<{ name: string; code: string; stdin?: string }> = [
      {
        name: 'short var redeclaration in same block',
        code: `package main\nimport "fmt"\nfunc main() {\n\ta, b := 1, 2\n\tb, c := 20, 30\n\tfmt.Println(a, b, c)\n}`,
      },
      {
        name: 'named return modified by defer',
        code: `package main\nimport "fmt"\nfunc f() (res int) {\n\tdefer func() { res += 10 }()\n\treturn 5\n}\nfunc main() { fmt.Println(f()) }`,
      },
      {
        name: 'slice append preserves capacity',
        code: `package main\nimport "fmt"\nfunc main() {\n\ts := []int{1, 2, 3}\n\ts = append(s, 4)\n\tfmt.Println(len(s), s)\n}`,
      },
      {
        name: 'UTF-8 byte offset range and rune length',
        code: `package main\nimport "fmt"\nfunc main() {\n\ts := "Go🚀!"\n\tfmt.Println(len(s), len([]rune(s)))\n\tfor i, r := range s {\n\t\tfmt.Printf("%d:%c ", i, r)\n\t}\n\tfmt.Println()\n}`,
      },
      {
        name: 'encoding/json marshal with struct tags and unmarshal into slice',
        code: `package main\nimport (\n\t"encoding/json"\n\t"fmt"\n)\ntype Produk struct {\n\tNama string \`json:"nama"\`\n\tHarga int \`json:"harga"\`\n\tPromo int \`json:"promo,omitempty"\`\n\tToken string \`json:"-"\`\n}\nfunc main() {\n\traw, _ := json.Marshal([]Produk{{Nama: "Teh", Harga: 8000, Token: "abc"}})\n\tfmt.Println(string(raw))\n\tvar out []Produk\n\t_ = json.Unmarshal(raw, &out)\n\tfmt.Println(len(out), out[0].Nama, out[0].Harga)\n}`,
      },
      {
        name: 'select non-blocking default and ready channel receive',
        code: `package main\nimport "fmt"\nfunc main() {\n\tch := make(chan string, 1)\n\tselect {\n\tcase v := <-ch:\n\t\tfmt.Println(v)\n\tdefault:\n\t\tfmt.Println("kosong")\n\t}\n\tch <- "siap"\n\tselect {\n\tcase v := <-ch:\n\t\tfmt.Println(v)\n\t}\n}`,
      },
    ];

    for (const vc of validCases) {
      const interp = runGoCode(vc.code, vc.stdin ?? '');
      const real = runRealGo(goBin, workDir, vc.code, vc.stdin ?? '');
      assert.equal(real.ok, true, `Real Go failed for valid case "${vc.name}": ${real.stderr}`);
      assert.equal(interp.error, null, `Interpreter failed for valid case "${vc.name}": ${interp.error}`);
      assert.equal(normalizeOutput(interp.stdout), normalizeOutput(real.stdout), vc.name);
    }
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});

test('Differential: invalid programs rejected by real go run are rejected by interpreter', () => {
  const goBin = resolveGoBinary();
  const workDir = fs.mkdtempSync(path.join(os.tmpdir(), 'gobebas-diff-reject-'));
  try {
    const rejectCases: Array<{ name: string; code: string }> = [
      {
        name: 'assign string to int variable',
        code: `package main\nfunc main() {\n\tx := 10\n\tx = "halo"\n\t_ = x\n}`,
      },
      {
        name: 'dead branch undeclared identifier',
        code: `package main\nfunc main() {\n\tif false {\n\t\t_ = tidakAda\n\t}\n}`,
      },
      {
        name: 'deadlock receiving from open empty channel with no goroutines',
        code: `package main\nimport "fmt"\nfunc main() {\n\tch := make(chan int)\n\tv := <-ch\n\tfmt.Println(v)\n}`,
      },
      {
        name: 'mismatched return type',
        code: `package main\nfunc f() int {\n\treturn "salah"\n}\nfunc main() { _ = f() }`,
      },
    ];

    const gaps: string[] = [];
    for (const rc of rejectCases) {
      const interp = runGoCode(rc.code);
      const real = runRealGo(goBin, workDir, rc.code);
      assert.equal(real.ok, false, `Expected real Go to reject "${rc.name}"`);
      if (interp.error === null) {
        gaps.push(`${rc.name} (stdout=${JSON.stringify(interp.stdout)})`);
      }
    }
    assert.deepEqual(gaps, [], `Parity gaps found against real go run: ${gaps.join('; ')}`);
  } finally {
    fs.rmSync(workDir, { recursive: true, force: true });
  }
});
