import { GoDiagnosticMeta, GoErrorCode, GoRuntimeError, GoSyntaxError } from './errors';
import { parseGo } from './parser';
import { checkGoProgram } from './typecheck';
import {
  BlockStmt,
  CallExpr,
  Expr,
  FuncDeclNode,
  ParamSpec,
  ProgramNode,
  Stmt,
  StructFieldSpec,
  TypeExpr,
} from './tokens';

export { GoRuntimeError };

const KNOWN_STDLIB_PACKAGES = new Set([
  'fmt',
  'strings',
  'strconv',
  'math',
  'sort',
  'errors',
  'time',
  'json',
  'slices',
]);

const UTF8_ENCODER = new TextEncoder();
const UTF8_DECODER = new TextDecoder();

function stringToUtf8Bytes(s: string): Uint8Array {
  return UTF8_ENCODER.encode(s);
}

function bytesSliceToString(items: GoValue[]): string {
  const bytes = new Uint8Array(items.length);
  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    bytes[i] = it.kind === 'int' ? it.value & 0xff : 0;
  }
  return UTF8_DECODER.decode(bytes);
}

function stringToByteSliceValue(s: string): GoValue {
  const bytes = stringToUtf8Bytes(s);
  const items: GoValue[] = new Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) {
    items[i] = { kind: 'int', value: bytes[i] };
  }
  return { kind: 'slice', elemType: 'byte', items };
}

function parseJsonStructTag(rawTag?: string): { name: string; omitempty: boolean; skip: boolean } {
  if (!rawTag) return { name: '', omitempty: false, skip: false };
  const match = rawTag.match(/json:"([^"]*)"/);
  if (!match) return { name: '', omitempty: false, skip: false };
  const parts = match[1].split(',');
  const name = parts[0] ?? '';
  if (name === '-' && parts.length === 1) {
    return { name: '', omitempty: false, skip: true };
  }
  return {
    name,
    omitempty: parts.slice(1).includes('omitempty'),
    skip: false,
  };
}

function isExportedGoField(name: string): boolean {
  return name.length > 0 && name[0] >= 'A' && name[0] <= 'Z';
}

function isZeroForJsonOmitEmpty(v: GoValue): boolean {
  switch (v.kind) {
    case 'bool': return !v.value;
    case 'int':
    case 'float': return v.value === 0;
    case 'string': return v.value.length === 0;
    case 'nil': return true;
    case 'slice': return v.items.length === 0;
    case 'map': return v.entries.size === 0;
    case 'pointer': return v.target.value.kind === 'nil';
    default: return false;
  }
}

function goJsonEscapeString(s: string): string {
  return JSON.stringify(s)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026');
}

function marshalGoValueToJson(v: GoValue, prefix = '', indent = '', depth = 0): string {
  const useIndent = indent.length > 0 || prefix.length > 0;
  const nl = (level: number) => (useIndent ? `\n${prefix}${indent.repeat(level)}` : '');
  const colon = useIndent ? ': ' : ':';

  switch (v.kind) {
    case 'nil': return 'null';
    case 'bool': return v.value ? 'true' : 'false';
    case 'int': return String(Math.trunc(v.value));
    case 'float': return Number.isFinite(v.value) ? String(Number(v.value.toPrecision(12))) : 'null';
    case 'string': return goJsonEscapeString(v.value);
    case 'pointer': return marshalGoValueToJson(v.target.value, prefix, indent, depth);
    case 'slice':
    case 'array': {
      if (v.kind === 'slice' && (v.elemType === 'byte' || v.elemType === 'uint8')) {
        const bytes = new Uint8Array(v.items.map((it) => (it.kind === 'int' ? it.value & 0xff : 0)));
        let bin = '';
        for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
        const b64 = typeof btoa === 'function' ? btoa(bin) : Buffer.from(bytes).toString('base64');
        return JSON.stringify(b64);
      }
      if (v.items.length === 0) return '[]';
      const inner = v.items
        .map((it) => `${nl(depth + 1)}${marshalGoValueToJson(it, prefix, indent, depth + 1)}`)
        .join(',');
      return `[${inner}${nl(depth)}]`;
    }
    case 'map': {
      if (v.entries.size === 0) return '{}';
      const keys = Array.from(v.entries.keys()).map((k) => {
        const rawKey = v.rawKeys.get(k);
        return { mapKey: k, label: rawKey ? formatValue(rawKey, 'v') : k.slice(2) };
      });
      keys.sort((a, b) => (a.label < b.label ? -1 : a.label > b.label ? 1 : 0));
      const inner = keys
        .map(({ mapKey, label }) => {
          const val = v.entries.get(mapKey)!;
          return `${nl(depth + 1)}${goJsonEscapeString(label)}${colon}${marshalGoValueToJson(val, prefix, indent, depth + 1)}`;
        })
        .join(',');
      return `{${inner}${nl(depth)}}`;
    }
    case 'struct': {
      const pairs: string[] = [];
      for (const fieldName of v.fieldOrder) {
        if (!isExportedGoField(fieldName)) continue;
        const tagInfo = parseJsonStructTag(v.fieldTags?.[fieldName]);
        if (tagInfo.skip) continue;
        const fieldVal = v.fields[fieldName].value;
        if (tagInfo.omitempty && isZeroForJsonOmitEmpty(fieldVal)) continue;
        const jsonKey = tagInfo.name || fieldName;
        pairs.push(
          `${nl(depth + 1)}${goJsonEscapeString(jsonKey)}${colon}${marshalGoValueToJson(fieldVal, prefix, indent, depth + 1)}`,
        );
      }
      if (pairs.length === 0) return '{}';
      return `{${pairs.join(',')}${nl(depth)}}`;
    }
    default:
      return 'null';
  }
}

function undefinedIdentError(name: string, line?: number, message?: string): GoRuntimeError {
  if (KNOWN_STDLIB_PACKAGES.has(name)) {
    return new GoRuntimeError(
      message ?? `Variabel atau package '${name}' belum dideklarasikan`,
      line,
      'MISSING_IMPORT',
      { pkg: name },
    );
  }
  return new GoRuntimeError(
    message ?? `Identifier '${name}' tidak dikenal`,
    line,
    'UNDEFINED_IDENT',
    { ident: name },
  );
}

export interface Cell {
  value: GoValue;
  isConst?: boolean;
}

export type GoValue =
  | { kind: 'int'; value: number }
  | { kind: 'float'; value: number }
  | { kind: 'string'; value: string }
  | { kind: 'bool'; value: boolean }
  | { kind: 'nil' }
  | { kind: 'slice'; elemType: string; items: GoValue[] }
  | { kind: 'array'; elemType: string; items: GoValue[] }
  | { kind: 'map'; keyType: string; valType: string; entries: Map<string, GoValue>; rawKeys: Map<string, GoValue> }
  | { kind: 'struct'; typeName: string; fields: Record<string, Cell>; fieldOrder: string[]; fieldTags?: Record<string, string> }
  | { kind: 'builder'; buf: string }
  | { kind: 'pointer'; target: Cell; elemType: string }
  | { kind: 'chan'; elemType: string; queue: GoValue[]; closed: boolean; bufferSize: number }
  | { kind: 'error'; message: string }
  | { kind: 'package'; name: string; exports: Record<string, GoValue> }
  | {
      kind: 'func';
      name: string;
      params: ParamSpec[];
      returns: ParamSpec[];
      body: BlockStmt;
      closure: Env;
      receiver?: { name: string; cell: Cell; isPtr: boolean };
    }
  | { kind: 'nativeFunc'; name: string; fn: (args: GoValue[], line: number) => GoValue[] };

class ReturnSignal {
  values: GoValue[];
  constructor(values: GoValue[]) {
    this.values = values;
  }
}

class BreakSignal {}
class ContinueSignal {}

class Env {
  private vars = new Map<string, Cell>();
  parent: Env | null;

  constructor(parent: Env | null = null) {
    this.parent = parent;
  }

  define(name: string, value: GoValue, isConst = false): Cell {
    const cell: Cell = { value, isConst };
    if (name !== '_') {
      this.vars.set(name, cell);
    }
    return cell;
  }

  defineCell(name: string, cell: Cell): void {
    if (name !== '_') {
      this.vars.set(name, cell);
    }
  }

  hasLocal(name: string): boolean {
    return this.vars.has(name);
  }

  getCell(name: string): Cell | null {
    if (this.vars.has(name)) return this.vars.get(name)!;
    if (this.parent) return this.parent.getCell(name);
    return null;
  }

  set(name: string, value: GoValue, line?: number): void {
    if (name === '_') return;
    const cell = this.getCell(name);
    if (!cell) {
      throw undefinedIdentError(name, line, `Variabel '${name}' belum dideklarasikan`);
    }
    if (cell.isConst) {
      throw new GoRuntimeError(`Tidak dapat mengubah nilai konstanta '${name}'`, line, 'CONST_ASSIGN', { ident: name });
    }
    cell.value = value;
  }
}

export interface GoRunResult {
  stdout: string;
  error: string | null;
  errorCode: GoErrorCode | null;
  errorMeta?: GoDiagnosticMeta;
  executionMs: number;
}

function typeExprToName(t: TypeExpr): string {
  switch (t.kind) {
    case 'IdentType': return t.pkg ? `${t.pkg}.${t.name}` : t.name;
    case 'SliceType': return `[]${typeExprToName(t.elem)}`;
    case 'ArrayType': return `[...]${typeExprToName(t.elem)}`;
    case 'MapType': return `map[${typeExprToName(t.key)}]${typeExprToName(t.value)}`;
    case 'PointerType': return `*${typeExprToName(t.elem)}`;
    case 'ChanType': return `chan ${typeExprToName(t.elem)}`;
    case 'StructType': return 'struct';
    case 'InterfaceType': return 'interface{}';
    case 'FuncType': return 'func';
  }
}

function goTypeOf(v: GoValue): string {
  switch (v.kind) {
    case 'int': return 'int';
    case 'float': return 'float64';
    case 'string': return 'string';
    case 'bool': return 'bool';
    case 'nil': return '<nil>';
    case 'slice': return `[]${v.elemType}`;
    case 'array': return `[${v.items.length}]${v.elemType}`;
    case 'map': return `map[${v.keyType}]${v.valType}`;
    case 'struct': return `main.${v.typeName}`;
    case 'builder': return 'strings.Builder';
    case 'pointer': return `*${v.elemType}`;
    case 'chan': return `chan ${v.elemType}`;
    case 'error': return '*errors.errorString';
    case 'func': return 'func()';
    case 'nativeFunc': return 'func()';
    case 'package': return `package ${v.name}`;
  }
}

function mapKeyStr(v: GoValue): string {
  switch (v.kind) {
    case 'string': return `s:${v.value}`;
    case 'int': return `i:${v.value}`;
    case 'float': return `f:${v.value}`;
    case 'bool': return `b:${v.value}`;
    default: return `o:${formatValue(v, 'v')}`;
  }
}

