export type SuggestionKind = 'func' | 'pkg' | 'kw' | 'builtin' | 'type' | 'var' | 'snippet';

export interface GoSuggestion {
  label: string;
  insertText: string;
  /** Optional cursor offset from start of insertText (e.g. inside parentheses) */
  cursorOffset?: number;
  kind: SuggestionKind;
  detail: string;
  doc: string;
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
      detail: 'func(a ...any)',
      doc: 'Cetak nilai diikuti baris baru.',
    },
    {
      label: 'Printf',
      insertText: 'Printf("%v\\n", )',
      cursorOffset: 15,
      kind: 'func',
      detail: 'func(format string, a ...any)',
      doc: 'Cetak teks dengan format verb (%s, %d, %.2f, %v).',
    },
    {
      label: 'Print',
      insertText: 'Print()',
      cursorOffset: 6,
      kind: 'func',
      detail: 'func(a ...any)',
      doc: 'Cetak nilai tanpa baris baru di akhir.',
    },
    {
      label: 'Sprintf',
      insertText: 'Sprintf("%v", )',
      cursorOffset: 14,
      kind: 'func',
      detail: 'func(format string, a ...any) string',
      doc: 'Format string dan kembalikan hasilnya sebagai string.',
    },
    {
      label: 'Scan',
      insertText: 'Scan(&)',
      cursorOffset: 6,
      kind: 'func',
      detail: 'func(a ...any)',
      doc: 'Baca input dari stdin dipisahkan spasi/baris baru.',
    },
    {
      label: 'Scanln',
      insertText: 'Scanln(&)',
      cursorOffset: 8,
      kind: 'func',
      detail: 'func(a ...any)',
      doc: 'Baca input satu baris dari stdin.',
    },
    {
      label: 'Scanf',
      insertText: 'Scanf("%s", &)',
      cursorOffset: 13,
      kind: 'func',
      detail: 'func(format string, a ...any)',
      doc: 'Baca input stdin sesuai format tertentu.',
    },
    {
      label: 'Errorf',
      insertText: 'Errorf("")',
      cursorOffset: 8,
      kind: 'func',
      detail: 'func(format string, a ...any) error',
      doc: 'Buat nilai error baru dengan format string.',
    },
  ],
  strings: [
    {
      label: 'ToUpper',
      insertText: 'ToUpper()',
      cursorOffset: 8,
      kind: 'func',
      detail: 'func(s string) string',
      doc: 'Ubah semua huruf menjadi kapital.',
    },
    {
      label: 'ToLower',
      insertText: 'ToLower()',
      cursorOffset: 8,
      kind: 'func',
      detail: 'func(s string) string',
      doc: 'Ubah semua huruf menjadi huruf kecil.',
    },
    {
      label: 'Split',
      insertText: 'Split(, " ")',
      cursorOffset: 6,
      kind: 'func',
      detail: 'func(s, sep string) []string',
      doc: 'Pecah string menjadi slice berdasarkan pemisah.',
    },
    {
      label: 'Join',
      insertText: 'Join(, ", ")',
      cursorOffset: 5,
      kind: 'func',
      detail: 'func(elems []string, sep string) string',
      doc: 'Gabungkan slice string dengan pemisah.',
    },
    {
      label: 'Contains',
      insertText: 'Contains(, "")',
      cursorOffset: 9,
      kind: 'func',
      detail: 'func(s, substr string) bool',
      doc: 'Periksa apakah string mengandung substring.',
    },
    {
      label: 'Fields',
      insertText: 'Fields()',
      cursorOffset: 7,
      kind: 'func',
      detail: 'func(s string) []string',
      doc: 'Pecah string berdasarkan whitespace menjadi kata-kata.',
    },
    {
      label: 'TrimSpace',
      insertText: 'TrimSpace()',
      cursorOffset: 10,
      kind: 'func',
      detail: 'func(s string) string',
      doc: 'Hapus spasi/newline di awal dan akhir string.',
    },
    {
      label: 'ReplaceAll',
      insertText: 'ReplaceAll(, "", "")',
      cursorOffset: 11,
      kind: 'func',
      detail: 'func(s, old, new string) string',
      doc: 'Ganti semua kemunculan substring.',
    },
    {
      label: 'HasPrefix',
      insertText: 'HasPrefix(, "")',
      cursorOffset: 10,
      kind: 'func',
      detail: 'func(s, prefix string) bool',
      doc: 'Cek apakah string diawali prefix tertentu.',
    },
    {
      label: 'HasSuffix',
      insertText: 'HasSuffix(, "")',
      cursorOffset: 10,
      kind: 'func',
      detail: 'func(s, suffix string) bool',
      doc: 'Cek apakah string diakhiri suffix tertentu.',
    },
    {
      label: 'Count',
      insertText: 'Count(, "")',
      cursorOffset: 6,
      kind: 'func',
      detail: 'func(s, substr string) int',
      doc: 'Hitung jumlah kemunculan substring.',
    },
  ],
  strconv: [
    {
      label: 'Itoa',
      insertText: 'Itoa()',
      cursorOffset: 5,
      kind: 'func',
      detail: 'func(i int) string',
      doc: 'Konversi int menjadi string.',
    },
    {
      label: 'Atoi',
      insertText: 'Atoi()',
      cursorOffset: 5,
      kind: 'func',
      detail: 'func(s string) (int, error)',
      doc: 'Konversi string menjadi int.',
    },
    {
      label: 'ParseFloat',
      insertText: 'ParseFloat(, 64)',
      cursorOffset: 11,
      kind: 'func',
      detail: 'func(s string, bitSize int) (float64, error)',
      doc: 'Konversi string menjadi float64.',
    },
    {
      label: 'FormatFloat',
      insertText: 'FormatFloat(, \'f\', 2, 64)',
      cursorOffset: 12,
      kind: 'func',
      detail: 'func(f float64, fmt byte, prec, bitSize int) string',
      doc: 'Format angka float64 menjadi string.',
    },
  ],
  math: [
    {
      label: 'Sqrt',
      insertText: 'Sqrt()',
      cursorOffset: 5,
      kind: 'func',
      detail: 'func(x float64) float64',
      doc: 'Akar kuadrat dari x.',
    },
    {
      label: 'Pow',
      insertText: 'Pow(, )',
      cursorOffset: 4,
      kind: 'func',
      detail: 'func(x, y float64) float64',
      doc: 'Hitung x pangkat y.',
    },
    {
      label: 'Abs',
      insertText: 'Abs()',
      cursorOffset: 4,
      kind: 'func',
      detail: 'func(x float64) float64',
      doc: 'Nilai absolut dari x.',
    },
    {
      label: 'Max',
      insertText: 'Max(, )',
      cursorOffset: 4,
      kind: 'func',
      detail: 'func(x, y float64) float64',
      doc: 'Nilai terbesar antara x dan y.',
    },
    {
      label: 'Min',
      insertText: 'Min(, )',
      cursorOffset: 4,
      kind: 'func',
      detail: 'func(x, y float64) float64',
      doc: 'Nilai terkecil antara x dan y.',
    },
    {
      label: 'Floor',
      insertText: 'Floor()',
      cursorOffset: 6,
      kind: 'func',
      detail: 'func(x float64) float64',
      doc: 'Pembulatan ke bawah.',
    },
    {
      label: 'Ceil',
      insertText: 'Ceil()',
      cursorOffset: 5,
      kind: 'func',
      detail: 'func(x float64) float64',
      doc: 'Pembulatan ke atas.',
    },
    {
      label: 'Round',
      insertText: 'Round()',
      cursorOffset: 6,
      kind: 'func',
      detail: 'func(x float64) float64',
      doc: 'Pembulatan ke bilangan bulat terdekat.',
    },
    {
      label: 'Pi',
      insertText: 'Pi',
      kind: 'var',
      detail: 'const float64',
      doc: 'Konstanta matematika π (3.14159...).',
    },
  ],
  sort: [
    {
      label: 'Ints',
      insertText: 'Ints()',
      cursorOffset: 5,
      kind: 'func',
      detail: 'func(x []int)',
      doc: 'Urutkan slice []int secara menaik.',
    },
    {
      label: 'Strings',
      insertText: 'Strings()',
      cursorOffset: 8,
      kind: 'func',
      detail: 'func(x []string)',
      doc: 'Urutkan slice []string secara alfabetis.',
    },
    {
      label: 'Float64s',
      insertText: 'Float64s()',
      cursorOffset: 9,
      kind: 'func',
      detail: 'func(x []float64)',
      doc: 'Urutkan slice []float64 secara menaik.',
    },
  ],
  errors: [
    {
      label: 'New',
      insertText: 'New("")',
      cursorOffset: 5,
      kind: 'func',
      detail: 'func(text string) error',
      doc: 'Buat objek error baru dengan pesan teks.',
    },
  ],
  time: [
    {
      label: 'Sleep',
      insertText: 'Sleep(10 * time.Millisecond)',
      cursorOffset: 6,
      kind: 'func',
      detail: 'func(d Duration)',
      doc: 'Jeda eksekusi / jalankan goroutine kooperatif.',
    },
    {
      label: 'Millisecond',
      insertText: 'Millisecond',
      kind: 'var',
      detail: 'const Duration',
      doc: 'Satuan 1 milidetik.',
    },
    {
      label: 'Second',
      insertText: 'Second',
      kind: 'var',
      detail: 'const Duration',
      doc: 'Satuan 1 detik.',
    },
  ],
};

