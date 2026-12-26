export type SuggestionKind = 'func' | 'pkg' | 'kw' | 'builtin' | 'type' | 'var' | 'snippet';

export interface GoSuggestion {
  label: string;
  insertText: string;
  /** Optional cursor offset from start of insertText (e.g. inside parentheses) */
  cursorOffset?: number;
  kind: SuggestionKind;
  detail: string;
  doc: string;
  /** Minimum chapter number (1-9) where this suggestion is introduced */
  minChapter: number;
}

export interface AutocompleteContext {
  /** Current curriculum chapter (1-9). Omit in Playground for full catalog. */
  chapterNumber?: number;
  /** Packages explicitly used by the lesson (always unlocked for that lesson). */
  allowedPackages?: string[];
  /** Optional short label for the terminal footer bar. */
  scopeLabel?: string;
}

export interface AutocompleteResult {
  items: GoSuggestion[];
  replaceStart: number;
  replaceEnd: number;
}

const PACKAGE_MEMBERS: Record<string, GoSuggestion[]> = {
  fmt: [
    {
      label: 'Println',
      insertText: 'Println()',
      cursorOffset: 8,
      kind: 'func',
      detail: 'fmt.Println(a ...any)',
      doc: 'Cetak nilai diikuti baris baru',
      minChapter: 1,
    },
    {
      label: 'Print',
      insertText: 'Print()',
      cursorOffset: 6,
      kind: 'func',
      detail: 'fmt.Print(a ...any)',
      doc: 'Cetak tanpa baris baru',
      minChapter: 1,
    },
    {
      label: 'Printf',
      insertText: 'Printf("%v\\n", )',
      cursorOffset: 15,
      kind: 'func',
      detail: 'fmt.Printf(format, a...)',
      doc: 'Cetak dengan format verb (%s, %d, %.2f)',
      minChapter: 2,
    },
    {
      label: 'Sprintf',
      insertText: 'Sprintf("%v", )',
      cursorOffset: 14,
      kind: 'func',
      detail: 'fmt.Sprintf(format, a...) string',
      doc: 'Format string dan kembalikan string',
      minChapter: 2,
    },
    {
      label: 'Scan',
      insertText: 'Scan(&)',
      cursorOffset: 6,
      kind: 'func',
      detail: 'fmt.Scan(&v)',
      doc: 'Baca input dari stdin',
      minChapter: 3,
    },
    {
      label: 'Scanln',
      insertText: 'Scanln(&)',
      cursorOffset: 8,
      kind: 'func',
      detail: 'fmt.Scanln(&v)',
      doc: 'Baca input satu baris',
      minChapter: 3,
    },
    {
      label: 'Scanf',
      insertText: 'Scanf("%s", &)',
      cursorOffset: 13,
      kind: 'func',
      detail: 'fmt.Scanf(format, &v)',
      doc: 'Baca input stdin terformat',
      minChapter: 3,
    },
    {
      label: 'Errorf',
      insertText: 'Errorf("")',
      cursorOffset: 8,
      kind: 'func',
      detail: 'fmt.Errorf(format, a...) error',
      doc: 'Buat error terformat',
      minChapter: 6,
    },
  ],
  strings: [
    {
      label: 'Fields',
      insertText: 'Fields()',
      cursorOffset: 7,
      kind: 'func',
      detail: 'strings.Fields(s) []string',
      doc: 'Pecah kalimat menjadi slice kata',
      minChapter: 7,
    },
    {
      label: 'Split',
      insertText: 'Split(, " ")',
      cursorOffset: 6,
      kind: 'func',
      detail: 'strings.Split(s, sep) []string',
      doc: 'Pecah string berdasarkan pemisah',
      minChapter: 7,
    },
    {
      label: 'Join',
      insertText: 'Join(, ", ")',
      cursorOffset: 5,
      kind: 'func',
      detail: 'strings.Join(elems, sep) string',
      doc: 'Gabungkan slice string',
      minChapter: 7,
    },
    {
      label: 'ToLower',
      insertText: 'ToLower()',
      cursorOffset: 8,
      kind: 'func',
      detail: 'strings.ToLower(s) string',
      doc: 'Ubah ke huruf kecil',
      minChapter: 7,
    },
    {
      label: 'ToUpper',
      insertText: 'ToUpper()',
      cursorOffset: 8,
      kind: 'func',
      detail: 'strings.ToUpper(s) string',
      doc: 'Ubah ke huruf kapital',
      minChapter: 7,
    },
    {
      label: 'Contains',
      insertText: 'Contains(, "")',
      cursorOffset: 9,
      kind: 'func',
      detail: 'strings.Contains(s, sub) bool',
      doc: 'Cek apakah mengandung substring',
      minChapter: 7,
    },
    {
      label: 'TrimSpace',
      insertText: 'TrimSpace()',
      cursorOffset: 10,
      kind: 'func',
      detail: 'strings.TrimSpace(s) string',
      doc: 'Hapus spasi di awal & akhir',
      minChapter: 7,
    },
    {
      label: 'ReplaceAll',
      insertText: 'ReplaceAll(, "", "")',
      cursorOffset: 11,
      kind: 'func',
      detail: 'strings.ReplaceAll(s, old, new)',
      doc: 'Ganti semua kemunculan substring',
      minChapter: 7,
    },
    {
      label: 'Builder',
      insertText: 'Builder',
      kind: 'type',
      detail: 'type strings.Builder',
      doc: 'Perangkai string efisien',
      minChapter: 10,
    },
  ],
  strconv: [
    {
      label: 'Itoa',
      insertText: 'Itoa()',
      cursorOffset: 5,
      kind: 'func',
      detail: 'strconv.Itoa(i int) string',
      doc: 'Konversi int ke string',
      minChapter: 7,
    },
    {
      label: 'Atoi',
      insertText: 'Atoi()',
      cursorOffset: 5,
      kind: 'func',
      detail: 'strconv.Atoi(s) (int, error)',
      doc: 'Konversi string ke int',
      minChapter: 7,
    },
  ],
  math: [
    {
      label: 'Sqrt',
      insertText: 'Sqrt()',
      cursorOffset: 5,
      kind: 'func',
      detail: 'math.Sqrt(x) float64',
      doc: 'Akar kuadrat',
      minChapter: 3,
    },
    {
      label: 'Pow',
      insertText: 'Pow(, )',
      cursorOffset: 4,
      kind: 'func',
      detail: 'math.Pow(x, y) float64',
      doc: 'Pangkat x^y',
      minChapter: 3,
    },
    {
      label: 'Abs',
      insertText: 'Abs()',
      cursorOffset: 4,
      kind: 'func',
      detail: 'math.Abs(x) float64',
      doc: 'Nilai absolut',
      minChapter: 3,
    },
    {
      label: 'Round',
      insertText: 'Round()',
      cursorOffset: 6,
      kind: 'func',
      detail: 'math.Round(x) float64',
      doc: 'Pembulatan terdekat',
      minChapter: 3,
    },
    {
      label: 'Pi',
      insertText: 'Pi',
      kind: 'var',
      detail: 'const math.Pi',
      doc: 'Konstanta π',
      minChapter: 3,
    },
  ],
  sort: [
    {
      label: 'Ints',
      insertText: 'Ints()',
      cursorOffset: 5,
      kind: 'func',
      detail: 'sort.Ints([]int)',
      doc: 'Urutkan slice int',
      minChapter: 7,
    },
    {
      label: 'Strings',
      insertText: 'Strings()',
      cursorOffset: 8,
      kind: 'func',
      detail: 'sort.Strings([]string)',
      doc: 'Urutkan slice string',
      minChapter: 7,
    },
  ],
  errors: [
    {
      label: 'New',
      insertText: 'New("")',
      cursorOffset: 5,
      kind: 'func',
      detail: 'errors.New(text) error',
      doc: 'Buat error baru',
      minChapter: 6,
    },
  ],
  time: [
    {
      label: 'Sleep',
      insertText: 'Sleep(10 * time.Millisecond)',
      cursorOffset: 6,
      kind: 'func',
      detail: 'time.Sleep(d)',
      doc: 'Jeda / jalankan goroutine',
      minChapter: 9,
    },
    {
      label: 'Millisecond',
      insertText: 'Millisecond',
      kind: 'var',
      detail: 'const time.Duration',
      doc: '1 milidetik',
      minChapter: 9,
    },
    {
      label: 'Second',
      insertText: 'Second',
      kind: 'var',
      detail: 'const time.Duration',
      doc: '1 detik',
      minChapter: 9,
    },
  ],
  json: [
    {
      label: 'Marshal',
      insertText: 'Marshal()',
      cursorOffset: 8,
      kind: 'func',
      detail: 'json.Marshal(v) ([]byte, error)',
      doc: 'Ubah struct/map/slice ke JSON',
      minChapter: 11,
    },
    {
      label: 'MarshalIndent',
      insertText: 'MarshalIndent(, "", "  ")',
      cursorOffset: 14,
      kind: 'func',
      detail: 'json.MarshalIndent(v, prefix, indent)',
      doc: 'Format JSON rapi berindentasi',
      minChapter: 11,
    },
    {
      label: 'Unmarshal',
      insertText: 'Unmarshal(, &)',
      cursorOffset: 10,
      kind: 'func',
      detail: 'json.Unmarshal(data, &v) error',
      doc: 'Parse JSON ke pointer struct/slice',
      minChapter: 11,
    },
  ],
  slices: [
    {
      label: 'Sort',
      insertText: 'Sort()',
      cursorOffset: 5,
      kind: 'func',
      detail: 'slices.Sort(s)',
      doc: 'Urutkan slice secara menaik',
      minChapter: 7,
    },
    {
      label: 'Contains',
      insertText: 'Contains(, )',
      cursorOffset: 9,
      kind: 'func',
      detail: 'slices.Contains(s, v) bool',
      doc: 'Cek keberadaan elemen slice',
      minChapter: 7,
    },
    {
      label: 'Index',
      insertText: 'Index(, )',
      cursorOffset: 6,
      kind: 'func',
      detail: 'slices.Index(s, v) int',
      doc: 'Cari indeks elemen (-1 jika tidak ada)',
      minChapter: 7,
    },
    {
      label: 'Reverse',
      insertText: 'Reverse()',
      cursorOffset: 8,
      kind: 'func',
      detail: 'slices.Reverse(s)',
      doc: 'Balik urutan elemen slice',
      minChapter: 7,
    },
  ],
};