export function formatValue(v: GoValue, verb = 'v', plusFlag = false): string {
  if (verb === 'T') {
    return goTypeOf(v);
  }
  switch (v.kind) {
    case 'int':
      if (verb === 'c') return String.fromCodePoint(v.value);
      if (verb === 'b') return Math.trunc(v.value).toString(2);
      if (verb === 'x') return Math.trunc(v.value).toString(16);
      if (verb === 'X') return Math.trunc(v.value).toString(16).toUpperCase();
      if (verb === 'o') return Math.trunc(v.value).toString(8);
      if (verb === 'f') return v.value.toFixed(6);
      return String(Math.trunc(v.value));
    case 'float':
      if (verb === 'f') return v.value.toFixed(6);
      if (verb === 'd') return String(Math.trunc(v.value));
      return String(Number(v.value.toPrecision(12)));
    case 'string':
      if (verb === 'q') return JSON.stringify(v.value);
      return v.value;
    case 'bool':
      return v.value ? 'true' : 'false';
    case 'nil':
      return '<nil>';
    case 'error':
      return v.message;
    case 'slice':
    case 'array':
      return `[${v.items.map((it) => formatValue(it, 'v')).join(' ')}]`;
    case 'map': {
      const pairs: [string, string][] = [];
      for (const [k, val] of v.entries.entries()) {
        const rawKey = v.rawKeys.get(k);
        const keyDisplay = rawKey ? formatValue(rawKey, 'v') : k.slice(2);
        pairs.push([keyDisplay, formatValue(val, 'v')]);
      }
      pairs.sort((a, b) => a[0].localeCompare(b[0]));
      return `map[${pairs.map(([k, val]) => `${k}:${val}`).join(' ')}]`;
    }
    case 'struct': {
      if (plusFlag) {
        const parts = v.fieldOrder.map((f) => `${f}:${formatValue(v.fields[f].value, 'v')}`);
        return `{${parts.join(' ')}}`;
      }
      const parts = v.fieldOrder.map((f) => formatValue(v.fields[f].value, 'v'));
      return `{${parts.join(' ')}}`;
    }
    case 'builder':
      return v.buf;
    case 'pointer':
      if (v.target.value.kind === 'struct') {
        return `&${formatValue(v.target.value, verb, plusFlag)}`;
      }
      return `0xc000010000`;
    case 'chan':
      return `0xc000020000`;
    case 'func':
    case 'nativeFunc':
      return `0x401000`;
    case 'package':
      return `<package ${v.name}>`;
  }
}

function sprintfGo(fmtStr: string, args: GoValue[]): string {
  let result = '';
  let argIdx = 0;
  let i = 0;

  while (i < fmtStr.length) {
    if (fmtStr[i] !== '%') {
      result += fmtStr[i++];
      continue;
    }
    if (fmtStr[i + 1] === '%') {
      result += '%';
      i += 2;
      continue;
    }
    i++; // skip %
    let plusFlag = false;
    let zeroPad = false;
    let leftAlign = false;
    while (i < fmtStr.length && (fmtStr[i] === '+' || fmtStr[i] === '-' || fmtStr[i] === '0' || fmtStr[i] === '#' || fmtStr[i] === ' ')) {
      if (fmtStr[i] === '+') plusFlag = true;
      if (fmtStr[i] === '0') zeroPad = true;
      if (fmtStr[i] === '-') leftAlign = true;
      i++;
    }
    let widthStr = '';
    while (i < fmtStr.length && fmtStr[i] >= '0' && fmtStr[i] <= '9') {
      widthStr += fmtStr[i++];
    }
    let precision: number | null = null;
    if (fmtStr[i] === '.') {
      i++;
      let precStr = '';
      while (i < fmtStr.length && fmtStr[i] >= '0' && fmtStr[i] <= '9') {
        precStr += fmtStr[i++];
      }
      precision = precStr.length > 0 ? parseInt(precStr, 10) : 0;
    }
    const verb = fmtStr[i++] || 'v';
    const val = args[argIdx++];
    if (!val) {
      result += `%!${verb}(MISSING)`;
      continue;
    }

    let formatted: string;
    if (verb === 'f' || verb === 'g') {
      const num = val.kind === 'float' || val.kind === 'int' ? val.value : 0;
      if (verb === 'f') {
        formatted = num.toFixed(precision !== null ? precision : 6);
      } else {
        formatted = precision !== null ? num.toPrecision(precision) : String(num);
      }
    } else if (verb === 's' && precision !== null) {
      formatted = formatValue(val, 's').slice(0, precision);
    } else {
      formatted = formatValue(val, verb, plusFlag);
    }

    const width = widthStr ? parseInt(widthStr, 10) : 0;
    if (width > formatted.length) {
      const padChar = zeroPad && !leftAlign ? '0' : ' ';
      const pad = padChar.repeat(width - formatted.length);
      formatted = leftAlign ? formatted + pad : pad + formatted;
    }
    result += formatted;
  }

  return result;
}

class GoInterpreter {
  private stdout = '';
  private stdinTokens: string[] = [];
  private stdinPos = 0;
  private steps = 0;
  private readonly MAX_STEPS = 60000;

  private typeDefs = new Map<string, TypeExpr>();
  private methods = new Map<string, Map<string, FuncDeclNode>>();
  private pendingGoroutines: (() => void)[] = [];
  private globalEnv = new Env(null);

  constructor(stdin: string) {
    const trimmed = stdin.trim();
    this.stdinTokens = trimmed.length > 0 ? trimmed.split(/\s+/) : [];
  }

  private consumeFuel(amount: number, line?: number): void {
    this.steps += amount;
    if (this.steps > this.MAX_STEPS) {
      throw new GoRuntimeError(
        'Batas eksekusi tercapai (kemungkinan terjadi infinite loop atau alokasi terlalu besar). Periksa kondisi perulangan kamu.',
        line,
        'EXECUTION_LIMIT',
      );
    }
  }

  private tick(line?: number): void {
    this.consumeFuel(1, line);
  }

  private cloneValue(v: GoValue): GoValue {
    if (v.kind === 'struct') {
      const fields: Record<string, Cell> = {};
      for (const k of v.fieldOrder) {
        fields[k] = { value: this.cloneValue(v.fields[k].value) };
      }
      return {
        kind: 'struct',
        typeName: v.typeName,
        fields,
        fieldOrder: [...v.fieldOrder],
        fieldTags: v.fieldTags ? { ...v.fieldTags } : undefined,
      };
    }
    if (v.kind === 'builder') {
      return { kind: 'builder', buf: v.buf };
    }
    if (v.kind === 'array') {
      return { kind: 'array', elemType: v.elemType, items: v.items.map((it) => this.cloneValue(it)) };
    }
    return v;
  }

  private zeroValue(t: TypeExpr): GoValue {
    switch (t.kind) {
      case 'IdentType': {
        if (t.pkg === 'strings' && t.name === 'Builder') {
          return { kind: 'builder', buf: '' };
        }
        if (['int', 'int8', 'int16', 'int32', 'int64', 'uint', 'uint8', 'uint16', 'uint32', 'uint64', 'byte', 'rune'].includes(t.name)) {
          return { kind: 'int', value: 0 };
        }
        if (t.name === 'float32' || t.name === 'float64') {
          return { kind: 'float', value: 0 };
        }
        if (t.name === 'string') {
          return { kind: 'string', value: '' };
        }
        if (t.name === 'bool') {
          return { kind: 'bool', value: false };
        }
        if (t.name === 'error' || t.name === 'any') {
          return { kind: 'nil' };
        }
        const def = this.typeDefs.get(t.name);
        if (def) {
          if (def.kind === 'StructType') {
            return this.createZeroStruct(t.name, def.fields);
          }
          return this.zeroValue(def);
        }
        return { kind: 'nil' };
      }
      case 'SliceType':
        return { kind: 'slice', elemType: typeExprToName(t.elem), items: [] };
      case 'ArrayType': {
        let len = 0;
        if (t.length) {
          const lv = this.evalExpr(t.length, this.globalEnv);
          if (lv.kind === 'int') len = lv.value;
        }
        const items: GoValue[] = [];
        for (let i = 0; i < len; i++) {
          items.push(this.zeroValue(t.elem));
        }
        return { kind: 'array', elemType: typeExprToName(t.elem), items };
      }
      case 'MapType':
        return {
          kind: 'map',
          keyType: typeExprToName(t.key),
          valType: typeExprToName(t.value),
          entries: new Map(),
          rawKeys: new Map(),
        };
      case 'PointerType':
        return { kind: 'nil' };
      case 'ChanType':
        return { kind: 'chan', elemType: typeExprToName(t.elem), queue: [], closed: false, bufferSize: 0 };
      case 'StructType':
        return this.createZeroStruct('struct', t.fields);
      case 'InterfaceType':
      case 'FuncType':
        return { kind: 'nil' };
    }
  }

  private createZeroStruct(typeName: string, specs: StructFieldSpec[]): GoValue {
    const fields: Record<string, Cell> = {};
    const fieldOrder: string[] = [];
    const fieldTags: Record<string, string> = {};
    for (const f of specs) {
      fields[f.name] = { value: this.zeroValue(f.type) };
      fieldOrder.push(f.name);
      if (f.tag) {
        fieldTags[f.name] = f.tag;
      }
    }
    return { kind: 'struct', typeName, fields, fieldOrder, fieldTags };
  }

  private setupBuiltins(): void {
    this.globalEnv.define('true', { kind: 'bool', value: true }, true);
    this.globalEnv.define('false', { kind: 'bool', value: false }, true);
    this.globalEnv.define('nil', { kind: 'nil' }, true);

    const native = (name: string, fn: (args: GoValue[], line: number) => GoValue[]) => {
      this.globalEnv.define(name, { kind: 'nativeFunc', name, fn });
    };

    native('len', (args, line) => {
      const v = args[0];
      if (!v) throw new GoRuntimeError('len() membutuhkan 1 argumen', line);
      if (v.kind === 'string') return [{ kind: 'int', value: stringToUtf8Bytes(v.value).length }];
      if (v.kind === 'slice' || v.kind === 'array') return [{ kind: 'int', value: v.items.length }];
      if (v.kind === 'map') return [{ kind: 'int', value: v.entries.size }];
      if (v.kind === 'chan') return [{ kind: 'int', value: v.queue.length }];
      if (v.kind === 'nil') return [{ kind: 'int', value: 0 }];
      throw new GoRuntimeError(`len() tidak mendukung tipe ${goTypeOf(v)}`, line);
    });

    native('cap', (args, line) => {
      const v = args[0];
      if (!v) throw new GoRuntimeError('cap() membutuhkan 1 argumen', line);
      if (v.kind === 'slice' || v.kind === 'array') return [{ kind: 'int', value: v.items.length }];
      if (v.kind === 'chan') return [{ kind: 'int', value: v.bufferSize }];
      return [{ kind: 'int', value: 0 }];
    });

    native('append', (args, line) => {
      const s = args[0];
      if (!s || (s.kind !== 'slice' && s.kind !== 'nil')) {
        throw new GoRuntimeError('Argumen pertama append() harus berupa slice', line);
      }
      const elemType = s.kind === 'slice' ? s.elemType : 'any';
      this.consumeFuel(Math.max(1, args.length - 1), line);
      const existing = s.kind === 'slice' ? [...s.items] : [];
      for (let i = 1; i < args.length; i++) {
        existing.push(this.cloneValue(args[i]));
      }
      return [{ kind: 'slice', elemType, items: existing }];
    });

    native('delete', (args, line) => {
      const m = args[0];
      const key = args[1];
      if (!m || m.kind !== 'map') {
        throw new GoRuntimeError('Argumen pertama delete() harus berupa map', line);
      }
      if (key) {
        const ks = mapKeyStr(key);
        m.entries.delete(ks);
        m.rawKeys.delete(ks);
      }
      return [];
    });

    native('copy', (args, line) => {
      const dst = args[0];
      const src = args[1];
      if (!dst || !src || dst.kind !== 'slice' || (src.kind !== 'slice' && src.kind !== 'array')) {
        throw new GoRuntimeError('copy() membutuhkan dua slice', line);
      }
      const n = Math.min(dst.items.length, src.items.length);
      this.consumeFuel(Math.max(1, n), line);
      for (let i = 0; i < n; i++) {
        dst.items[i] = this.cloneValue(src.items[i]);
      }
      return [{ kind: 'int', value: n }];
    });

    native('close', (args, line) => {
      const ch = args[0];
      if (!ch || ch.kind !== 'chan') {
        throw new GoRuntimeError('close() hanya dapat digunakan pada channel', line);
      }
      if (ch.closed) {
        throw new GoRuntimeError('panic: close of closed channel', line);
      }
      ch.closed = true;
      return [];
    });

    native('min', (args, line) => {
      if (args.length === 0) throw new GoRuntimeError('min() membutuhkan minimal 1 argumen', line);
      let best = args[0];
      for (let i = 1; i < args.length; i++) {
        if (this.compareValues(args[i], best, line) < 0) best = args[i];
      }
      return [best];
    });

    native('max', (args, line) => {
      if (args.length === 0) throw new GoRuntimeError('max() membutuhkan minimal 1 argumen', line);
      let best = args[0];
      for (let i = 1; i < args.length; i++) {
        if (this.compareValues(args[i], best, line) > 0) best = args[i];
      }
      return [best];
    });

    native('println', (args) => {
      this.stdout += args.map((a) => formatValue(a, 'v')).join(' ') + '\n';
      return [];
    });

    native('print', (args) => {
      this.stdout += args.map((a) => formatValue(a, 'v')).join('');
      return [];
    });

    native('panic', (args, line) => {
      const msg = args.length > 0 ? formatValue(args[0], 'v') : 'panic';
      throw new GoRuntimeError(`panic: ${msg}`, line);
    });

    // Type conversions
    const intTypes = ['int', 'int8', 'int16', 'int32', 'int64', 'uint', 'uint8', 'uint16', 'uint32', 'uint64', 'byte', 'rune'];
    for (const t of intTypes) {
      native(t, (args, line) => {
        const v = args[0];
        if (!v) throw new GoRuntimeError(`${t}() membutuhkan 1 argumen`, line);
        if (v.kind === 'int') return [{ kind: 'int', value: Math.trunc(v.value) }];
        if (v.kind === 'float') return [{ kind: 'int', value: Math.trunc(v.value) }];
        if (v.kind === 'string') return [{ kind: 'int', value: parseInt(v.value, 10) || 0 }];
        throw new GoRuntimeError(`Tidak dapat mengonversi ${goTypeOf(v)} ke ${t}`, line);
      });
    }

    for (const t of ['float32', 'float64']) {
      native(t, (args, line) => {
        const v = args[0];
        if (!v) throw new GoRuntimeError(`${t}() membutuhkan 1 argumen`, line);
        if (v.kind === 'int' || v.kind === 'float') return [{ kind: 'float', value: v.value }];
        if (v.kind === 'string') return [{ kind: 'float', value: parseFloat(v.value) || 0 }];
        throw new GoRuntimeError(`Tidak dapat mengonversi ${goTypeOf(v)} ke ${t}`, line);
      });
    }

    native('string', (args) => {
      const v = args[0];
      if (!v) return [{ kind: 'string', value: '' }];
      if (v.kind === 'string') return [v];
      if (v.kind === 'int') return [{ kind: 'string', value: String.fromCodePoint(v.value) }];
      if (v.kind === 'slice') {
        if (v.elemType === 'byte' || v.elemType === 'uint8') {
          return [{ kind: 'string', value: bytesSliceToString(v.items) }];
        }
        const str = v.items.map((it) => (it.kind === 'int' ? String.fromCodePoint(it.value) : formatValue(it))).join('');
        return [{ kind: 'string', value: str }];
      }
      return [{ kind: 'string', value: formatValue(v) }];
    });
  }

