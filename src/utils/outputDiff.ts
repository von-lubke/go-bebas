import { normalizeOutput } from '../engine/evaluator';

export interface DiffSegment {
  text: string;
  changed: boolean;
}

export interface DiffLinePair {
  lineNumber: number;
  expectedSegments: DiffSegment[];
  actualSegments: DiffSegment[];
  equal: boolean;
  missingExpected: boolean;
  missingActual: boolean;
}

export interface OutputDiffSummary {
  lines: DiffLinePair[];
  hint: string | null;
}

function diffSingleLine(
  expected: string,
  actual: string,
): { expectedSegments: DiffSegment[]; actualSegments: DiffSegment[] } {
  if (expected === actual) {
    return {
      expectedSegments: [{ text: expected, changed: false }],
      actualSegments: [{ text: actual, changed: false }],
    };
  }

  let prefixLen = 0;
  const minLen = Math.min(expected.length, actual.length);
  while (prefixLen < minLen && expected[prefixLen] === actual[prefixLen]) {
    prefixLen++;
  }

  let suffixLen = 0;
  while (
    suffixLen < minLen - prefixLen &&
    expected[expected.length - 1 - suffixLen] === actual[actual.length - 1 - suffixLen]
  ) {
    suffixLen++;
  }

  const buildSegments = (str: string): DiffSegment[] => {
    const segs: DiffSegment[] = [];
    const prefix = str.slice(0, prefixLen);
    const middle = str.slice(prefixLen, str.length - suffixLen);
    const suffix = suffixLen > 0 ? str.slice(str.length - suffixLen) : '';
    if (prefix) segs.push({ text: prefix, changed: false });
    if (middle) segs.push({ text: middle, changed: true });
    if (suffix) segs.push({ text: suffix, changed: false });
    if (segs.length === 0) segs.push({ text: '', changed: true });
    return segs;
  };

  return {
    expectedSegments: buildSegments(expected),
    actualSegments: buildSegments(actual),
  };
}

export function computeOutputDiff(expectedRaw: string, actualRaw: string): OutputDiffSummary {
  const normExpected = normalizeOutput(expectedRaw);
  const normActual = normalizeOutput(actualRaw);

  const expectedLines = normExpected === '' ? [] : normExpected.split('\n');
  const actualLines = normActual === '' ? [] : normActual.split('\n');
  const maxLines = Math.max(expectedLines.length, actualLines.length, 1);

  const lines: DiffLinePair[] = [];
  for (let i = 0; i < maxLines; i++) {
    const exp = expectedLines[i];
    const act = actualLines[i];
    const missingExpected = exp === undefined;
    const missingActual = act === undefined;

    if (missingExpected && missingActual) continue;

    if (missingExpected) {
      lines.push({
        lineNumber: i + 1,
        expectedSegments: [],
        actualSegments: [{ text: act ?? '', changed: true }],
        equal: false,
        missingExpected: true,
        missingActual: false,
      });
    } else if (missingActual) {
      lines.push({
        lineNumber: i + 1,
        expectedSegments: [{ text: exp ?? '', changed: true }],
        actualSegments: [],
        equal: false,
        missingExpected: false,
        missingActual: true,
      });
    } else {
      const pair = diffSingleLine(exp, act);
      lines.push({
        lineNumber: i + 1,
        expectedSegments: pair.expectedSegments,
        actualSegments: pair.actualSegments,
        equal: exp === act,
        missingExpected: false,
        missingActual: false,
      });
    }
  }

  let hint: string | null = null;
  if (normActual === '') {
    hint = 'Program belum mencetak output apa pun. Pastikan kamu memanggil fmt.Println atau fmt.Printf.';
  } else if (normExpected.toLowerCase() === normActual.toLowerCase()) {
    hint = 'Teks sudah benar, tetapi perbedaan ada pada huruf besar/kecil (kapitalisasi).';
  } else if (normExpected.replace(/\s+/g, '') === normActual.replace(/\s+/g, '')) {
    hint = 'Isi karakter sudah sama, periksa kembali spasi atau baris baru (fmt.Print vs fmt.Println).';
  } else if (expectedLines.length !== actualLines.length) {
    hint = `Jumlah baris berbeda: diharapkan ${expectedLines.length} baris, output kamu ${actualLines.length} baris.`;
  }

  return { lines, hint };
}