const GLOBAL_SUGGESTIONS: GoSuggestion[] = [
  // Packages
  { label: 'fmt', insertText: 'fmt.', kind: 'pkg', detail: 'package "fmt"', doc: 'Format I/O (Println, Printf, Scan).' },
  { label: 'strings', insertText: 'strings.', kind: 'pkg', detail: 'package "strings"', doc: 'Manipulasi string (Split, Join, ToUpper).' },
  { label: 'strconv', insertText: 'strconv.', kind: 'pkg', detail: 'package "strconv"', doc: 'Konversi string <-> angka (Atoi, Itoa).' },
  { label: 'math', insertText: 'math.', kind: 'pkg', detail: 'package "math"', doc: 'Fungsi matematika (Sqrt, Pow, Abs).' },
  { label: 'sort', insertText: 'sort.', kind: 'pkg', detail: 'package "sort"', doc: 'Pengurutan slice (Ints, Strings).' },
  { label: 'errors', insertText: 'errors.', kind: 'pkg', detail: 'package "errors"', doc: 'Pembuatan error baru (errors.New).' },
  { label: 'time', insertText: 'time.', kind: 'pkg', detail: 'package "time"', doc: 'Durasi & Sleep untuk goroutine.' },

  // Smart snippets
  {
    label: 'fori',
    insertText: 'for i := 0; i < n; i++ {\n    \n}',
    cursorOffset: 29,
    kind: 'snippet',
    detail: 'for klasik',
    doc: 'Snippet perulangan for i := 0; i < n; i++.',
  },
  {
    label: 'forr',
    insertText: 'for i, v := range items {\n    \n}',
    cursorOffset: 30,
    kind: 'snippet',
    detail: 'for range',
    doc: 'Snippet iterasi slice/map dengan for range.',
  },
  {
    label: 'iferr',
    insertText: 'if err != nil {\n    fmt.Println("Error:", err)\n    return\n}',
    cursorOffset: 57,
    kind: 'snippet',
    detail: 'if err != nil',
    doc: 'Snippet penanganan error idiomatik Go.',
  },
  {
    label: 'func',
    insertText: 'func nama() {\n    \n}',
    cursorOffset: 5,
    kind: 'kw',
    detail: 'deklarasi fungsi',
    doc: 'Buat fungsi baru di Go.',
  },

  // Builtins
  { label: 'len', insertText: 'len()', cursorOffset: 4, kind: 'builtin', detail: 'func(v) int', doc: 'Panjang string, slice, array, atau map.' },
  { label: 'append', insertText: 'append(, )', cursorOffset: 7, kind: 'builtin', detail: 'func(slice, elems...)', doc: 'Tambahkan elemen ke akhir slice.' },
  { label: 'make', insertText: 'make()', cursorOffset: 5, kind: 'builtin', detail: 'func(Type, size...)', doc: 'Alokasi slice, map, atau channel.' },
  { label: 'cap', insertText: 'cap()', cursorOffset: 4, kind: 'builtin', detail: 'func(v) int', doc: 'Kapasitas slice atau channel.' },
  { label: 'delete', insertText: 'delete(, )', cursorOffset: 7, kind: 'builtin', detail: 'func(m, key)', doc: 'Hapus key tertentu dari map.' },
  { label: 'close', insertText: 'close()', cursorOffset: 6, kind: 'builtin', detail: 'func(ch)', doc: 'Tutup channel agar range berhenti.' },

  // Keywords & Types
  { label: 'for', insertText: 'for ', kind: 'kw', detail: 'keyword', doc: 'Perulangan di Go.' },
  { label: 'range', insertText: 'range ', kind: 'kw', detail: 'keyword', doc: 'Iterasi elemen slice, array, map, atau channel.' },
  { label: 'if', insertText: 'if  {\n    \n}', cursorOffset: 3, kind: 'kw', detail: 'keyword', doc: 'Percabangan kondisi.' },
  { label: 'else', insertText: 'else {\n    \n}', cursorOffset: 11, kind: 'kw', detail: 'keyword', doc: 'Cabang alternatif if.' },
  { label: 'switch', insertText: 'switch  {\ncase :\n    \ndefault:\n    \n}', cursorOffset: 7, kind: 'kw', detail: 'keyword', doc: 'Percabangan multi-kasus.' },
  { label: 'return', insertText: 'return ', kind: 'kw', detail: 'keyword', doc: 'Kembalikan nilai dari fungsi.' },
  { label: 'defer', insertText: 'defer ', kind: 'kw', detail: 'keyword', doc: 'Tunda eksekusi hingga fungsi selesai (LIFO).' },
  { label: 'go', insertText: 'go ', kind: 'kw', detail: 'keyword', doc: 'Jalankan fungsi sebagai goroutine.' },
  { label: 'var', insertText: 'var ', kind: 'kw', detail: 'keyword', doc: 'Deklarasi variabel eksplisit.' },
  { label: 'const', insertText: 'const ', kind: 'kw', detail: 'keyword', doc: 'Deklarasi konstanta.' },
  { label: 'type', insertText: 'type  struct {\n    \n}', cursorOffset: 5, kind: 'kw', detail: 'type struct', doc: 'Definisi tipe kustom / struct.' },
  { label: 'struct', insertText: 'struct {\n    \n}', cursorOffset: 13, kind: 'kw', detail: 'keyword', doc: 'Tipe komposit kumpulan field.' },
  { label: 'interface', insertText: 'interface {\n    \n}', cursorOffset: 16, kind: 'kw', detail: 'keyword', doc: 'Kontrak method (polimorfisme implisit).' },
  { label: 'import', insertText: 'import "fmt"', kind: 'kw', detail: 'keyword', doc: 'Impor package standar Go.' },
  { label: 'package', insertText: 'package main', kind: 'kw', detail: 'keyword', doc: 'Deklarasi nama package.' },
  { label: 'map', insertText: 'map[string]int', cursorOffset: 4, kind: 'type', detail: 'map[K]V', doc: 'Koleksi pasangan key-value.' },
  { label: 'chan', insertText: 'chan ', kind: 'type', detail: 'channel', doc: 'Tipe channel untuk komunikasi antar goroutine.' },
  { label: 'string', insertText: 'string', kind: 'type', detail: 'tipe data', doc: 'Teks UTF-8.' },
  { label: 'int', insertText: 'int', kind: 'type', detail: 'tipe data', doc: 'Bilangan bulat.' },
  { label: 'float64', insertText: 'float64', kind: 'type', detail: 'tipe data', doc: 'Bilangan desimal presisi ganda.' },
  { label: 'bool', insertText: 'bool', kind: 'type', detail: 'tipe data', doc: 'Nilai logika true atau false.' },
  { label: 'error', insertText: 'error', kind: 'type', detail: 'tipe data', doc: 'Interface error bawaan Go.' },
  { label: 'true', insertText: 'true', kind: 'kw', detail: 'bool', doc: 'Nilai boolean benar.' },
  { label: 'false', insertText: 'false', kind: 'kw', detail: 'bool', doc: 'Nilai boolean salah.' },
  { label: 'nil', insertText: 'nil', kind: 'kw', detail: 'zero value', doc: 'Nilai kosong untuk pointer, slice, map, error.' },
];