const GLOBAL_SUGGESTIONS: GoSuggestion[] = [
  // Bab 1: Pengenalan Go
  { label: 'fmt', insertText: 'fmt.', kind: 'pkg', detail: 'package "fmt"', doc: 'Format I/O', minChapter: 1 },
  { label: 'package', insertText: 'package main', kind: 'kw', detail: 'package main', doc: 'Deklarasi package', minChapter: 1 },
  { label: 'import', insertText: 'import "fmt"', kind: 'kw', detail: 'import "fmt"', doc: 'Impor package', minChapter: 1 },
  { label: 'func', insertText: 'func ', kind: 'kw', detail: 'deklarasi fungsi', doc: 'Buat fungsi', minChapter: 1 },

  // Bab 2: Variabel & Tipe Data
  { label: 'var', insertText: 'var ', kind: 'kw', detail: 'variabel', doc: 'Deklarasi variabel', minChapter: 2 },
  { label: 'const', insertText: 'const ', kind: 'kw', detail: 'konstanta', doc: 'Deklarasi konstanta', minChapter: 2 },
  { label: 'string', insertText: 'string', kind: 'type', detail: 'tipe teks', doc: 'Tipe string', minChapter: 2 },
  { label: 'int', insertText: 'int', kind: 'type', detail: 'bilangan bulat', doc: 'Tipe int', minChapter: 2 },
  { label: 'float64', insertText: 'float64', kind: 'type', detail: 'desimal', doc: 'Tipe float64', minChapter: 2 },
  { label: 'bool', insertText: 'bool', kind: 'type', detail: 'boolean', doc: 'true / false', minChapter: 2 },
  { label: 'true', insertText: 'true', kind: 'kw', detail: 'bool', doc: 'Benar', minChapter: 2 },
  { label: 'false', insertText: 'false', kind: 'kw', detail: 'bool', doc: 'Salah', minChapter: 2 },

  // Bab 3: Operator & Math
  { label: 'math', insertText: 'math.', kind: 'pkg', detail: 'package "math"', doc: 'Fungsi matematika', minChapter: 3 },

  // Bab 4: Percabangan
  { label: 'if', insertText: 'if  {\n    \n}', cursorOffset: 3, kind: 'kw', detail: 'kondisi if', doc: 'Percabangan if', minChapter: 4 },
  { label: 'else', insertText: 'else {\n    \n}', cursorOffset: 11, kind: 'kw', detail: 'else', doc: 'Cabang alternatif', minChapter: 4 },
  { label: 'switch', insertText: 'switch  {\ncase :\n    \ndefault:\n    \n}', cursorOffset: 7, kind: 'kw', detail: 'switch-case', doc: 'Percabangan multi-kasus', minChapter: 4 },
  { label: 'case', insertText: 'case :', cursorOffset: 5, kind: 'kw', detail: 'case', doc: 'Kasus switch', minChapter: 4 },

  // Bab 5: Perulangan
  { label: 'for', insertText: 'for ', kind: 'kw', detail: 'loop', doc: 'Perulangan for', minChapter: 5 },
  { label: 'fori', insertText: 'for i := 0; i < n; i++ {\n    \n}', cursorOffset: 29, kind: 'snippet', detail: 'for klasik', doc: 'Loop i := 0..n', minChapter: 5 },
  { label: 'break', insertText: 'break', kind: 'kw', detail: 'keluar loop', doc: 'Hentikan loop', minChapter: 5 },
  { label: 'continue', insertText: 'continue', kind: 'kw', detail: 'lanjut iterasi', doc: 'Lompati iterasi', minChapter: 5 },

  // Bab 6: Fungsi, Error, Defer
  { label: 'return', insertText: 'return ', kind: 'kw', detail: 'kembalikan nilai', doc: 'Return fungsi', minChapter: 6 },
  { label: 'defer', insertText: 'defer ', kind: 'kw', detail: 'tunda eksekusi', doc: 'Jalankan di akhir fungsi', minChapter: 6 },
  { label: 'error', insertText: 'error', kind: 'type', detail: 'tipe error', doc: 'Error bawaan Go', minChapter: 6 },
  { label: 'nil', insertText: 'nil', kind: 'kw', detail: 'zero value', doc: 'Nilai kosong', minChapter: 6 },
  { label: 'errors', insertText: 'errors.', kind: 'pkg', detail: 'package "errors"', doc: 'errors.New()', minChapter: 6 },
  { label: 'iferr', insertText: 'if err != nil {\n    fmt.Println("Error:", err)\n    return\n}', cursorOffset: 57, kind: 'snippet', detail: 'cek error', doc: 'if err != nil', minChapter: 6 },

  // Bab 7: Array, Slice, Map
  { label: 'range', insertText: 'range ', kind: 'kw', detail: 'for range', doc: 'Iterasi slice/map', minChapter: 7 },
  { label: 'forr', insertText: 'for i, v := range items {\n    \n}', cursorOffset: 30, kind: 'snippet', detail: 'for range', doc: 'Iterasi elemen', minChapter: 7 },
  { label: 'len', insertText: 'len()', cursorOffset: 4, kind: 'builtin', detail: 'len(v) int', doc: 'Panjang koleksi/string', minChapter: 7 },
  { label: 'append', insertText: 'append(, )', cursorOffset: 7, kind: 'builtin', detail: 'append(s, x)', doc: 'Tambah elemen slice', minChapter: 7 },
  { label: 'make', insertText: 'make()', cursorOffset: 5, kind: 'builtin', detail: 'make(Type)', doc: 'Buat slice/map/chan', minChapter: 7 },
  { label: 'cap', insertText: 'cap()', cursorOffset: 4, kind: 'builtin', detail: 'cap(v) int', doc: 'Kapasitas slice', minChapter: 7 },
  { label: 'delete', insertText: 'delete(, )', cursorOffset: 7, kind: 'builtin', detail: 'delete(m, k)', doc: 'Hapus key map', minChapter: 7 },
  { label: 'map', insertText: 'map[string]int', cursorOffset: 4, kind: 'type', detail: 'map[K]V', doc: 'Key-value map', minChapter: 7 },
  { label: 'strings', insertText: 'strings.', kind: 'pkg', detail: 'package "strings"', doc: 'Manipulasi string', minChapter: 7 },
  { label: 'strconv', insertText: 'strconv.', kind: 'pkg', detail: 'package "strconv"', doc: 'Konversi string <-> angka', minChapter: 7 },
  { label: 'sort', insertText: 'sort.', kind: 'pkg', detail: 'package "sort"', doc: 'Urutkan slice', minChapter: 7 },

  // Bab 8: Struct, Pointer & Method
  { label: 'type', insertText: 'type  struct {\n    \n}', cursorOffset: 5, kind: 'kw', detail: 'type struct', doc: 'Definisi tipe/struct', minChapter: 8 },
  { label: 'struct', insertText: 'struct {\n    \n}', cursorOffset: 13, kind: 'kw', detail: 'struct', doc: 'Tipe komposit field', minChapter: 8 },

  // Bab 9: Interface & Konkurensi
  { label: 'interface', insertText: 'interface {\n    \n}', cursorOffset: 16, kind: 'kw', detail: 'interface', doc: 'Kontrak method', minChapter: 9 },
  { label: 'go', insertText: 'go ', kind: 'kw', detail: 'goroutine', doc: 'Jalankan goroutine', minChapter: 9 },
  { label: 'chan', insertText: 'chan ', kind: 'type', detail: 'channel', doc: 'Channel goroutine', minChapter: 9 },
  { label: 'close', insertText: 'close()', cursorOffset: 6, kind: 'builtin', detail: 'close(ch)', doc: 'Tutup channel', minChapter: 9 },
  { label: 'time', insertText: 'time.', kind: 'pkg', detail: 'package "time"', doc: 'Sleep & durasi', minChapter: 9 },

  // Bab 10-12: Rune, JSON, Select & Slices
  { label: 'rune', insertText: 'rune', kind: 'type', detail: 'karakter Unicode', doc: 'Tipe rune (int32)', minChapter: 10 },
  { label: 'byte', insertText: 'byte', kind: 'type', detail: 'byte UTF-8', doc: 'Tipe byte (uint8)', minChapter: 10 },
  { label: 'slices', insertText: 'slices.', kind: 'pkg', detail: 'package "slices"', doc: 'Helper slice modern', minChapter: 10 },
  { label: 'json', insertText: 'json.', kind: 'pkg', detail: 'package "encoding/json"', doc: 'Marshal & Unmarshal JSON', minChapter: 11 },
  { label: 'select', insertText: 'select {\ncase :\n    \ndefault:\n    \n}', cursorOffset: 14, kind: 'kw', detail: 'select channel', doc: 'Pantau banyak channel', minChapter: 12 },
];

