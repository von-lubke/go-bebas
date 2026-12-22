export type HighlightKind =
  | 'comment'
  | 'string'
  | 'keyword'
  | 'type'
  | 'builtin'
  | 'number'
  | 'func'
  | 'operator'
  | 'plain';

export interface HighlightToken {
  kind: HighlightKind;
  text: string;
}

const GO_KEYWORDS = new Set([
  'package', 'import', 'func', 'return', 'var', 'const', 'type', 'struct',
  'interface', 'map', 'chan', 'if', 'else', 'for', 'range', 'switch',
  'case', 'default', 'break', 'continue', 'defer', 'go', 'select', 'fallthrough',
]);

const GO_TYPES = new Set([
  'int', 'int8', 'int16', 'int32', 'int64', 'uint', 'uint8', 'uint16',
  'uint32', 'uint64', 'float32', 'float64', 'string', 'bool', 'byte',
  'rune', 'error', 'any',
]);

const GO_BUILTINS = new Set([
  'true', 'false', 'nil', 'iota', 'len', 'cap', 'append', 'make',
  'new', 'delete', 'copy', 'close', 'panic', 'min', 'max', 'println', 'print',
]);

export function highlightGoCode(code: string): HighlightToken[] {
  const tokens: HighlightToken[] = [];
  let i = 0;
  const len = code.length;

  while (i < len) {
    const ch = code[i];

    // Single-line comment
    if (ch === '/' && code[i + 1] === '/') {
      const start = i;
      while (i < len && code[i] !== '\n') i++;
      tokens.push({ kind: 'comment', text: code.slice(start, i) });
      continue;
    }

    // Block comment
    if (ch === '/' && code[i + 1] === '*') {
      const start = i;
      i += 2;
      while (i < len && !(code[i] === '*' && code[i + 1] === '/')) i++;
      if (i < len) i += 2;
      tokens.push({ kind: 'comment', text: code.slice(start, i) });
      continue;
    }

    // Double-quoted string
    if (ch === '"') {
      const start = i++;
      while (i < len && code[i] !== '"' && code[i] !== '\n') {
        if (code[i] === '\\' && i + 1 < len) i += 2;
        else i++;
      }
      if (i < len && code[i] === '"') i++;
      tokens.push({ kind: 'string', text: code.slice(start, i) });
      continue;
    }

    // Raw string
    if (ch === '`') {
      const start = i++;
      while (i < len && code[i] !== '`') i++;
      if (i < len) i++;
      tokens.push({ kind: 'string', text: code.slice(start, i) });
      continue;
    }

    // Rune literal
    if (ch === "'") {
      const start = i++;
      while (i < len && code[i] !== "'" && code[i] !== '\n') {
        if (code[i] === '\\' && i + 1 < len) i += 2;
        else i++;
      }
      if (i < len && code[i] === "'") i++;
      tokens.push({ kind: 'string', text: code.slice(start, i) });
      continue;
    }

    // Numbers
    if (ch >= '0' && ch <= '9') {
      const start = i;
      while (i < len && /[0-9a-fA-FxX._]/.test(code[i])) i++;
      tokens.push({ kind: 'number', text: code.slice(start, i) });
      continue;
    }

    // Identifiers
    if (/[a-zA-Z_]/.test(ch)) {
      const start = i;
      while (i < len && /[a-zA-Z0-9_]/.test(code[i])) i++;
      const word = code.slice(start, i);
      let kind: HighlightKind = 'plain';
      if (GO_KEYWORDS.has(word)) kind = 'keyword';
      else if (GO_TYPES.has(word)) kind = 'type';
      else if (GO_BUILTINS.has(word)) kind = 'builtin';
      else if (code[i] === '(') kind = 'func';
      tokens.push({ kind, text: word });
      continue;
    }

    // Operators
    if (':=+-*/%<>!&|'.includes(ch)) {
      const start = i++;
      while (i < len && '=+-&|<>'.includes(code[i]) && i - start < 2) i++;
      tokens.push({ kind: 'operator', text: code.slice(start, i) });
      continue;
    }

    // Plain characters
    const start = i++;
    while (
      i < len &&
      !/[a-zA-Z0-9_"'`/:=+\-*/%<>!&|]/.test(code[i])
    ) {
      i++;
    }
    tokens.push({ kind: 'plain', text: code.slice(start, i) });
  }

  return tokens;
}

export const HIGHLIGHT_CLASS: Record<HighlightKind, string> = {
  comment: 'text-slate-500 italic',
  string: 'text-emerald-300',
  keyword: 'text-sky-400 font-medium',
  type: 'text-cyan-300',
  builtin: 'text-amber-300',
  number: 'text-orange-300',
  func: 'text-indigo-300',
  operator: 'text-sky-200',
  plain: 'text-slate-100',
};