function extractLocalSymbols(code: string): GoSuggestion[] {
  const seen = new Set<string>();
  const out: GoSuggestion[] = [];

  // Functions: func myFunc(
  for (const match of code.matchAll(/\bfunc\s+(?:\([^)]*\)\s*)?([a-zA-Z_]\w*)\s*\(/g)) {
    const name = match[1];
    if (name !== 'main' && !seen.has(name)) {
      seen.add(name);
      out.push({
        label: name,
        insertText: `${name}()`,
        cursorOffset: name.length + 1,
        kind: 'func',
        detail: 'fungsi lokal',
        doc: `Panggil fungsi ${name} yang didefinisikan di file ini.`,
      });
    }
  }

  // Types: type User struct
  for (const match of code.matchAll(/\btype\s+([a-zA-Z_]\w*)\b/g)) {
    const name = match[1];
    if (!seen.has(name)) {
      seen.add(name);
      out.push({
        label: name,
        insertText: name,
        kind: 'type',
        detail: 'tipe lokal',
        doc: `Tipe kustom ${name} di file ini.`,
      });
    }
  }

  // Variables: x := ..., var x ...
  for (const match of code.matchAll(/\b([a-zA-Z_]\w*)\s*:=/g)) {
    const name = match[1];
    if (name !== '_' && !seen.has(name)) {
      seen.add(name);
      out.push({
        label: name,
        insertText: name,
        kind: 'var',
        detail: 'variabel lokal',
        doc: `Variabel lokal '${name}'.`,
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
        detail: 'variabel/konstanta',
        doc: `Identifier '${name}' di file ini.`,
      });
    }
  }

  return out;
}