export function extractImportedPackages(code: string): string[] {
  const pkgs = new Set<string>();
  for (const match of code.matchAll(/"([a-z0-9_/-]+)"/g)) {
    const rawPath = match[1];
    const pkg = rawPath.includes('/') ? rawPath.split('/').pop() ?? rawPath : rawPath;
    if (PACKAGE_MEMBERS[pkg]) {
      pkgs.add(pkg);
    }
  }
  return Array.from(pkgs);
}

function extractLocalSymbols(code: string): GoSuggestion[] {
  const seen = new Set<string>();
  const out: GoSuggestion[] = [];

  for (const match of code.matchAll(/\bfunc\s+(?:\([^)]*\)\s*)?([a-zA-Z_]\w*)\s*\(/g)) {
    const name = match[1];
    if (name !== 'main' && !seen.has(name)) {
      seen.add(name);
      out.push({
        label: name,
        insertText: `${name}()`,
        cursorOffset: name.length + 1,
        kind: 'func',
        detail: `${name}()`,
        doc: 'Fungsi lokal',
        minChapter: 1,
      });
    }
  }

  for (const match of code.matchAll(/\btype\s+([a-zA-Z_]\w*)\b/g)) {
    const name = match[1];
    if (!seen.has(name)) {
      seen.add(name);
      out.push({
        label: name,
        insertText: name,
        kind: 'type',
        detail: `type ${name}`,
        doc: 'Tipe lokal',
        minChapter: 1,
      });
    }
  }

  for (const match of code.matchAll(/\b([a-zA-Z_]\w*)\s*:=/g)) {
    const name = match[1];
    if (name !== '_' && !seen.has(name)) {
      seen.add(name);
      out.push({
        label: name,
        insertText: name,
        kind: 'var',
        detail: name,
        doc: 'Variabel lokal',
        minChapter: 1,
      });
    }
  }

  for (const match of code.matchAll(/\b(?:var|const)\s+([a-zA-Z_]\w*)\b/g)) {
    const name = match[1];
    if (name !== '_' && !seen.has(name)) {
      seen.add(name);
      out.push({
        label: name,
        insertText: name,
        kind: 'var',
        detail: name,
        doc: 'Variabel lokal',
        minChapter: 1,
      });
    }
  }

  return out;
}