  private createStdlibPackage(pkgPath: string): GoValue {
    const fn = (name: string, impl: (args: GoValue[], line: number) => GoValue[]): GoValue => ({
      kind: 'nativeFunc',
      name,
      fn: impl,
    });

    if (pkgPath === 'fmt') {
      return {
        kind: 'package',
        name: 'fmt',
        exports: {
          Print: fn('fmt.Print', (args) => {
            let out = '';
            for (let i = 0; i < args.length; i++) {
              if (i > 0 && args[i - 1].kind !== 'string' && args[i].kind !== 'string') {
                out += ' ';
              }
              out += formatValue(args[i], 'v');
            }
            this.stdout += out;
            return [{ kind: 'int', value: out.length }, { kind: 'nil' }];
          }),
          Println: fn('fmt.Println', (args) => {
            const out = args.map((a) => formatValue(a, 'v')).join(' ') + '\n';
            this.stdout += out;
            return [{ kind: 'int', value: out.length }, { kind: 'nil' }];
          }),
          Printf: fn('fmt.Printf', (args, line) => {
            if (!args[0] || args[0].kind !== 'string') {
              throw new GoRuntimeError('Argumen pertama fmt.Printf harus berupa format string', line);
            }
            const out = sprintfGo(args[0].value, args.slice(1));
            this.stdout += out;
            return [{ kind: 'int', value: out.length }, { kind: 'nil' }];
          }),
          Sprint: fn('fmt.Sprint', (args) => {
            let out = '';
            for (let i = 0; i < args.length; i++) {
              if (i > 0 && args[i - 1].kind !== 'string' && args[i].kind !== 'string') {
                out += ' ';
              }
              out += formatValue(args[i], 'v');
            }
            return [{ kind: 'string', value: out }];
          }),
          Sprintln: fn('fmt.Sprintln', (args) => {
            return [{ kind: 'string', value: args.map((a) => formatValue(a, 'v')).join(' ') + '\n' }];
          }),
          Sprintf: fn('fmt.Sprintf', (args, line) => {
            if (!args[0] || args[0].kind !== 'string') {
              throw new GoRuntimeError('Argumen pertama fmt.Sprintf harus berupa format string', line);
            }
            return [{ kind: 'string', value: sprintfGo(args[0].value, args.slice(1)) }];
          }),
          Errorf: fn('fmt.Errorf', (args, line) => {
            if (!args[0] || args[0].kind !== 'string') {
              throw new GoRuntimeError('Argumen pertama fmt.Errorf harus berupa format string', line);
            }
            return [{ kind: 'error', message: sprintfGo(args[0].value, args.slice(1)) }];
          }),
          Scan: fn('fmt.Scan', (args, line) => this.handleScan(args, line)),
          Scanln: fn('fmt.Scanln', (args, line) => this.handleScan(args, line)),
          Scanf: fn('fmt.Scanf', (args, line) => this.handleScan(args.slice(1), line)),
        },
      };
    }

    if (pkgPath === 'strings') {
      const strArg = (a: GoValue | undefined, line: number) => {
        if (!a || a.kind !== 'string') throw new GoRuntimeError('Argumen string diharapkan', line);
        return a.value;
      };
      return {
        kind: 'package',
        name: 'strings',
        exports: {
          ToUpper: fn('strings.ToUpper', (args, line) => [{ kind: 'string', value: strArg(args[0], line).toUpperCase() }]),
          ToLower: fn('strings.ToLower', (args, line) => [{ kind: 'string', value: strArg(args[0], line).toLowerCase() }]),
          Contains: fn('strings.Contains', (args, line) => [
            { kind: 'bool', value: strArg(args[0], line).includes(strArg(args[1], line)) },
          ]),
          HasPrefix: fn('strings.HasPrefix', (args, line) => [
            { kind: 'bool', value: strArg(args[0], line).startsWith(strArg(args[1], line)) },
          ]),
          HasSuffix: fn('strings.HasSuffix', (args, line) => [
            { kind: 'bool', value: strArg(args[0], line).endsWith(strArg(args[1], line)) },
          ]),
          TrimSpace: fn('strings.TrimSpace', (args, line) => [{ kind: 'string', value: strArg(args[0], line).trim() }]),
          Split: fn('strings.Split', (args, line) => {
            const parts = strArg(args[0], line).split(strArg(args[1], line));
            return [{ kind: 'slice', elemType: 'string', items: parts.map((p) => ({ kind: 'string', value: p })) }];
          }),
          Fields: fn('strings.Fields', (args, line) => {
            const trimmed = strArg(args[0], line).trim();
            const parts = trimmed.length === 0 ? [] : trimmed.split(/\s+/);
            return [{ kind: 'slice', elemType: 'string', items: parts.map((p) => ({ kind: 'string', value: p })) }];
          }),
          Join: fn('strings.Join', (args, line) => {
            const slice = args[0];
            if (!slice || slice.kind !== 'slice') throw new GoRuntimeError('Argumen pertama strings.Join harus []string', line);
            const sep = strArg(args[1], line);
            return [{ kind: 'string', value: slice.items.map((it) => formatValue(it, 's')).join(sep) }];
          }),
          Repeat: fn('strings.Repeat', (args, line) => {
            const s = strArg(args[0], line);
            const n = args[1]?.kind === 'int' ? args[1].value : 0;
            if (n < 0) {
              throw new GoRuntimeError('strings.Repeat: count tidak boleh negatif', line);
            }
            this.consumeFuel(Math.max(1, n * Math.max(1, s.length)), line);
            return [{ kind: 'string', value: s.repeat(n) }];
          }),
          ReplaceAll: fn('strings.ReplaceAll', (args, line) => [
            { kind: 'string', value: strArg(args[0], line).split(strArg(args[1], line)).join(strArg(args[2], line)) },
          ]),
          Replace: fn('strings.Replace', (args, line) => {
            const s = strArg(args[0], line);
            const oldStr = strArg(args[1], line);
            const newStr = strArg(args[2], line);
            const n = args[3]?.kind === 'int' ? args[3].value : -1;
            if (n < 0) return [{ kind: 'string', value: s.split(oldStr).join(newStr) }];
            let out = s;
            for (let i = 0; i < n; i++) {
              out = out.replace(oldStr, newStr);
            }
            return [{ kind: 'string', value: out }];
          }),
          Count: fn('strings.Count', (args, line) => {
            const s = strArg(args[0], line);
            const sub = strArg(args[1], line);
            if (sub === '') return [{ kind: 'int', value: s.length + 1 }];
            return [{ kind: 'int', value: s.split(sub).length - 1 }];
          }),
          Index: fn('strings.Index', (args, line) => [
            { kind: 'int', value: strArg(args[0], line).indexOf(strArg(args[1], line)) },
          ]),
        },
      };
    }

    if (pkgPath === 'strconv') {
      return {
        kind: 'package',
        name: 'strconv',
        exports: {
          Itoa: fn('strconv.Itoa', (args) => {
            const n = args[0]?.kind === 'int' ? args[0].value : 0;
            return [{ kind: 'string', value: String(Math.trunc(n)) }];
          }),
          Atoi: fn('strconv.Atoi', (args) => {
            const s = args[0]?.kind === 'string' ? args[0].value.trim() : '';
            if (!/^-?\d+$/.test(s)) {
              return [{ kind: 'int', value: 0 }, { kind: 'error', message: `strconv.Atoi: parsing "${s}": invalid syntax` }];
            }
            return [{ kind: 'int', value: parseInt(s, 10) }, { kind: 'nil' }];
          }),
          ParseFloat: fn('strconv.ParseFloat', (args) => {
            const s = args[0]?.kind === 'string' ? args[0].value.trim() : '';
            const n = Number(s);
            if (s === '' || Number.isNaN(n)) {
              return [{ kind: 'float', value: 0 }, { kind: 'error', message: `strconv.ParseFloat: parsing "${s}": invalid syntax` }];
            }
            return [{ kind: 'float', value: n }, { kind: 'nil' }];
          }),
          FormatFloat: fn('strconv.FormatFloat', (args) => {
            const n = args[0]?.kind === 'float' || args[0]?.kind === 'int' ? args[0].value : 0;
            const prec = args[2]?.kind === 'int' ? args[2].value : 2;
            return [{ kind: 'string', value: prec >= 0 ? n.toFixed(prec) : String(n) }];
          }),
        },
      };
    }

    if (pkgPath === 'math') {
      const num = (v: GoValue | undefined) => (v && (v.kind === 'float' || v.kind === 'int') ? v.value : 0);
      return {
        kind: 'package',
        name: 'math',
        exports: {
          Pi: { kind: 'float', value: Math.PI },
          Abs: fn('math.Abs', (args) => [{ kind: 'float', value: Math.abs(num(args[0])) }]),
          Sqrt: fn('math.Sqrt', (args) => [{ kind: 'float', value: Math.sqrt(num(args[0])) }]),
          Pow: fn('math.Pow', (args) => [{ kind: 'float', value: Math.pow(num(args[0]), num(args[1])) }]),
          Max: fn('math.Max', (args) => [{ kind: 'float', value: Math.max(num(args[0]), num(args[1])) }]),
          Min: fn('math.Min', (args) => [{ kind: 'float', value: Math.min(num(args[0]), num(args[1])) }]),
          Floor: fn('math.Floor', (args) => [{ kind: 'float', value: Math.floor(num(args[0])) }]),
          Ceil: fn('math.Ceil', (args) => [{ kind: 'float', value: Math.ceil(num(args[0])) }]),
          Round: fn('math.Round', (args) => [{ kind: 'float', value: Math.round(num(args[0])) }]),
        },
      };
    }

    if (pkgPath === 'sort') {
      return {
        kind: 'package',
        name: 'sort',
        exports: {
          Ints: fn('sort.Ints', (args, line) => {
            const s = args[0];
            if (!s || s.kind !== 'slice') throw new GoRuntimeError('sort.Ints membutuhkan []int', line);
            s.items.sort((a, b) => (a.kind === 'int' && b.kind === 'int' ? a.value - b.value : 0));
            return [];
          }),
          Strings: fn('sort.Strings', (args, line) => {
            const s = args[0];
            if (!s || s.kind !== 'slice') throw new GoRuntimeError('sort.Strings membutuhkan []string', line);
            s.items.sort((a, b) => (a.kind === 'string' && b.kind === 'string' ? a.value.localeCompare(b.value) : 0));
            return [];
          }),
          Float64s: fn('sort.Float64s', (args, line) => {
            const s = args[0];
            if (!s || s.kind !== 'slice') throw new GoRuntimeError('sort.Float64s membutuhkan []float64', line);
            s.items.sort((a, b) => ((a.kind === 'float' || a.kind === 'int') && (b.kind === 'float' || b.kind === 'int') ? a.value - b.value : 0));
            return [];
          }),
        },
      };
    }

    if (pkgPath === 'errors') {
      return {
        kind: 'package',
        name: 'errors',
        exports: {
          New: fn('errors.New', (args) => {
            const msg = args[0]?.kind === 'string' ? args[0].value : '';
            return [{ kind: 'error', message: msg }];
          }),
        },
      };
    }

    if (pkgPath === 'time') {
      return {
        kind: 'package',
        name: 'time',
        exports: {
          Millisecond: { kind: 'int', value: 1 },
          Second: { kind: 'int', value: 1000 },
          Sleep: fn('time.Sleep', () => {
            // Drain cooperative goroutines on Sleep
            this.drainGoroutines();
            return [];
          }),
        },
      };
    }

    if (pkgPath === 'encoding/json') {
      return {
        kind: 'package',
        name: 'json',
        exports: {
          Marshal: fn('json.Marshal', (args, line) => {
            const val = args[0] ?? { kind: 'nil' };
            const jsonText = marshalGoValueToJson(val);
            this.consumeFuel(Math.max(1, jsonText.length), line);
            return [stringToByteSliceValue(jsonText), { kind: 'nil' }];
          }),
          MarshalIndent: fn('json.MarshalIndent', (args, line) => {
            const val = args[0] ?? { kind: 'nil' };
            const prefix = args[1]?.kind === 'string' ? args[1].value : '';
            const indent = args[2]?.kind === 'string' ? args[2].value : '';
            const jsonText = marshalGoValueToJson(val, prefix, indent, 0);
            this.consumeFuel(Math.max(1, jsonText.length), line);
            return [stringToByteSliceValue(jsonText), { kind: 'nil' }];
          }),
          Unmarshal: fn('json.Unmarshal', (args, line) => {
            const raw = args[0];
            const target = args[1];
            if (!target || target.kind !== 'pointer') {
              return [{ kind: 'error', message: 'json: Unmarshal(non-pointer)' }];
            }
            let jsonStr = '';
            if (raw?.kind === 'slice') {
              jsonStr = bytesSliceToString(raw.items);
            } else if (raw?.kind === 'string') {
              jsonStr = raw.value;
            } else {
              return [{ kind: 'error', message: 'json: argumen pertama Unmarshal harus []byte' }];
            }
            this.consumeFuel(Math.max(1, jsonStr.length), line);
            let parsed: unknown;
            try {
              parsed = JSON.parse(jsonStr);
            } catch (err) {
              return [{ kind: 'error', message: err instanceof Error ? err.message : 'invalid JSON' }];
            }
            try {
              target.target.value = this.unmarshalJsonValue(parsed, target.target.value, line);
              return [{ kind: 'nil' }];
            } catch (err) {
              return [{ kind: 'error', message: err instanceof Error ? err.message : 'json unmarshal error' }];
            }
          }),
        },
      };
    }

    if (pkgPath === 'slices') {
      return {
        kind: 'package',
        name: 'slices',
        exports: {
          Sort: fn('slices.Sort', (args, line) => {
            const s = args[0];
            if (!s || s.kind !== 'slice') throw new GoRuntimeError('slices.Sort membutuhkan slice', line);
            s.items.sort((a, b) => this.compareValues(a, b, line));
            return [];
          }),
          Contains: fn('slices.Contains', (args, line) => {
            const s = args[0];
            const target = args[1];
            if (!s || s.kind !== 'slice') throw new GoRuntimeError('slices.Contains membutuhkan slice', line);
            const found = Boolean(target && s.items.some((it) => this.valuesEqual(it, target)));
            return [{ kind: 'bool', value: found }];
          }),
          Index: fn('slices.Index', (args, line) => {
            const s = args[0];
            const target = args[1];
            if (!s || s.kind !== 'slice') throw new GoRuntimeError('slices.Index membutuhkan slice', line);
            const idx = target ? s.items.findIndex((it) => this.valuesEqual(it, target)) : -1;
            return [{ kind: 'int', value: idx }];
          }),
          Reverse: fn('slices.Reverse', (args, line) => {
            const s = args[0];
            if (!s || s.kind !== 'slice') throw new GoRuntimeError('slices.Reverse membutuhkan slice', line);
            s.items.reverse();
            return [];
          }),
        },
      };
    }

    return { kind: 'package', name: pkgPath, exports: {} };
  }