export function getGoSuggestions(
  code: string,
  cursorPos: number,
  manualTrigger = false,
): AutocompleteResult {
  const before = code.slice(0, cursorPos);
  const lastNewline = before.lastIndexOf('\n');
  const lineText = before.slice(lastNewline + 1);

  // Don't autocomplete inside line comments
  if (lineText.includes('//')) {
    return { items: [], replaceStart: cursorPos, replaceEnd: cursorPos };
  }

  // 1. Package member completion: e.g., "fmt." or "strings.To"
  const memberMatch = lineText.match(/([a-zA-Z_]\w*)\.([a-zA-Z_]\w*)?$/);
  if (memberMatch) {
    const pkg = memberMatch[1];
    const prefix = (memberMatch[2] ?? '').toLowerCase();
    const members = PACKAGE_MEMBERS[pkg];
    if (members) {
      const replaceStart = cursorPos - (memberMatch[2]?.length ?? 0);
      const filtered = members
        .filter((item) => item.label.toLowerCase().startsWith(prefix))
        .slice(0, 8);
      return { items: filtered, replaceStart, replaceEnd: cursorPos };
    }
  }

  // 2. General identifier / keyword / snippet completion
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
    // Skip exact match of the word itself unless manually triggered
    if (!manualTrigger && item.label === word && item.insertText === word) continue;
    if (lower === '' || item.label.toLowerCase().startsWith(lower)) {
      seenLabels.add(item.label);
      combined.push(item);
    }
  }

  return {
    items: combined.slice(0, 8),
    replaceStart,
    replaceEnd: cursorPos,
  };
}