export function getGoSuggestions(
  code: string,
  cursorPos: number,
  manualTrigger = false,
  context?: AutocompleteContext,
): AutocompleteResult {
  const before = code.slice(0, cursorPos);
  const lastNewline = before.lastIndexOf('\n');
  const lineText = before.slice(lastNewline + 1);

  // Don't autocomplete inside line comments
  if (lineText.includes('//')) {
    return { items: [], replaceStart: cursorPos, replaceEnd: cursorPos };
  }

  const maxChapter = context?.chapterNumber ?? 99;
  const importedInCode = extractImportedPackages(code);
  const unlockedPackages = new Set<string>([
    ...importedInCode,
    ...(context?.allowedPackages ?? []),
  ]);

  // 1. Package member completion: e.g., "fmt." or "strings.To"
  const memberMatch = lineText.match(/([a-zA-Z_]\w*)\.([a-zA-Z_]\w*)?$/);
  if (memberMatch) {
    const pkg = memberMatch[1];
    const prefix = (memberMatch[2] ?? '').toLowerCase();
    const members = PACKAGE_MEMBERS[pkg];
    if (members) {
      const replaceStart = cursorPos - (memberMatch[2]?.length ?? 0);
      const isPkgExplicitlyUnlocked = unlockedPackages.has(pkg);
      const filtered = members
        .filter(
          (item) =>
            (item.minChapter <= maxChapter || isPkgExplicitlyUnlocked) &&
            item.label.toLowerCase().startsWith(prefix),
        )
        .slice(0, 5);
      return { items: filtered, replaceStart, replaceEnd: cursorPos };
    }
  }

  // 2. General identifier / keyword / snippet completion scoped to current chapter
  const wordMatch = lineText.match(/([a-zA-Z_]\w*)$/);
  const word = wordMatch ? wordMatch[1] : '';

  if (!manualTrigger && word.length < 2) {
    return { items: [], replaceStart: cursorPos, replaceEnd: cursorPos };
  }

  const lower = word.toLowerCase();
  const replaceStart = cursorPos - word.length;
  const localSymbols = extractLocalSymbols(code);

  const combined: GoSuggestion[] = [];
  const seenLabels = new Set<string>();
  for (const item of [...localSymbols, ...GLOBAL_SUGGESTIONS]) {
    if (seenLabels.has(item.label)) continue;
    const allowedByChapter = item.minChapter <= maxChapter;
    const allowedByPkg = item.kind === 'pkg' && unlockedPackages.has(item.label);
    if (!allowedByChapter && !allowedByPkg) continue;

    // Skip exact match of the word itself unless manually triggered
    if (!manualTrigger && item.label === word && item.insertText === word) continue;
    if (lower === '' || item.label.toLowerCase().startsWith(lower)) {
      seenLabels.add(item.label);
      combined.push(item);
    }
  }

  return {
    items: combined.slice(0, 5),
    replaceStart,
    replaceEnd: cursorPos,
  };
}

/**
 * Computes the dimmed inline ghost text (Fish/Zsh terminal style) for the active suggestion.
 * Returns empty string if the suggestion is multi-line or doesn't start with the typed prefix.
 */
export function getInlineGhostText(
  code: string,
  ac: AutocompleteResult | null,
  selectedIndex: number,
): string {
  if (!ac || ac.items.length === 0) return '';
  const item = ac.items[selectedIndex] ?? ac.items[0];
  if (!item || item.insertText.includes('\n')) return '';
  const typed = code.slice(ac.replaceStart, ac.replaceEnd);
  if (typed.length === 0) return item.insertText;
  if (item.insertText.toLowerCase().startsWith(typed.toLowerCase())) {
    return item.insertText.slice(typed.length);
  }
  return '';
}