  private unmarshalJsonValue(jsVal: unknown, target: GoValue, line: number): GoValue {
    if (jsVal === null) {
      if (target.kind === 'pointer') return { kind: 'nil' };
      return target;
    }

    if (target.kind === 'pointer') {
      target.target.value = this.unmarshalJsonValue(jsVal, target.target.value, line);
      return target;
    }

    if (target.kind === 'int') {
      if (typeof jsVal !== 'number') throw new Error(`json: cannot unmarshal ${typeof jsVal} into int`);
      return { kind: 'int', value: Math.trunc(jsVal) };
    }

    if (target.kind === 'float') {
      if (typeof jsVal !== 'number') throw new Error(`json: cannot unmarshal ${typeof jsVal} into float64`);
      return { kind: 'float', value: jsVal };
    }

    if (target.kind === 'string') {
      if (typeof jsVal !== 'string') throw new Error(`json: cannot unmarshal ${typeof jsVal} into string`);
      return { kind: 'string', value: jsVal };
    }

    if (target.kind === 'bool') {
      if (typeof jsVal !== 'boolean') throw new Error(`json: cannot unmarshal ${typeof jsVal} into bool`);
      return { kind: 'bool', value: jsVal };
    }

    if (target.kind === 'slice') {
      if (!Array.isArray(jsVal)) throw new Error(`json: cannot unmarshal into slice`);
      const items = jsVal.map((item) => {
        const template = this.zeroValueByName(target.elemType);
        return this.unmarshalJsonValue(item, template, line);
      });
      return { kind: 'slice', elemType: target.elemType, items };
    }

    if (target.kind === 'map') {
      if (typeof jsVal !== 'object' || Array.isArray(jsVal)) {
        throw new Error('json: cannot unmarshal into map');
      }
      const entries = new Map<string, GoValue>(target.entries);
      const rawKeys = new Map<string, GoValue>(target.rawKeys);
      for (const [k, v] of Object.entries(jsVal as Record<string, unknown>)) {
        const keyVal: GoValue = { kind: 'string', value: k };
        const ks = mapKeyStr(keyVal);
        const template = this.zeroValueByName(target.valType);
        entries.set(ks, this.unmarshalJsonValue(v, template, line));
        rawKeys.set(ks, keyVal);
      }
      return { kind: 'map', keyType: target.keyType, valType: target.valType, entries, rawKeys };
    }

    if (target.kind === 'struct') {
      if (typeof jsVal !== 'object' || Array.isArray(jsVal)) {
        throw new Error(`json: cannot unmarshal into Go struct ${target.typeName}`);
      }
      const obj = jsVal as Record<string, unknown>;
      const next = this.cloneValue(target) as Extract<GoValue, { kind: 'struct' }>;
      for (const fieldName of next.fieldOrder) {
        if (!isExportedGoField(fieldName)) continue;
        const tagInfo = parseJsonStructTag(next.fieldTags?.[fieldName]);
        if (tagInfo.skip) continue;
        const expectedKey = tagInfo.name || fieldName;
        let matchedKey: string | undefined;
        if (expectedKey in obj) {
          matchedKey = expectedKey;
        } else {
          const lower = expectedKey.toLowerCase();
          matchedKey = Object.keys(obj).find((k) => k.toLowerCase() === lower);
        }
        if (matchedKey !== undefined) {
          next.fields[fieldName].value = this.unmarshalJsonValue(
            obj[matchedKey],
            next.fields[fieldName].value,
            line,
          );
        }
      }
      return next;
    }

    // Dynamic fallback for interface{} / any
    if (typeof jsVal === 'string') return { kind: 'string', value: jsVal };
    if (typeof jsVal === 'number') return Number.isInteger(jsVal) ? { kind: 'int', value: jsVal } : { kind: 'float', value: jsVal };
    if (typeof jsVal === 'boolean') return { kind: 'bool', value: jsVal };
    return { kind: 'nil' };
  }

  private handleScan(args: GoValue[], line: number): GoValue[] {
    let scanned = 0;
    for (const arg of args) {
      if (arg.kind !== 'pointer') {
        throw new GoRuntimeError('fmt.Scan membutuhkan pointer (gunakan tanda & sebelum nama variabel, contoh: &nama)', line);
      }
      if (this.stdinPos >= this.stdinTokens.length) {
        return [{ kind: 'int', value: scanned }, { kind: 'error', message: 'EOF' }];
      }
      const token = this.stdinTokens[this.stdinPos++];
      const current = arg.target.value;
      if (current.kind === 'int') {
        const parsed = parseInt(token, 10);
        if (Number.isNaN(parsed)) {
          return [{ kind: 'int', value: scanned }, { kind: 'error', message: `input '${token}' bukan bilangan bulat` }];
        }
        arg.target.value = { kind: 'int', value: parsed };
      } else if (current.kind === 'float') {
        const parsed = parseFloat(token);
        if (Number.isNaN(parsed)) {
          return [{ kind: 'int', value: scanned }, { kind: 'error', message: `input '${token}' bukan angka desimal` }];
        }
        arg.target.value = { kind: 'float', value: parsed };
      } else if (current.kind === 'bool') {
        arg.target.value = { kind: 'bool', value: token === 'true' || token === '1' };
      } else {
        arg.target.value = { kind: 'string', value: token };
      }
      scanned++;
    }
    return [{ kind: 'int', value: scanned }, { kind: 'nil' }];
  }

  private drainGoroutines(): void {
    let guard = 0;
    while (this.pendingGoroutines.length > 0 && guard < 1000) {
      guard++;
      this.tick();
      const task = this.pendingGoroutines.shift()!;
      task();
    }
    if (this.pendingGoroutines.length > 0) {
      throw new GoRuntimeError('Batas penjadwalan goroutine terlampaui', undefined, 'EXECUTION_LIMIT');
    }
  }

  private registerTypeDecl(name: string, typeExpr: TypeExpr, env: Env): void {
    this.typeDefs.set(name, typeExpr);
    if (typeExpr.kind !== 'StructType' && typeExpr.kind !== 'InterfaceType') {
      env.define(name, {
        kind: 'nativeFunc',
        name,
        fn: (args) => [args[0] ? this.cloneValue(args[0]) : this.zeroValue(typeExpr)],
      });
    }
  }

  public run(program: ProgramNode): string {
    this.setupBuiltins();

    // Load imports
    for (const imp of program.imports) {
      const parts = imp.path.split('/');
      const name = imp.alias && imp.alias !== '_' ? imp.alias : parts[parts.length - 1];
      if (imp.alias !== '_') {
        this.globalEnv.define(name, this.createStdlibPackage(imp.path));
      }
    }

    // Pass 1: Register types and method declarations
    for (const decl of program.declarations) {
      if (decl.kind === 'TypeDecl') {
        this.registerTypeDecl(decl.name, decl.typeExpr, this.globalEnv);
      } else if (decl.kind === 'FuncDecl' && decl.receiver) {
        const recvBase =
          decl.receiver.type.kind === 'PointerType'
            ? typeExprToName(decl.receiver.type.elem)
            : typeExprToName(decl.receiver.type);
        if (!this.methods.has(recvBase)) {
          this.methods.set(recvBase, new Map());
        }
        this.methods.get(recvBase)!.set(decl.name, decl);
      }
    }

    // Pass 2: Register package-level functions
    for (const decl of program.declarations) {
      if (decl.kind === 'FuncDecl' && !decl.receiver) {
        this.globalEnv.define(decl.name, {
          kind: 'func',
          name: decl.name,
          params: decl.params,
          returns: decl.returns,
          body: decl.body,
          closure: this.globalEnv,
        });
      }
    }

    // Pass 3: Evaluate package-level consts & vars
    let iota = 0;
    let prevWasConst = false;
    for (const decl of program.declarations) {
      if (decl.kind === 'ConstDecl') {
        if (!prevWasConst) iota = 0;
        this.evalConstDecl(decl, this.globalEnv, iota);
        iota++;
        prevWasConst = true;
      } else {
        prevWasConst = false;
        if (decl.kind === 'VarDecl') {
          this.evalVarDecl(decl, this.globalEnv);
        }
      }
    }

    // Run main()
    const mainCell = this.globalEnv.getCell('main');
    if (!mainCell || mainCell.value.kind !== 'func') {
      throw new GoRuntimeError(
        'Fungsi func main() tidak ditemukan. Program Go harus memiliki func main().',
        undefined,
        'MISSING_MAIN',
      );
    }

    this.invokeFunc(mainCell.value, [], 1);
    this.drainGoroutines();

    return this.stdout;
  }

  private evalVarDecl(decl: { names: string[]; typeExpr?: TypeExpr; values: Expr[]; line: number }, env: Env): void {
    if (decl.values.length === 0) {
      const zv = decl.typeExpr ? this.zeroValue(decl.typeExpr) : { kind: 'nil' as const };
      for (const name of decl.names) {
        env.define(name, this.cloneValue(zv));
      }
      return;
    }

    const vals = this.evalExprListMulti(decl.values, env);
    for (let i = 0; i < decl.names.length; i++) {
      let val = vals[i] ?? (decl.typeExpr ? this.zeroValue(decl.typeExpr) : { kind: 'nil' as const });
      val = this.coerceToType(val, decl.typeExpr);
      env.define(decl.names[i], this.cloneValue(val));
    }
  }

  private evalConstDecl(
    decl: { names: string[]; typeExpr?: TypeExpr; values: Expr[]; line: number },
    env: Env,
    iotaVal: number
  ): void {
    const constEnv = new Env(env);
    constEnv.define('iota', { kind: 'int', value: iotaVal }, true);
    const vals = this.evalExprListMulti(decl.values, constEnv);
    for (let i = 0; i < decl.names.length; i++) {
      let val = vals[i] ?? { kind: 'int' as const, value: 0 };
      val = this.coerceToType(val, decl.typeExpr);
      env.define(decl.names[i], val, true);
    }
  }

  private coerceToType(val: GoValue, t?: TypeExpr): GoValue {
    if (!t) return val;
    if (t.kind === 'IdentType' && (t.name === 'float64' || t.name === 'float32') && val.kind === 'int') {
      return { kind: 'float', value: val.value };
    }
    return val;
  }

  private invokeFunc(
    fnVal: Extract<GoValue, { kind: 'func' }>,
    args: GoValue[],
    callLine: number
  ): GoValue[] {
    this.tick(callLine);
    const fnEnv = new Env(fnVal.closure);

    // Bind receiver if method
    if (fnVal.receiver && fnVal.receiver.name && fnVal.receiver.name !== '_') {
      if (fnVal.receiver.isPtr) {
        fnEnv.define(fnVal.receiver.name, {
          kind: 'pointer',
          target: fnVal.receiver.cell,
          elemType:
            fnVal.receiver.cell.value.kind === 'struct' ? fnVal.receiver.cell.value.typeName : 'any',
        });
      } else {
        fnEnv.define(fnVal.receiver.name, this.cloneValue(fnVal.receiver.cell.value));
      }
    }

    // Bind parameters
    for (let i = 0; i < fnVal.params.length; i++) {
      const p = fnVal.params[i];
      if (p.variadic) {
        const rest = args.slice(i).map((a) => this.cloneValue(a));
        fnEnv.define(p.name, { kind: 'slice', elemType: typeExprToName(p.type), items: rest });
      } else {
        const argVal = args[i] !== undefined ? this.cloneValue(args[i]) : this.zeroValue(p.type);
        fnEnv.define(p.name, this.coerceToType(argVal, p.type));
      }
    }

    // Bind named return values
    const namedReturns: { name: string; cell: Cell }[] = [];
    for (const r of fnVal.returns) {
      if (r.name) {
        const cell = fnEnv.define(r.name, this.zeroValue(r.type));
        namedReturns.push({ name: r.name, cell });
      }
    }

    const defers: (() => void)[] = [];
    let result: GoValue[] = [];

    try {
      this.execBlock(fnVal.body, fnEnv, defers);
    } catch (sig) {
      if (sig instanceof ReturnSignal) {
        if (namedReturns.length > 0) {
          if (sig.values.length > 0) {
            for (let i = 0; i < namedReturns.length; i++) {
              if (sig.values[i] !== undefined) {
                namedReturns[i].cell.value = this.cloneValue(sig.values[i]);
              }
            }
          }
        } else {
          result = sig.values;
        }
      } else {
        // Run defers before rethrowing
        for (let i = defers.length - 1; i >= 0; i--) {
          defers[i]();
        }
        throw sig;
      }
    }

    // Run defers in LIFO order
    for (let i = defers.length - 1; i >= 0; i--) {
      defers[i]();
    }

    if (namedReturns.length > 0) {
      result = namedReturns.map((r) => r.cell.value);
    }

    return result;
  }

  private execBlock(block: BlockStmt, env: Env, defers: (() => void)[]): void {
    const blockEnv = new Env(env);
    let iota = 0;
    let prevWasConst = false;
    for (const stmt of block.stmts) {
      if (stmt.kind === 'ConstDecl') {
        if (!prevWasConst) iota = 0;
        this.evalConstDecl(stmt, blockEnv, iota);
        iota++;
        prevWasConst = true;
      } else {
        prevWasConst = false;
        this.execStmt(stmt, blockEnv, defers);
      }
    }
  }

  private execStmt(stmt: Stmt, env: Env, defers: (() => void)[]): void {
    this.tick(stmt.line);

    switch (stmt.kind) {
      case 'BlockStmt':
        this.execBlock(stmt, env, defers);
        return;

      case 'VarDecl':
        this.evalVarDecl(stmt, env);
        return;

      case 'TypeDecl':
        this.registerTypeDecl(stmt.name, stmt.typeExpr, env);
        return;

      case 'ExprStmt':
        this.evalExpr(stmt.expr, env);
        return;

      case 'AssignStmt': {
        const rhsVals = this.evalExprListMulti(stmt.rhs, env);
        if (stmt.op === ':=') {
          for (let i = 0; i < stmt.lhs.length; i++) {
            const target = stmt.lhs[i];
            if (target.kind !== 'IdentExpr') {
              throw new GoRuntimeError('Sisi kiri operator := harus berupa nama variabel', stmt.line);
            }
            const val = this.cloneValue(rhsVals[i] ?? { kind: 'nil' });
            if (target.name === '_') continue;
            if (env.hasLocal(target.name)) {
              env.set(target.name, val, stmt.line);
            } else {
              env.define(target.name, val);
            }
          }
          return;
        }

        if (stmt.op === '=') {
          for (let i = 0; i < stmt.lhs.length; i++) {
            const val = this.cloneValue(rhsVals[i] ?? { kind: 'nil' });
            this.assignTarget(stmt.lhs[i], val, env, stmt.line);
          }
          return;
        }

        // Compound assignment: +=, -=, *=, /=, %=
        const binOp = stmt.op[0];
        const curVal = this.evalExpr(stmt.lhs[0], env);
        const rVal = rhsVals[0] ?? { kind: 'int', value: 0 };
        const computed = this.applyBinaryOp(binOp, curVal, rVal, stmt.line);
        this.assignTarget(stmt.lhs[0], computed, env, stmt.line);
        return;
      }

      case 'IncDecStmt': {
        const cur = this.evalExpr(stmt.expr, env);
        const delta = stmt.op === '++' ? 1 : -1;
        if (cur.kind === 'int') {
          this.assignTarget(stmt.expr, { kind: 'int', value: cur.value + delta }, env, stmt.line);
        } else if (cur.kind === 'float') {
          this.assignTarget(stmt.expr, { kind: 'float', value: cur.value + delta }, env, stmt.line);
        } else {
          throw new GoRuntimeError(`Operator ${stmt.op} hanya untuk tipe angka`, stmt.line);
        }
        return;
      }

      case 'ReturnStmt': {
        const vals = this.evalExprListMulti(stmt.values, env);
        throw new ReturnSignal(vals);
      }

      case 'BranchStmt':
        if (stmt.keyword === 'break') throw new BreakSignal();
        throw new ContinueSignal();

      case 'IfStmt': {
        const ifEnv = new Env(env);
        if (stmt.init) this.execStmt(stmt.init, ifEnv, defers);
        const cond = this.evalExpr(stmt.cond, ifEnv);
        if (this.isTruthy(cond, stmt.line)) {
          this.execBlock(stmt.body, ifEnv, defers);
        } else if (stmt.elseBranch) {
          if (stmt.elseBranch.kind === 'IfStmt') {
            this.execStmt(stmt.elseBranch, ifEnv, defers);
          } else {
            this.execBlock(stmt.elseBranch, ifEnv, defers);
          }
        }
        return;
      }

      case 'ForStmt': {
        const forEnv = new Env(env);
        if (stmt.init) this.execStmt(stmt.init, forEnv, defers);
        while (true) {
          this.tick(stmt.line);
          if (stmt.cond) {
            const cond = this.evalExpr(stmt.cond, forEnv);
            if (!this.isTruthy(cond, stmt.line)) break;
          }
          try {
            this.execBlock(stmt.body, forEnv, defers);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) {
              if (stmt.post) this.execStmt(stmt.post, forEnv, defers);
              continue;
            }
            throw sig;
          }
          if (stmt.post) this.execStmt(stmt.post, forEnv, defers);
        }
        return;
      }

      case 'RangeStmt': {
        const iterable = this.evalExpr(stmt.iterable, env);
        const entries: [GoValue, GoValue][] = [];

        if (iterable.kind === 'slice' || iterable.kind === 'array') {
          iterable.items.forEach((item, idx) => {
            entries.push([{ kind: 'int', value: idx }, this.cloneValue(item)]);
          });
        } else if (iterable.kind === 'string') {
          let byteOffset = 0;
          for (const ch of iterable.value) {
            entries.push([{ kind: 'int', value: byteOffset }, { kind: 'int', value: ch.codePointAt(0) || 0 }]);
            byteOffset += stringToUtf8Bytes(ch).length;
          }
        } else if (iterable.kind === 'map') {
          const keys = Array.from(iterable.entries.keys());
          for (const k of keys) {
            const rawKey = iterable.rawKeys.get(k) || { kind: 'string' as const, value: k.slice(2) };
            entries.push([rawKey, this.cloneValue(iterable.entries.get(k)!)]);
          }
        } else if (iterable.kind === 'int') {
          for (let i = 0; i < iterable.value; i++) {
            entries.push([{ kind: 'int', value: i }, { kind: 'int', value: i }]);
          }
        } else if (iterable.kind === 'chan') {
          this.drainGoroutines();
          while (iterable.queue.length > 0) {
            const item = iterable.queue.shift()!;
            entries.push([item, { kind: 'nil' }]);
          }
          if (!iterable.closed) {
            throw new GoRuntimeError(
              'fatal error: deadlock — range pada channel yang belum ditutup',
              stmt.line,
              'DEADLOCK',
            );
          }
        } else {
          throw new GoRuntimeError(`Tidak dapat melakukan range pada tipe ${goTypeOf(iterable)}`, stmt.line);
        }

        for (const [kVal, vVal] of entries) {
          this.tick(stmt.line);
          const loopEnv = new Env(env);
          if (stmt.key) {
            if (stmt.define && stmt.key.kind === 'IdentExpr') {
              loopEnv.define(stmt.key.name, kVal);
            } else {
              this.assignTarget(stmt.key, kVal, loopEnv, stmt.line);
            }
          }
          if (stmt.value) {
            if (stmt.define && stmt.value.kind === 'IdentExpr') {
              loopEnv.define(stmt.value.name, vVal);
            } else {
              this.assignTarget(stmt.value, vVal, loopEnv, stmt.line);
            }
          }
          try {
            this.execBlock(stmt.body, loopEnv, defers);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;
      }

      case 'SwitchStmt': {
        const swEnv = new Env(env);
        if (stmt.init) this.execStmt(stmt.init, swEnv, defers);
        const tagVal: GoValue = stmt.tag ? this.evalExpr(stmt.tag, swEnv) : { kind: 'bool', value: true };
        let defaultClause = null;
        let matched = false;

        for (const c of stmt.cases) {
          if (c.exprs === null) {
            defaultClause = c;
            continue;
          }
          for (const e of c.exprs) {
            const cv = this.evalExpr(e, swEnv);
            if (this.valuesEqual(tagVal, cv)) {
              matched = true;
              const caseEnv = new Env(swEnv);
              try {
                for (const s of c.body) {
                  this.execStmt(s, caseEnv, defers);
                }
              } catch (sig) {
                if (!(sig instanceof BreakSignal)) throw sig;
              }
              break;
            }
          }
          if (matched) break;
        }

        if (!matched && defaultClause) {
          const defEnv = new Env(swEnv);
          try {
            for (const s of defaultClause.body) {
              this.execStmt(s, defEnv, defers);
            }
          } catch (sig) {
            if (!(sig instanceof BreakSignal)) throw sig;
          }
        }
        return;
      }

      case 'DeferStmt': {
        // In Go, defer evaluates callee and arguments immediately, executes on function exit
        const { callee, evalArgs } = this.prepareCall(stmt.call, env);
        defers.push(() => {
          this.executePreparedCall(callee, evalArgs, stmt.line);
        });
        return;
      }

      case 'GoStmt': {
        const { callee, evalArgs } = this.prepareCall(stmt.call, env);
        this.pendingGoroutines.push(() => {
          this.executePreparedCall(callee, evalArgs, stmt.line);
        });
        return;
      }

      case 'SendStmt': {
        const ch = this.evalExpr(stmt.chan, env);
        const val = this.cloneValue(this.evalExpr(stmt.value, env));
        if (ch.kind !== 'chan') {
          throw new GoRuntimeError('Operator <- hanya bisa mengirim ke channel', stmt.line);
        }
        if (ch.closed) {
          throw new GoRuntimeError('panic: send on closed channel', stmt.line);
        }
        ch.queue.push(val);
        return;
      }

      case 'SelectStmt': {
        this.drainGoroutines();
        let defaultClause = null;
        for (const clause of stmt.cases) {
          if (!clause.comm) {
            defaultClause = clause;
            continue;
          }
          if (clause.comm.kind === 'SendStmt') {
            const ch = this.evalExpr(clause.comm.chan, env);
            if (ch.kind !== 'chan') {
              throw new GoRuntimeError('Operator <- hanya bisa mengirim ke channel', clause.line);
            }
            const canSend = !ch.closed && (ch.bufferSize === 0 || ch.queue.length < ch.bufferSize);
            if (canSend) {
              const val = this.cloneValue(this.evalExpr(clause.comm.value, env));
              ch.queue.push(val);
              const caseEnv = new Env(env);
              try {
                for (const s of clause.body) this.execStmt(s, caseEnv, defers);
              } catch (sig) {
                if (!(sig instanceof BreakSignal)) throw sig;
              }
              return;
            }
          } else if (
            clause.comm.kind === 'ExprStmt' &&
            clause.comm.expr.kind === 'UnaryExpr' &&
            clause.comm.expr.op === '<-'
          ) {
            const ch = this.evalExpr(clause.comm.expr.expr, env);
            if (ch.kind !== 'chan') {
              throw new GoRuntimeError('Operator <- hanya bisa menerima dari channel', clause.line);
            }
            if (ch.queue.length > 0 || ch.closed) {
              if (ch.queue.length > 0) ch.queue.shift();
              const caseEnv = new Env(env);
              try {
                for (const s of clause.body) this.execStmt(s, caseEnv, defers);
              } catch (sig) {
                if (!(sig instanceof BreakSignal)) throw sig;
              }
              return;
            }
          } else if (
            clause.comm.kind === 'AssignStmt' &&
            clause.comm.rhs.length === 1 &&
            clause.comm.rhs[0].kind === 'UnaryExpr' &&
            clause.comm.rhs[0].op === '<-'
          ) {
            const ch = this.evalExpr(clause.comm.rhs[0].expr, env);
            if (ch.kind !== 'chan') {
              throw new GoRuntimeError('Operator <- hanya bisa menerima dari channel', clause.line);
            }
            if (ch.queue.length > 0 || ch.closed) {
              const hadValue = ch.queue.length > 0;
              const recvVal: GoValue = hadValue ? ch.queue.shift()! : this.zeroValueByName(ch.elemType);
              const recvOk: GoValue = { kind: 'bool', value: hadValue };
              const vals = [recvVal, recvOk];
              const caseEnv = new Env(env);
              for (let i = 0; i < clause.comm.lhs.length; i++) {
                const target = clause.comm.lhs[i];
                const v = this.cloneValue(vals[i] ?? { kind: 'nil' });
                if (clause.comm.op === ':=' && target.kind === 'IdentExpr') {
                  if (target.name !== '_') caseEnv.define(target.name, v);
                } else {
                  this.assignTarget(target, v, caseEnv, clause.line);
                }
              }
              try {
                for (const s of clause.body) this.execStmt(s, caseEnv, defers);
              } catch (sig) {
                if (!(sig instanceof BreakSignal)) throw sig;
              }
              return;
            }
          }
        }

        if (defaultClause) {
          const defEnv = new Env(env);
          try {
            for (const s of defaultClause.body) this.execStmt(s, defEnv, defers);
          } catch (sig) {
            if (!(sig instanceof BreakSignal)) throw sig;
          }
          return;
        }

        throw new GoRuntimeError(
          'fatal error: deadlock — semua case pada select terblokir',
          stmt.line,
          'DEADLOCK',
        );
      }
    }
  }

  private assignTarget(target: Expr, value: GoValue, env: Env, line: number): void {
    if (target.kind === 'IdentExpr') {
      env.set(target.name, value, line);
      return;
    }
    if (target.kind === 'UnaryExpr' && target.op === '*') {
      const ptr = this.evalExpr(target.expr, env);
      if (ptr.kind !== 'pointer') {
        throw new GoRuntimeError('Tidak dapat dereference variabel yang bukan pointer', line);
      }
      ptr.target.value = value;
      return;
    }
    if (target.kind === 'IndexExpr') {
      const obj = this.evalExpr(target.object, env);
      const idx = this.evalExpr(target.index, env);
      if (obj.kind === 'slice' || obj.kind === 'array') {
        if (idx.kind !== 'int') throw new GoRuntimeError('Indeks harus berupa integer', line);
        if (idx.value < 0 || idx.value >= obj.items.length) {
          throw new GoRuntimeError(`Indeks ${idx.value} di luar batas panjang ${obj.items.length}`, line);
        }
        obj.items[idx.value] = value;
        return;
      }
      if (obj.kind === 'map') {
        const ks = mapKeyStr(idx);
        obj.entries.set(ks, value);
        obj.rawKeys.set(ks, idx);
        return;
      }
      throw new GoRuntimeError(`Tidak dapat mengisi indeks pada tipe ${goTypeOf(obj)}`, line);
    }
    if (target.kind === 'SelectorExpr') {
      let obj = this.evalExpr(target.object, env);
      if (obj.kind === 'pointer') {
        obj = obj.target.value;
      }
      if (obj.kind === 'struct') {
        if (!obj.fields[target.field]) {
          throw new GoRuntimeError(`Field '${target.field}' tidak ditemukan pada struct ${obj.typeName}`, line);
        }
        obj.fields[target.field].value = value;
        return;
      }
      throw new GoRuntimeError(`Tidak dapat mengakses field '${target.field}' pada tipe ${goTypeOf(obj)}`, line);
    }
    throw new GoRuntimeError('Target assignment tidak valid', line);
  }

  private evalExprListMulti(exprs: Expr[], env: Env): GoValue[] {
    if (exprs.length === 1) {
      return this.evalExprMulti(exprs[0], env);
    }
    return exprs.map((e) => this.evalExpr(e, env));
  }

  private evalExprMulti(expr: Expr, env: Env): GoValue[] {
    if (expr.kind === 'CallExpr') {
      return this.evalCall(expr, env);
    }
    if (expr.kind === 'IndexExpr') {
      const obj = this.evalExpr(expr.object, env);
      const idx = this.evalExpr(expr.index, env);
      if (obj.kind === 'map') {
        const ks = mapKeyStr(idx);
        if (obj.entries.has(ks)) {
          return [obj.entries.get(ks)!, { kind: 'bool', value: true }];
        }
        return [this.zeroValueByName(obj.valType), { kind: 'bool', value: false }];
      }
    }
    if (expr.kind === 'TypeAssertExpr') {
      const val = this.evalExpr(expr.expr, env);
      const expected = typeExprToName(expr.typeExpr);
      const actual = goTypeOf(val);
      const ok = actual === expected || actual === `main.${expected}`;
      return [ok ? val : this.zeroValue(expr.typeExpr), { kind: 'bool', value: ok }];
    }
    if (expr.kind === 'UnaryExpr' && expr.op === '<-') {
      const ch = this.evalExpr(expr.expr, env);
      if (ch.kind !== 'chan') {
        throw new GoRuntimeError('Operator <- membutuhkan channel', expr.line);
      }
      if (ch.queue.length === 0 && !ch.closed) {
        this.drainGoroutines();
      }
      if (ch.queue.length > 0) {
        return [ch.queue.shift()!, { kind: 'bool', value: true }];
      }
      if (ch.closed) {
        return [this.zeroValueByName(ch.elemType), { kind: 'bool', value: false }];
      }
      throw new GoRuntimeError(
        'fatal error: deadlock — semua goroutine tertidur dan channel masih kosong',
        expr.line,
        'DEADLOCK',
      );
    }
    return [this.evalExpr(expr, env)];
  }

  private zeroValueByName(name: string): GoValue {
    if (['int', 'int8', 'int16', 'int32', 'int64', 'uint', 'uint8', 'uint16', 'uint32', 'uint64', 'byte', 'rune'].includes(name)) {
      return { kind: 'int', value: 0 };
    }
    if (name === 'float64' || name === 'float32') return { kind: 'float', value: 0 };
    if (name === 'string') return { kind: 'string', value: '' };
    if (name === 'bool') return { kind: 'bool', value: false };
    if (name.startsWith('[]')) {
      return { kind: 'slice', elemType: name.slice(2), items: [] };
    }
    const def = this.typeDefs.get(name);
    if (def) {
      if (def.kind === 'StructType') {
        return this.createZeroStruct(name, def.fields);
      }
      return this.zeroValue(def);
    }
    return { kind: 'nil' };
  }

  private evalExpr(expr: Expr, env: Env): GoValue {
    this.tick(expr.line);

    switch (expr.kind) {
      case 'IntLitExpr': return { kind: 'int', value: expr.value };
      case 'FloatLitExpr': return { kind: 'float', value: expr.value };
      case 'StringLitExpr': return { kind: 'string', value: expr.value };
      case 'RuneLitExpr': return { kind: 'int', value: expr.value };

      case 'IdentExpr': {
        const cell = env.getCell(expr.name);
        if (!cell) {
          throw undefinedIdentError(expr.name, expr.line);
        }
        return cell.value;
      }

      case 'UnaryExpr': {
        if (expr.op === '&') {
          if (expr.expr.kind === 'IdentExpr') {
            const cell = env.getCell(expr.expr.name);
            if (!cell) throw undefinedIdentError(expr.expr.name, expr.line, `Variabel '${expr.expr.name}' tidak ditemukan`);
            return { kind: 'pointer', target: cell, elemType: goTypeOf(cell.value) };
          }
          if (expr.expr.kind === 'SelectorExpr') {
            let obj = this.evalExpr(expr.expr.object, env);
            if (obj.kind === 'pointer') obj = obj.target.value;
            if (obj.kind === 'struct' && obj.fields[expr.expr.field]) {
              const cell = obj.fields[expr.expr.field];
              return { kind: 'pointer', target: cell, elemType: goTypeOf(cell.value) };
            }
          }
          if (expr.expr.kind === 'IndexExpr') {
            const obj = this.evalExpr(expr.expr.object, env);
            const idx = this.evalExpr(expr.expr.index, env);
            if ((obj.kind === 'slice' || obj.kind === 'array') && idx.kind === 'int') {
              const i = idx.value;
              if (i < 0 || i >= obj.items.length) {
                throw new GoRuntimeError(`Indeks ${i} melebihi panjang ${obj.items.length}`, expr.line);
              }
              const cell: Cell = {
                get value() {
                  return obj.items[i];
                },
                set value(v: GoValue) {
                  obj.items[i] = v;
                },
              };
              return { kind: 'pointer', target: cell, elemType: obj.elemType };
            }
          }
          // Address of composite literal e.g. &User{Name: "A"}
          const val = this.evalExpr(expr.expr, env);
          return { kind: 'pointer', target: { value: val }, elemType: goTypeOf(val) };
        }

        if (expr.op === '*') {
          const val = this.evalExpr(expr.expr, env);
          if (val.kind !== 'pointer') {
            throw new GoRuntimeError('Operator * hanya dapat digunakan pada pointer', expr.line);
          }
          return val.target.value;
        }

        if (expr.op === '<-') {
          const res = this.evalExprMulti(expr, env);
          return res[0];
        }

        const inner = this.evalExpr(expr.expr, env);
        if (expr.op === '-') {
          if (inner.kind === 'int') return { kind: 'int', value: -inner.value };
          if (inner.kind === 'float') return { kind: 'float', value: -inner.value };
          throw new GoRuntimeError('Operator - hanya berlaku untuk angka', expr.line);
        }
        if (expr.op === '+') return inner;
        if (expr.op === '!') {
          return { kind: 'bool', value: !this.isTruthy(inner, expr.line) };
        }
        return inner;
      }

      case 'BinaryExpr': {
        if (expr.op === '&&') {
          const l = this.evalExpr(expr.left, env);
          if (!this.isTruthy(l, expr.line)) return { kind: 'bool', value: false };
          const r = this.evalExpr(expr.right, env);
          return { kind: 'bool', value: this.isTruthy(r, expr.line) };
        }
        if (expr.op === '||') {
          const l = this.evalExpr(expr.left, env);
          if (this.isTruthy(l, expr.line)) return { kind: 'bool', value: true };
          const r = this.evalExpr(expr.right, env);
          return { kind: 'bool', value: this.isTruthy(r, expr.line) };
        }
        const left = this.evalExpr(expr.left, env);
        const right = this.evalExpr(expr.right, env);
        return this.applyBinaryOp(expr.op, left, right, expr.line);
      }

      case 'CallExpr': {
        const res = this.evalCall(expr, env);
        return res[0] ?? { kind: 'nil' };
      }

      case 'SelectorExpr': {
        let objCell: Cell | null = null;
        if (expr.object.kind === 'IdentExpr') {
          objCell = env.getCell(expr.object.name);
        }
        const obj = objCell ? objCell.value : this.evalExpr(expr.object, env);

        if (obj.kind === 'package') {
          const exp = obj.exports[expr.field];
          if (!exp) {
            throw new GoRuntimeError(`'${expr.field}' tidak ditemukan pada package '${obj.name}'`, expr.line);
          }
          return exp;
        }

        if (obj.kind === 'error' && expr.field === 'Error') {
          return {
            kind: 'nativeFunc',
            name: 'error.Error',
            fn: () => [{ kind: 'string', value: obj.message }],
          };
        }

        // Unwrap pointer for struct field/method access
        const isPtr = obj.kind === 'pointer';
        const targetCell: Cell = isPtr ? obj.target : objCell ?? { value: obj };
        const targetVal = targetCell.value;

        if (targetVal.kind === 'builder') {
          if (expr.field === 'WriteString') {
            return {
              kind: 'nativeFunc',
              name: 'strings.Builder.WriteString',
              fn: (args, line) => {
                const s = args[0]?.kind === 'string' ? args[0].value : '';
                const bytesLen = stringToUtf8Bytes(s).length;
                this.consumeFuel(Math.max(1, bytesLen), line);
                targetVal.buf += s;
                return [{ kind: 'int', value: bytesLen }, { kind: 'nil' }];
              },
            };
          }
          if (expr.field === 'WriteRune') {
            return {
              kind: 'nativeFunc',
              name: 'strings.Builder.WriteRune',
              fn: (args, line) => {
                const cp = args[0]?.kind === 'int' ? args[0].value : 0;
                const s = String.fromCodePoint(cp);
                const bytesLen = stringToUtf8Bytes(s).length;
                this.consumeFuel(Math.max(1, bytesLen), line);
                targetVal.buf += s;
                return [{ kind: 'int', value: bytesLen }, { kind: 'nil' }];
              },
            };
          }
          if (expr.field === 'WriteByte') {
            return {
              kind: 'nativeFunc',
              name: 'strings.Builder.WriteByte',
              fn: (args, line) => {
                const b = args[0]?.kind === 'int' ? args[0].value & 0xff : 0;
                this.consumeFuel(1, line);
                targetVal.buf += String.fromCharCode(b);
                return [{ kind: 'nil' }];
              },
            };
          }
          if (expr.field === 'String') {
            return {
              kind: 'nativeFunc',
              name: 'strings.Builder.String',
              fn: () => [{ kind: 'string', value: targetVal.buf }],
            };
          }
          if (expr.field === 'Len') {
            return {
              kind: 'nativeFunc',
              name: 'strings.Builder.Len',
              fn: () => [{ kind: 'int', value: stringToUtf8Bytes(targetVal.buf).length }],
            };
          }
          if (expr.field === 'Reset') {
            return {
              kind: 'nativeFunc',
              name: 'strings.Builder.Reset',
              fn: () => {
                targetVal.buf = '';
                return [];
              },
            };
          }
          throw new GoRuntimeError(`Method '${expr.field}' tidak ditemukan pada strings.Builder`, expr.line);
        }

        if (targetVal.kind === 'struct') {
          if (targetVal.fields[expr.field]) {
            return targetVal.fields[expr.field].value;
          }
          // Check methods on struct
          const mMap = this.methods.get(targetVal.typeName);
          if (mMap && mMap.has(expr.field)) {
            const mDecl = mMap.get(expr.field)!;
            const recvIsPtr = mDecl.receiver?.type.kind === 'PointerType';
            return {
              kind: 'func',
              name: mDecl.name,
              params: mDecl.params,
              returns: mDecl.returns,
              body: mDecl.body,
              closure: this.globalEnv,
              receiver: {
                name: mDecl.receiver?.name || '',
                cell: targetCell,
                isPtr: recvIsPtr,
              },
            };
          }
          throw new GoRuntimeError(
            `Field atau method '${expr.field}' tidak ditemukan pada struct '${targetVal.typeName}'`,
            expr.line
          );
        }

        throw new GoRuntimeError(`Tidak dapat mengakses '.${expr.field}' pada tipe ${goTypeOf(obj)}`, expr.line);
      }

      case 'IndexExpr': {
        const obj = this.evalExpr(expr.object, env);
        const idx = this.evalExpr(expr.index, env);
        if (obj.kind === 'slice' || obj.kind === 'array') {
          if (idx.kind !== 'int') throw new GoRuntimeError('Indeks harus bertipe integer', expr.line);
          if (idx.value < 0 || idx.value >= obj.items.length) {
            throw new GoRuntimeError(`Indeks ${idx.value} melebihi panjang ${obj.items.length}`, expr.line);
          }
          return obj.items[idx.value];
        }
        if (obj.kind === 'string') {
          if (idx.kind !== 'int') throw new GoRuntimeError('Indeks string harus bertipe integer', expr.line);
          const bytes = stringToUtf8Bytes(obj.value);
          if (idx.value < 0 || idx.value >= bytes.length) {
            throw new GoRuntimeError(`Indeks string ${idx.value} di luar batas`, expr.line);
          }
          return { kind: 'int', value: bytes[idx.value] };
        }
        if (obj.kind === 'map') {
          const ks = mapKeyStr(idx);
          return obj.entries.get(ks) ?? this.zeroValueByName(obj.valType);
        }
        throw new GoRuntimeError(`Tipe ${goTypeOf(obj)} tidak mendukung indexing`, expr.line);
      }

      case 'SliceExpr': {
        const obj = this.evalExpr(expr.object, env);
        if (obj.kind === 'slice' || obj.kind === 'array') {
          const lo = expr.low ? this.evalExpr(expr.low, env) : { kind: 'int' as const, value: 0 };
          const hi = expr.high ? this.evalExpr(expr.high, env) : { kind: 'int' as const, value: obj.items.length };
          if (lo.kind !== 'int' || hi.kind !== 'int') throw new GoRuntimeError('Batas slice harus integer', expr.line);
          if (lo.value < 0 || hi.value > obj.items.length || lo.value > hi.value) {
            throw new GoRuntimeError(`Batas slice [${lo.value}:${hi.value}] tidak valid`, expr.line);
          }
          return { kind: 'slice', elemType: obj.elemType, items: obj.items.slice(lo.value, hi.value) };
        }
        if (obj.kind === 'string') {
          const lo = expr.low ? this.evalExpr(expr.low, env) : { kind: 'int' as const, value: 0 };
          const hi = expr.high ? this.evalExpr(expr.high, env) : { kind: 'int' as const, value: obj.value.length };
          if (lo.kind !== 'int' || hi.kind !== 'int') throw new GoRuntimeError('Batas slice string harus integer', expr.line);
          return { kind: 'string', value: obj.value.slice(lo.value, hi.value) };
        }
        throw new GoRuntimeError(`Tipe ${goTypeOf(obj)} tidak dapat di-slice`, expr.line);
      }

      case 'CompositeLitExpr': {
        const t = expr.typeExpr;
        if (t.kind === 'SliceType') {
          const items = expr.elements.map((el) => this.cloneValue(this.evalExpr(el.value, env)));
          return { kind: 'slice', elemType: typeExprToName(t.elem), items };
        }
        if (t.kind === 'ArrayType') {
          const items = expr.elements.map((el) => this.cloneValue(this.evalExpr(el.value, env)));
          if (t.length) {
            const lenVal = this.evalExpr(t.length, env);
            if (lenVal.kind === 'int') {
              while (items.length < lenVal.value) {
                items.push(this.zeroValue(t.elem));
              }
            }
          }
          return { kind: 'array', elemType: typeExprToName(t.elem), items };
        }
        if (t.kind === 'MapType') {
          const entries = new Map<string, GoValue>();
          const rawKeys = new Map<string, GoValue>();
          for (const el of expr.elements) {
            if (!el.key) throw new GoRuntimeError('Map literal membutuhkan pasangan key: value', expr.line);
            const kVal = this.evalExpr(el.key, env);
            const vVal = this.cloneValue(this.evalExpr(el.value, env));
            const ks = mapKeyStr(kVal);
            entries.set(ks, vVal);
            rawKeys.set(ks, kVal);
          }
          return {
            kind: 'map',
            keyType: typeExprToName(t.key),
            valType: typeExprToName(t.value),
            entries,
            rawKeys,
          };
        }
        if (t.kind === 'IdentType') {
          const def = this.typeDefs.get(t.name);
          if (!def || def.kind !== 'StructType') {
            throw new GoRuntimeError(`Tipe struct '${t.name}' tidak ditemukan`, expr.line);
          }
          const structVal = this.createZeroStruct(t.name, def.fields) as Extract<GoValue, { kind: 'struct' }>;
          expr.elements.forEach((el, idx) => {
            const val = this.cloneValue(this.evalExpr(el.value, env));
            if (el.key) {
              if (el.key.kind !== 'IdentExpr') throw new GoRuntimeError('Nama field struct tidak valid', expr.line);
              if (!structVal.fields[el.key.name]) {
                throw new GoRuntimeError(`Field '${el.key.name}' tidak ada di struct '${t.name}'`, expr.line);
              }
              structVal.fields[el.key.name].value = val;
            } else {
              const fieldName = structVal.fieldOrder[idx];
              if (fieldName) {
                structVal.fields[fieldName].value = val;
              }
            }
          });
          return structVal;
        }
        if (t.kind === 'StructType') {
          const structVal = this.createZeroStruct('struct', t.fields) as Extract<GoValue, { kind: 'struct' }>;
          expr.elements.forEach((el, idx) => {
            const val = this.cloneValue(this.evalExpr(el.value, env));
            if (el.key && el.key.kind === 'IdentExpr' && structVal.fields[el.key.name]) {
              structVal.fields[el.key.name].value = val;
            } else if (structVal.fieldOrder[idx]) {
              structVal.fields[structVal.fieldOrder[idx]].value = val;
            }
          });
          return structVal;
        }
        throw new GoRuntimeError('Composite literal tidak didukung', expr.line);
      }

      case 'FuncLitExpr':
        return {
          kind: 'func',
          name: '<anonymous>',
          params: expr.params,
          returns: expr.returns,
          body: expr.body,
          closure: env,
        };

      case 'TypeAssertExpr': {
        const res = this.evalExprMulti(expr, env);
        return res[0];
      }

      case 'TypeArgExpr':
        return { kind: 'nil' };
    }
  }

  private prepareCall(call: CallExpr, env: Env): { callee: GoValue; evalArgs: GoValue[] } {
    // Handle make(...) and new(...)
    if (call.callee.kind === 'IdentExpr' && call.callee.name === 'make') {
      const typeArg = call.args[0];
      if (!typeArg || typeArg.kind !== 'TypeArgExpr') {
        throw new GoRuntimeError('Argumen pertama make() harus berupa tipe (slice, map, atau chan)', call.line);
      }
      const rest = call.args.slice(1).map((a) => this.evalExpr(a, env));
      return {
        callee: {
          kind: 'nativeFunc',
          name: 'make',
          fn: () => {
            const t = typeArg.typeExpr;
            if (t.kind === 'SliceType') {
              const length = rest[0]?.kind === 'int' ? rest[0].value : 0;
              if (length < 0) {
                throw new GoRuntimeError('Ukuran make([]T, len) tidak boleh negatif', call.line);
              }
              this.consumeFuel(Math.max(1, length), call.line);
              const items: GoValue[] = [];
              for (let i = 0; i < length; i++) items.push(this.zeroValue(t.elem));
              return [{ kind: 'slice', elemType: typeExprToName(t.elem), items }];
            }
            if (t.kind === 'MapType') {
              return [
                {
                  kind: 'map',
                  keyType: typeExprToName(t.key),
                  valType: typeExprToName(t.value),
                  entries: new Map(),
                  rawKeys: new Map(),
                },
              ];
            }
            if (t.kind === 'ChanType') {
              const buf = rest[0]?.kind === 'int' ? rest[0].value : 0;
              return [{ kind: 'chan', elemType: typeExprToName(t.elem), queue: [], closed: false, bufferSize: buf }];
            }
            throw new GoRuntimeError('make() hanya mendukung slice, map, dan chan', call.line);
          },
        },
        evalArgs: [],
      };
    }

    if (call.callee.kind === 'IdentExpr' && call.callee.name === 'new') {
      const typeArg = call.args[0];
      if (!typeArg || typeArg.kind !== 'TypeArgExpr') {
        throw new GoRuntimeError('Argumen new() harus berupa tipe', call.line);
      }
      return {
        callee: {
          kind: 'nativeFunc',
          name: 'new',
          fn: () => [
            {
              kind: 'pointer',
              target: { value: this.zeroValue(typeArg.typeExpr) },
              elemType: typeExprToName(typeArg.typeExpr),
            },
          ],
        },
        evalArgs: [],
      };
    }

    // Type conversion []byte("hi") / []rune("hi")
    if (call.callee.kind === 'TypeArgExpr') {
      const targetType = call.callee.typeExpr;
      const arg = call.args[0] ? this.evalExpr(call.args[0], env) : { kind: 'string' as const, value: '' };
      return {
        callee: {
          kind: 'nativeFunc',
          name: 'convert',
          fn: () => {
            if (arg.kind === 'string') {
              if (
                targetType.kind === 'SliceType' &&
                targetType.elem.kind === 'IdentType' &&
                (targetType.elem.name === 'rune' || targetType.elem.name === 'int32')
              ) {
                const items: GoValue[] = [];
                for (const ch of arg.value) {
                  items.push({ kind: 'int', value: ch.codePointAt(0) ?? 0 });
                }
                return [{ kind: 'slice', elemType: 'rune', items }];
              }
              return [stringToByteSliceValue(arg.value)];
            }
            return [arg];
          },
        },
        evalArgs: [],
      };
    }

    const callee = this.evalExpr(call.callee, env);
    let evalArgs: GoValue[] = [];
    if (call.args.length === 1 && call.args[0].kind === 'CallExpr' && !call.spread) {
      evalArgs = this.evalCall(call.args[0], env);
    } else {
      for (let i = 0; i < call.args.length; i++) {
        const val = this.evalExpr(call.args[i], env);
        if (call.spread && i === call.args.length - 1 && val.kind === 'slice') {
          evalArgs.push(...val.items);
        } else {
          evalArgs.push(val);
        }
      }
    }

    return { callee, evalArgs };
  }

  private executePreparedCall(callee: GoValue, args: GoValue[], line: number): GoValue[] {
    if (callee.kind === 'nativeFunc') {
      return callee.fn(args, line);
    }
    if (callee.kind === 'func') {
      return this.invokeFunc(callee, args, line);
    }
    throw new GoRuntimeError(`Tipe ${goTypeOf(callee)} tidak dapat dipanggil seperti fungsi`, line);
  }

  private evalCall(call: CallExpr, env: Env): GoValue[] {
    const { callee, evalArgs } = this.prepareCall(call, env);
    return this.executePreparedCall(callee, evalArgs, call.line);
  }

  private applyBinaryOp(op: string, l: GoValue, r: GoValue, line: number): GoValue {
    if (op === '==') return { kind: 'bool', value: this.valuesEqual(l, r) };
    if (op === '!=') return { kind: 'bool', value: !this.valuesEqual(l, r) };

    if (op === '<' || op === '<=' || op === '>' || op === '>=') {
      const cmp = this.compareValues(l, r, line);
      if (op === '<') return { kind: 'bool', value: cmp < 0 };
      if (op === '<=') return { kind: 'bool', value: cmp <= 0 };
      if (op === '>') return { kind: 'bool', value: cmp > 0 };
      return { kind: 'bool', value: cmp >= 0 };
    }

    if (op === '+' && l.kind === 'string' && r.kind === 'string') {
      return { kind: 'string', value: l.value + r.value };
    }

    if ((l.kind === 'int' || l.kind === 'float') && (r.kind === 'int' || r.kind === 'float')) {
      const isFloat = l.kind === 'float' || r.kind === 'float';
      const a = l.value;
      const b = r.value;
      switch (op) {
        case '+': return isFloat ? { kind: 'float', value: a + b } : { kind: 'int', value: a + b };
        case '-': return isFloat ? { kind: 'float', value: a - b } : { kind: 'int', value: a - b };
        case '*': return isFloat ? { kind: 'float', value: a * b } : { kind: 'int', value: a * b };
        case '/':
          if (b === 0) throw new GoRuntimeError('Pembagian dengan nol (division by zero)', line, 'DIVIDE_BY_ZERO');
          return isFloat ? { kind: 'float', value: a / b } : { kind: 'int', value: Math.trunc(a / b) };
        case '%':
          if (b === 0) throw new GoRuntimeError('Modulo dengan nol tidak diperbolehkan', line, 'DIVIDE_BY_ZERO');
          return { kind: 'int', value: Math.trunc(a) % Math.trunc(b) };
        case '&': return { kind: 'int', value: Math.trunc(a) & Math.trunc(b) };
        case '|': return { kind: 'int', value: Math.trunc(a) | Math.trunc(b) };
        case '^': return { kind: 'int', value: Math.trunc(a) ^ Math.trunc(b) };
        case '<<': return { kind: 'int', value: Math.trunc(a) << Math.trunc(b) };
        case '>>': return { kind: 'int', value: Math.trunc(a) >> Math.trunc(b) };
      }
    }

    throw new GoRuntimeError(`Operator '${op}' tidak valid antara ${goTypeOf(l)} dan ${goTypeOf(r)}`, line, 'TYPE_MISMATCH');
  }

  private valuesEqual(a: GoValue, b: GoValue): boolean {
    if (a.kind === 'nil' && b.kind === 'nil') return true;
    if (a.kind === 'nil' || b.kind === 'nil') return false;
    if ((a.kind === 'int' || a.kind === 'float') && (b.kind === 'int' || b.kind === 'float')) {
      return a.value === b.value;
    }
    if (a.kind === 'string' && b.kind === 'string') return a.value === b.value;
    if (a.kind === 'bool' && b.kind === 'bool') return a.value === b.value;
    if (a.kind === 'error' && b.kind === 'error') return a.message === b.message;
    if (a.kind === 'struct' && b.kind === 'struct' && a.typeName === b.typeName) {
      return a.fieldOrder.every((f) => this.valuesEqual(a.fields[f].value, b.fields[f].value));
    }
    return a === b;
  }

  private compareValues(a: GoValue, b: GoValue, line: number): number {
    if ((a.kind === 'int' || a.kind === 'float') && (b.kind === 'int' || b.kind === 'float')) {
      return a.value - b.value;
    }
    if (a.kind === 'string' && b.kind === 'string') {
      return a.value < b.value ? -1 : a.value > b.value ? 1 : 0;
    }
    throw new GoRuntimeError(`Tidak dapat membandingkan ${goTypeOf(a)} dan ${goTypeOf(b)}`, line, 'TYPE_MISMATCH');
  }

  private isTruthy(v: GoValue, line: number): boolean {
    if (v.kind === 'bool') return v.value;
    throw new GoRuntimeError(`Kondisi di Go harus bertipe bool, bukan ${goTypeOf(v)}`, line, 'TYPE_MISMATCH');
  }
}

export function runGoCode(source: string, stdin = ''): GoRunResult {
  const start = performance.now();
  try {
    const ast = parseGo(source);
    checkGoProgram(ast);
    const interpreter = new GoInterpreter(stdin);
    const stdout = interpreter.run(ast);
    return {
      stdout,
      error: null,
      errorCode: null,
      executionMs: Math.max(1, Math.round(performance.now() - start)),
    };
  } catch (err) {
    if (err instanceof GoSyntaxError || err instanceof GoRuntimeError) {
      return {
        stdout: '',
        error: err.message,
        errorCode: err.code,
        errorMeta: { line: err.line, ...err.meta },
        executionMs: Math.max(1, Math.round(performance.now() - start)),
      };
    }
    const message =
      err instanceof Error
        ? err.message
        : 'Terjadi kesalahan saat menjalankan kode Go.';
    return {
      stdout: '',
      error: message,
      errorCode: 'RUNTIME_ERROR',
      executionMs: Math.max(1, Math.round(performance.now() - start)),
    };
  }
}
