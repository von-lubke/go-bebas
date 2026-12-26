import { GoRuntimeError } from './errors';
import {
  BlockStmt,
  CallExpr,
  ConstDeclNode,
  Expr,
  FuncDeclNode,
  ProgramNode,
  Stmt,
  TypeExpr,
  VarDeclNode,
} from './tokens';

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

type StaticType =
  | { kind: 'untyped_int' }
  | { kind: 'int' }
  | { kind: 'float' }
  | { kind: 'string' }
  | { kind: 'bool' }
  | { kind: 'nil' }
  | { kind: 'error' }
  | { kind: 'any' }
  | { kind: 'unknown' }
  | { kind: 'named'; name: string }
  | { kind: 'slice'; elem: StaticType }
  | { kind: 'array'; elem: StaticType }
  | { kind: 'map'; key: StaticType; val: StaticType }
  | { kind: 'pointer'; elem: StaticType }
  | { kind: 'chan'; elem: StaticType }
  | { kind: 'interface' }
  | { kind: 'package'; name: string }
  | { kind: 'func'; params: StaticType[]; returns: StaticType[]; variadic?: boolean };

const UNKNOWN: StaticType = { kind: 'unknown' };
const INT_TYPE: StaticType = { kind: 'int' };
const UNTYPED_INT_TYPE: StaticType = { kind: 'untyped_int' };
const FLOAT_TYPE: StaticType = { kind: 'float' };
const STRING_TYPE: StaticType = { kind: 'string' };
const BOOL_TYPE: StaticType = { kind: 'bool' };
const ERROR_TYPE: StaticType = { kind: 'error' };
const ANY_TYPE: StaticType = { kind: 'any' };

const INT_NAMES = new Set([
  'int', 'int8', 'int16', 'int32', 'int64',
  'uint', 'uint8', 'uint16', 'uint32', 'uint64',
  'byte', 'rune',
]);

const FLOAT_NAMES = new Set(['float32', 'float64']);

function fnType(params: StaticType[], returns: StaticType[], variadic = false): StaticType {
  return { kind: 'func', params, returns, variadic };
}

const STDLIB_EXPORTS: Record<string, Record<string, StaticType>> = {
  fmt: {
    Print: fnType([], [INT_TYPE, ERROR_TYPE]),
    Println: fnType([], [INT_TYPE, ERROR_TYPE]),
    Printf: fnType([STRING_TYPE], [INT_TYPE, ERROR_TYPE]),
    Sprint: fnType([], [STRING_TYPE]),
    Sprintln: fnType([], [STRING_TYPE]),
    Sprintf: fnType([STRING_TYPE], [STRING_TYPE]),
    Errorf: fnType([STRING_TYPE], [ERROR_TYPE]),
    Scan: fnType([], [INT_TYPE, ERROR_TYPE]),
    Scanln: fnType([], [INT_TYPE, ERROR_TYPE]),
    Scanf: fnType([STRING_TYPE], [INT_TYPE, ERROR_TYPE]),
  },
  strings: {
    ToUpper: fnType([STRING_TYPE], [STRING_TYPE]),
    ToLower: fnType([STRING_TYPE], [STRING_TYPE]),
    Contains: fnType([STRING_TYPE, STRING_TYPE], [BOOL_TYPE]),
    HasPrefix: fnType([STRING_TYPE, STRING_TYPE], [BOOL_TYPE]),
    HasSuffix: fnType([STRING_TYPE, STRING_TYPE], [BOOL_TYPE]),
    TrimSpace: fnType([STRING_TYPE], [STRING_TYPE]),
    Split: fnType([STRING_TYPE, STRING_TYPE], [{ kind: 'slice', elem: STRING_TYPE }]),
    Fields: fnType([STRING_TYPE], [{ kind: 'slice', elem: STRING_TYPE }]),
    Join: fnType([{ kind: 'slice', elem: STRING_TYPE }, STRING_TYPE], [STRING_TYPE]),
    Repeat: fnType([STRING_TYPE, INT_TYPE], [STRING_TYPE]),
    ReplaceAll: fnType([STRING_TYPE, STRING_TYPE, STRING_TYPE], [STRING_TYPE]),
    Replace: fnType([STRING_TYPE, STRING_TYPE, STRING_TYPE, INT_TYPE], [STRING_TYPE]),
    Count: fnType([STRING_TYPE, STRING_TYPE], [INT_TYPE]),
    Index: fnType([STRING_TYPE, STRING_TYPE], [INT_TYPE]),
  },
  strconv: {
    Itoa: fnType([INT_TYPE], [STRING_TYPE]),
    Atoi: fnType([STRING_TYPE], [INT_TYPE, ERROR_TYPE]),
    ParseFloat: fnType([STRING_TYPE, INT_TYPE], [FLOAT_TYPE, ERROR_TYPE]),
    FormatFloat: fnType([FLOAT_TYPE], [STRING_TYPE]),
  },
  math: {
    Pi: FLOAT_TYPE,
    Abs: fnType([FLOAT_TYPE], [FLOAT_TYPE]),
    Sqrt: fnType([FLOAT_TYPE], [FLOAT_TYPE]),
    Pow: fnType([FLOAT_TYPE, FLOAT_TYPE], [FLOAT_TYPE]),
    Max: fnType([FLOAT_TYPE, FLOAT_TYPE], [FLOAT_TYPE]),
    Min: fnType([FLOAT_TYPE, FLOAT_TYPE], [FLOAT_TYPE]),
    Floor: fnType([FLOAT_TYPE], [FLOAT_TYPE]),
    Ceil: fnType([FLOAT_TYPE], [FLOAT_TYPE]),
    Round: fnType([FLOAT_TYPE], [FLOAT_TYPE]),
  },
  sort: {
    Ints: fnType([{ kind: 'slice', elem: INT_TYPE }], []),
    Strings: fnType([{ kind: 'slice', elem: STRING_TYPE }], []),
    Float64s: fnType([{ kind: 'slice', elem: FLOAT_TYPE }], []),
  },
  errors: {
    New: fnType([STRING_TYPE], [ERROR_TYPE]),
  },
  time: {
    Millisecond: INT_TYPE,
    Second: INT_TYPE,
    Sleep: fnType([INT_TYPE], []),
  },
  json: {
    Marshal: fnType([ANY_TYPE], [{ kind: 'slice', elem: INT_TYPE }, ERROR_TYPE]),
    MarshalIndent: fnType(
      [ANY_TYPE, STRING_TYPE, STRING_TYPE],
      [{ kind: 'slice', elem: INT_TYPE }, ERROR_TYPE],
    ),
    Unmarshal: fnType([{ kind: 'slice', elem: INT_TYPE }, ANY_TYPE], [ERROR_TYPE]),
  },
  slices: {
    Sort: fnType([UNKNOWN], []),
    Contains: fnType([UNKNOWN, UNKNOWN], [BOOL_TYPE]),
    Index: fnType([UNKNOWN, UNKNOWN], [INT_TYPE]),
    Reverse: fnType([UNKNOWN], []),
  },
};

const STDLIB_TYPE_METHODS: Record<string, Record<string, StaticType>> = {
  'strings.Builder': {
    WriteString: fnType([STRING_TYPE], [INT_TYPE, ERROR_TYPE]),
    WriteByte: fnType([INT_TYPE], [ERROR_TYPE]),
    WriteRune: fnType([INT_TYPE], [INT_TYPE, ERROR_TYPE]),
    String: fnType([], [STRING_TYPE]),
    Len: fnType([], [INT_TYPE]),
    Reset: fnType([], []),
  },
};

function materializeInferred(t: StaticType): StaticType {
  return t.kind === 'untyped_int' ? INT_TYPE : t;
}

function isNumeric(t: StaticType): boolean {
  return t.kind === 'int' || t.kind === 'untyped_int' || t.kind === 'float';
}

function formatStaticType(t: StaticType): string {
  switch (t.kind) {
    case 'untyped_int':
    case 'int':
      return 'int';
    case 'float':
      return 'float64';
    case 'string':
      return 'string';
    case 'bool':
      return 'bool';
    case 'nil':
      return 'nil';
    case 'error':
      return 'error';
    case 'any':
      return 'any';
    case 'unknown':
      return 'unknown';
    case 'named':
      return t.name;
    case 'slice':
      return `[]${formatStaticType(t.elem)}`;
    case 'array':
      return `[...]${formatStaticType(t.elem)}`;
    case 'map':
      return `map[${formatStaticType(t.key)}]${formatStaticType(t.val)}`;
    case 'pointer':
      return `*${formatStaticType(t.elem)}`;
    case 'chan':
      return `chan ${formatStaticType(t.elem)}`;
    case 'interface':
      return 'interface';
    case 'package':
      return `package ${t.name}`;
    case 'func':
      return 'func';
  }
}

function isNillable(t: StaticType): boolean {
  return (
    t.kind === 'pointer' ||
    t.kind === 'slice' ||
    t.kind === 'map' ||
    t.kind === 'chan' ||
    t.kind === 'error' ||
    t.kind === 'any' ||
    t.kind === 'interface' ||
    t.kind === 'func'
  );
}

function isAssignable(target: StaticType, value: StaticType): boolean {
  if (target.kind === 'unknown' || value.kind === 'unknown') return true;
  if (target.kind === 'any' || target.kind === 'interface') return true;
  if (value.kind === 'nil') return isNillable(target);
  if (target.kind === 'nil') return false;
  if (value.kind === 'untyped_int') {
    return target.kind === 'int' || target.kind === 'float' || target.kind === 'untyped_int';
  }
  if (target.kind === 'untyped_int') {
    return value.kind === 'int';
  }
  if (target.kind !== value.kind) return false;

  switch (target.kind) {
    case 'int':
    case 'float':
    case 'string':
    case 'bool':
    case 'error':
      return true;
    case 'named':
      return value.kind === 'named' && target.name === value.name;
    case 'slice':
      return value.kind === 'slice' && isAssignable(target.elem, value.elem);
    case 'array':
      return value.kind === 'array' && isAssignable(target.elem, value.elem);
    case 'pointer':
      return value.kind === 'pointer' && isAssignable(target.elem, value.elem);
    case 'chan':
      return value.kind === 'chan' && isAssignable(target.elem, value.elem);
    case 'map':
      return (
        value.kind === 'map' &&
        isAssignable(target.key, value.key) &&
        isAssignable(target.val, value.val)
      );
    case 'package':
      return value.kind === 'package' && target.name === value.name;
    case 'func':
      return true;
  }
}

class ScopeEnv {
  private vars = new Map<string, StaticType>();
  parent: ScopeEnv | null;

  constructor(parent: ScopeEnv | null = null) {
    this.parent = parent;
  }

  define(name: string, type: StaticType): void {
    if (name !== '_') {
      this.vars.set(name, type);
    }
  }

  hasLocal(name: string): boolean {
    return this.vars.has(name);
  }

  get(name: string): StaticType | null {
    if (this.vars.has(name)) return this.vars.get(name)!;
    if (this.parent) return this.parent.get(name);
    return null;
  }
}

function unknownIdentError(name: string, line: number): GoRuntimeError {
  if (KNOWN_STDLIB_PACKAGES.has(name)) {
    return new GoRuntimeError(
      `Variabel atau package '${name}' belum dideklarasikan`,
      line,
      'MISSING_IMPORT',
      { pkg: name },
    );
  }
  return new GoRuntimeError(`Identifier '${name}' tidak dikenal`, line, 'UNDEFINED_IDENT', {
    ident: name,
  });
}

class GoTypeChecker {
  private typeDefs = new Map<string, TypeExpr>();
  private methods = new Map<string, Map<string, StaticType>>();
  private globalEnv = new ScopeEnv(null);

  public check(program: ProgramNode): void {
    this.setupBuiltins();

    for (const imp of program.imports) {
      const parts = imp.path.split('/');
      const name = imp.alias && imp.alias !== '_' ? imp.alias : parts[parts.length - 1];
      if (imp.alias !== '_') {
        this.globalEnv.define(name, { kind: 'package', name });
      }
    }

    for (const decl of program.declarations) {
      if (decl.kind === 'TypeDecl') {
        this.typeDefs.set(decl.name, decl.typeExpr);
        if (decl.typeExpr.kind !== 'StructType' && decl.typeExpr.kind !== 'InterfaceType') {
          this.globalEnv.define(
            decl.name,
            fnType([UNKNOWN], [{ kind: 'named', name: decl.name }]),
          );
        }
      }
    }

    for (const decl of program.declarations) {
      if (decl.kind === 'FuncDecl') {
        const fnStatic = this.funcSignature(decl);
        if (decl.receiver) {
          const base =
            decl.receiver.type.kind === 'PointerType'
              ? this.baseTypeName(decl.receiver.type.elem)
              : this.baseTypeName(decl.receiver.type);
          if (!this.methods.has(base)) {
            this.methods.set(base, new Map());
          }
          this.methods.get(base)!.set(decl.name, fnStatic);
        } else {
          this.globalEnv.define(decl.name, fnStatic);
        }
      }
    }

    for (const decl of program.declarations) {
      if (decl.kind === 'ConstDecl') {
        this.checkConstDecl(decl, this.globalEnv);
      } else if (decl.kind === 'VarDecl') {
        this.checkVarDecl(decl, this.globalEnv);
      }
    }

    for (const decl of program.declarations) {
      if (decl.kind === 'FuncDecl') {
        this.checkFuncDecl(decl);
      }
    }
  }

  private isAssignableToNamed(targetName: string, value: StaticType): boolean {
    const def = this.typeDefs.get(targetName);
    if (!def) return false;
    const underlying = this.resolveTypeExpr(def);
    if (value.kind === 'untyped_int') {
      return underlying.kind === 'int' || underlying.kind === 'float';
    }
    return false;
  }

  private checkAssignable(target: StaticType, value: StaticType): boolean {
    if (isAssignable(target, value)) return true;
    if (target.kind === 'named') {
      return this.isAssignableToNamed(target.name, value);
    }
    return false;
  }

  private setupBuiltins(): void {
    this.globalEnv.define('true', BOOL_TYPE);
    this.globalEnv.define('false', BOOL_TYPE);
    this.globalEnv.define('nil', { kind: 'nil' });
    this.globalEnv.define('len', fnType([UNKNOWN], [INT_TYPE]));
    this.globalEnv.define('cap', fnType([UNKNOWN], [INT_TYPE]));
    this.globalEnv.define('append', fnType([UNKNOWN], [UNKNOWN]));
    this.globalEnv.define('delete', fnType([UNKNOWN, UNKNOWN], []));
    this.globalEnv.define('copy', fnType([UNKNOWN, UNKNOWN], [INT_TYPE]));
    this.globalEnv.define('close', fnType([UNKNOWN], []));
    this.globalEnv.define('min', fnType([], [UNKNOWN]));
    this.globalEnv.define('max', fnType([], [UNKNOWN]));
    this.globalEnv.define('println', fnType([], []));
    this.globalEnv.define('print', fnType([], []));
    this.globalEnv.define('panic', fnType([UNKNOWN], []));
    for (const t of INT_NAMES) {
      this.globalEnv.define(t, fnType([UNKNOWN], [INT_TYPE]));
    }
    for (const t of FLOAT_NAMES) {
      this.globalEnv.define(t, fnType([UNKNOWN], [FLOAT_TYPE]));
    }
    this.globalEnv.define('string', fnType([UNKNOWN], [STRING_TYPE]));
  }

  private baseTypeName(t: TypeExpr): string {
    if (t.kind === 'IdentType') return t.pkg ? `${t.pkg}.${t.name}` : t.name;
    return 'unknown';
  }

  private resolveTypeExpr(t: TypeExpr): StaticType {
    switch (t.kind) {
      case 'IdentType': {
        if (INT_NAMES.has(t.name)) return INT_TYPE;
        if (FLOAT_NAMES.has(t.name)) return FLOAT_TYPE;
        if (t.name === 'string') return STRING_TYPE;
        if (t.name === 'bool') return BOOL_TYPE;
        if (t.name === 'error') return ERROR_TYPE;
        if (t.name === 'any') return ANY_TYPE;
        const def = this.typeDefs.get(t.name);
        if (def && def.kind === 'InterfaceType') {
          return { kind: 'interface' };
        }
        return { kind: 'named', name: t.pkg ? `${t.pkg}.${t.name}` : t.name };
      }
      case 'SliceType':
        return { kind: 'slice', elem: this.resolveTypeExpr(t.elem) };
      case 'ArrayType':
        return { kind: 'array', elem: this.resolveTypeExpr(t.elem) };
      case 'MapType':
        return {
          kind: 'map',
          key: this.resolveTypeExpr(t.key),
          val: this.resolveTypeExpr(t.value),
        };
      case 'PointerType':
        return { kind: 'pointer', elem: this.resolveTypeExpr(t.elem) };
      case 'ChanType':
        return { kind: 'chan', elem: this.resolveTypeExpr(t.elem) };
      case 'StructType':
        return { kind: 'named', name: 'struct' };
      case 'InterfaceType':
        return { kind: 'interface' };
      case 'FuncType':
        return fnType(
          t.params.map((p) => this.resolveTypeExpr(p.type)),
          t.returns.map((r) => this.resolveTypeExpr(r.type)),
          t.params.some((p) => p.variadic),
        );
    }
  }

  private funcSignature(decl: FuncDeclNode): StaticType {
    return fnType(
      decl.params.map((p) =>
        p.variadic ? { kind: 'slice', elem: this.resolveTypeExpr(p.type) } : this.resolveTypeExpr(p.type),
      ),
      decl.returns.map((r) => this.resolveTypeExpr(r.type)),
      decl.params.some((p) => p.variadic),
    );
  }

  private checkFuncDecl(decl: FuncDeclNode): void {
    const fnEnv = new ScopeEnv(this.globalEnv);
    if (decl.receiver && decl.receiver.name && decl.receiver.name !== '_') {
      fnEnv.define(decl.receiver.name, this.resolveTypeExpr(decl.receiver.type));
    }
    for (const p of decl.params) {
      const pType = p.variadic
        ? ({ kind: 'slice', elem: this.resolveTypeExpr(p.type) } as StaticType)
        : this.resolveTypeExpr(p.type);
      fnEnv.define(p.name, pType);
    }
    let hasNamedReturns = false;
    for (const r of decl.returns) {
      if (r.name) {
        hasNamedReturns = true;
        fnEnv.define(r.name, this.resolveTypeExpr(r.type));
      }
    }
    const returns = decl.returns.map((r) => this.resolveTypeExpr(r.type));
    this.checkBlock(decl.body, fnEnv, returns, hasNamedReturns);
  }

  private checkBlock(
    block: BlockStmt,
    env: ScopeEnv,
    expectedReturns: StaticType[],
    hasNamedReturns: boolean,
  ): void {
    const blockEnv = new ScopeEnv(env);
    for (const stmt of block.stmts) {
      if (stmt.kind === 'ConstDecl') {
        this.checkConstDecl(stmt, blockEnv);
      } else {
        this.checkStmt(stmt, blockEnv, expectedReturns, hasNamedReturns);
      }
    }
  }

  private checkVarDecl(decl: VarDeclNode, env: ScopeEnv): void {
    const declaredType = decl.typeExpr ? this.resolveTypeExpr(decl.typeExpr) : null;
    if (decl.values.length === 0) {
      for (const name of decl.names) {
        env.define(name, declaredType ?? UNKNOWN);
      }
      return;
    }

    const rhsTypes = this.inferExprListMulti(decl.values, env);
    for (let i = 0; i < decl.names.length; i++) {
      const valType = rhsTypes[i] ?? UNKNOWN;
      if (declaredType && !this.checkAssignable(declaredType, valType)) {
        throw new GoRuntimeError(
          `Tidak dapat menginisialisasi variabel '${decl.names[i]}' bertipe ${formatStaticType(declaredType)} dengan nilai bertipe ${formatStaticType(valType)}`,
          decl.line,
          'TYPE_MISMATCH',
        );
      }
      env.define(decl.names[i], declaredType ?? materializeInferred(valType));
    }
  }

  private checkConstDecl(decl: ConstDeclNode, env: ScopeEnv): void {
    const constEnv = new ScopeEnv(env);
    if (constEnv.get('iota') === null) {
      constEnv.define('iota', UNTYPED_INT_TYPE);
    }
    const declaredType = decl.typeExpr ? this.resolveTypeExpr(decl.typeExpr) : null;
    const rhsTypes = this.inferExprListMulti(decl.values, constEnv);
    for (let i = 0; i < decl.names.length; i++) {
      const valType = rhsTypes[i] ?? UNKNOWN;
      if (declaredType && !this.checkAssignable(declaredType, valType)) {
        throw new GoRuntimeError(
          `Konstanta '${decl.names[i]}' bertipe ${formatStaticType(declaredType)} tidak cocok dengan nilai ${formatStaticType(valType)}`,
          decl.line,
          'TYPE_MISMATCH',
        );
      }
      env.define(decl.names[i], declaredType ?? valType);
    }
  }

  private checkStmt(
    stmt: Stmt,
    env: ScopeEnv,
    expectedReturns: StaticType[],
    hasNamedReturns: boolean,
  ): void {
    switch (stmt.kind) {
      case 'BlockStmt':
        this.checkBlock(stmt, env, expectedReturns, hasNamedReturns);
        return;
      case 'VarDecl':
        this.checkVarDecl(stmt, env);
        return;
      case 'ConstDecl':
        this.checkConstDecl(stmt, env);
        return;
      case 'TypeDecl':
        this.typeDefs.set(stmt.name, stmt.typeExpr);
        if (stmt.typeExpr.kind !== 'StructType' && stmt.typeExpr.kind !== 'InterfaceType') {
          env.define(stmt.name, fnType([UNKNOWN], [{ kind: 'named', name: stmt.name }]));
        }
        return;
      case 'ExprStmt':
        this.inferExpr(stmt.expr, env);
        return;
      case 'AssignStmt': {
        const rhsTypes = this.inferExprListMulti(stmt.rhs, env);
        if (stmt.op === ':=') {
          for (let i = 0; i < stmt.lhs.length; i++) {
            const target = stmt.lhs[i];
            if (target.kind !== 'IdentExpr') continue;
            if (target.name === '_') continue;
            const rhsType = rhsTypes[i] ?? UNKNOWN;
            if (env.hasLocal(target.name)) {
              const existing = env.get(target.name) ?? UNKNOWN;
              if (!this.checkAssignable(existing, rhsType)) {
                throw new GoRuntimeError(
                  `Tidak dapat mengisi variabel '${target.name}' bertipe ${formatStaticType(existing)} dengan ${formatStaticType(rhsType)}`,
                  stmt.line,
                  'TYPE_MISMATCH',
                );
              }
            } else {
              env.define(target.name, materializeInferred(rhsType));
            }
          }
          return;
        }

        if (stmt.op === '=') {
          for (let i = 0; i < stmt.lhs.length; i++) {
            const target = stmt.lhs[i];
            if (target.kind === 'IdentExpr' && target.name === '_') continue;
            const targetType = this.inferAssignTarget(target, env, stmt.line);
            const rhsType = rhsTypes[i] ?? UNKNOWN;
            if (!this.checkAssignable(targetType, rhsType)) {
              throw new GoRuntimeError(
                `Tidak dapat mengisi tipe ${formatStaticType(targetType)} dengan nilai bertipe ${formatStaticType(rhsType)}`,
                stmt.line,
                'TYPE_MISMATCH',
              );
            }
          }
          return;
        }

        const targetType = this.inferAssignTarget(stmt.lhs[0], env, stmt.line);
        const rhsType = rhsTypes[0] ?? UNKNOWN;
        this.checkBinaryResult(stmt.op[0], targetType, rhsType, stmt.line);
        return;
      }
      case 'IncDecStmt': {
        const curType = this.inferExpr(stmt.expr, env);
        if (curType.kind !== 'unknown' && !isNumeric(curType)) {
          throw new GoRuntimeError(
            `Operator ${stmt.op} hanya untuk tipe angka`,
            stmt.line,
            'TYPE_MISMATCH',
          );
        }
        return;
      }
      case 'ReturnStmt': {
        if (stmt.values.length === 0) {
          if (expectedReturns.length > 0 && !hasNamedReturns) {
            throw new GoRuntimeError(
              'Fungsi membutuhkan nilai return yang sesuai deklarasi',
              stmt.line,
              'TYPE_MISMATCH',
            );
          }
          return;
        }
        const valTypes = this.inferExprListMulti(stmt.values, env);
        if (expectedReturns.length > 0) {
          if (valTypes.length !== expectedReturns.length) {
            throw new GoRuntimeError(
              `Jumlah nilai return (${valTypes.length}) tidak sesuai deklarasi fungsi (${expectedReturns.length})`,
              stmt.line,
              'TYPE_MISMATCH',
            );
          }
          for (let i = 0; i < expectedReturns.length; i++) {
            if (!this.checkAssignable(expectedReturns[i], valTypes[i])) {
              throw new GoRuntimeError(
                `Nilai return bertipe ${formatStaticType(valTypes[i])} tidak cocok dengan tipe return ${formatStaticType(expectedReturns[i])}`,
                stmt.line,
                'TYPE_MISMATCH',
              );
            }
          }
        }
        return;
      }
      case 'BranchStmt':
        return;
      case 'IfStmt': {
        const ifEnv = new ScopeEnv(env);
        if (stmt.init) {
          this.checkStmt(stmt.init, ifEnv, expectedReturns, hasNamedReturns);
        }
        const condType = this.inferExpr(stmt.cond, ifEnv);
        if (condType.kind !== 'unknown' && condType.kind !== 'bool') {
          throw new GoRuntimeError(
            `Kondisi di Go harus bertipe bool, bukan ${formatStaticType(condType)}`,
            stmt.line,
            'TYPE_MISMATCH',
          );
        }
        this.checkBlock(stmt.body, ifEnv, expectedReturns, hasNamedReturns);
        if (stmt.elseBranch) {
          if (stmt.elseBranch.kind === 'IfStmt') {
            this.checkStmt(stmt.elseBranch, ifEnv, expectedReturns, hasNamedReturns);
          } else {
            this.checkBlock(stmt.elseBranch, ifEnv, expectedReturns, hasNamedReturns);
          }
        }
        return;
      }
      case 'ForStmt': {
        const forEnv = new ScopeEnv(env);
        if (stmt.init) {
          this.checkStmt(stmt.init, forEnv, expectedReturns, hasNamedReturns);
        }
        if (stmt.cond) {
          const condType = this.inferExpr(stmt.cond, forEnv);
          if (condType.kind !== 'unknown' && condType.kind !== 'bool') {
            throw new GoRuntimeError(
              `Kondisi di Go harus bertipe bool, bukan ${formatStaticType(condType)}`,
              stmt.line,
              'TYPE_MISMATCH',
            );
          }
        }
        if (stmt.post) {
          this.checkStmt(stmt.post, forEnv, expectedReturns, hasNamedReturns);
        }
        this.checkBlock(stmt.body, forEnv, expectedReturns, hasNamedReturns);
        return;
      }
      case 'RangeStmt': {
        const iterType = this.inferExpr(stmt.iterable, env);
        let keyType: StaticType = UNKNOWN;
        let valType: StaticType = UNKNOWN;
        if (iterType.kind === 'slice' || iterType.kind === 'array') {
          keyType = INT_TYPE;
          valType = iterType.elem;
        } else if (iterType.kind === 'string') {
          keyType = INT_TYPE;
          valType = INT_TYPE;
        } else if (iterType.kind === 'map') {
          keyType = iterType.key;
          valType = iterType.val;
        } else if (iterType.kind === 'int' || iterType.kind === 'untyped_int') {
          keyType = INT_TYPE;
          valType = INT_TYPE;
        } else if (iterType.kind === 'chan') {
          keyType = iterType.elem;
          valType = UNKNOWN;
        }

        const loopEnv = new ScopeEnv(env);
        if (stmt.key && stmt.key.kind === 'IdentExpr' && stmt.key.name !== '_') {
          if (stmt.define) loopEnv.define(stmt.key.name, keyType);
          else this.inferExpr(stmt.key, loopEnv);
        }
        if (stmt.value && stmt.value.kind === 'IdentExpr' && stmt.value.name !== '_') {
          if (stmt.define) loopEnv.define(stmt.value.name, valType);
          else this.inferExpr(stmt.value, loopEnv);
        }
        this.checkBlock(stmt.body, loopEnv, expectedReturns, hasNamedReturns);
        return;
      }
      case 'SwitchStmt': {
        const switchEnv = new ScopeEnv(env);
        if (stmt.init) {
          this.checkStmt(stmt.init, switchEnv, expectedReturns, hasNamedReturns);
        }
        if (stmt.tag) {
          this.inferExpr(stmt.tag, switchEnv);
        }
        for (const clause of stmt.cases) {
          if (clause.exprs) {
            for (const ce of clause.exprs) {
              this.inferExpr(ce, switchEnv);
            }
          }
          const caseEnv = new ScopeEnv(switchEnv);
          for (const cs of clause.body) {
            this.checkStmt(cs, caseEnv, expectedReturns, hasNamedReturns);
          }
        }
        return;
      }
      case 'SelectStmt': {
        for (const clause of stmt.cases) {
          const caseEnv = new ScopeEnv(env);
          if (clause.comm) {
            this.checkStmt(clause.comm, caseEnv, expectedReturns, hasNamedReturns);
          }
          for (const cs of clause.body) {
            this.checkStmt(cs, caseEnv, expectedReturns, hasNamedReturns);
          }
        }
        return;
      }
      case 'DeferStmt':
      case 'GoStmt':
        this.inferCall(stmt.call, env);
        return;
      case 'SendStmt': {
        const chType = this.inferExpr(stmt.chan, env);
        const valType = this.inferExpr(stmt.value, env);
        if (chType.kind === 'chan' && !this.checkAssignable(chType.elem, valType)) {
          throw new GoRuntimeError(
            `Tidak dapat mengirim nilai bertipe ${formatStaticType(valType)} ke channel bertipe ${formatStaticType(chType)}`,
            stmt.line,
            'TYPE_MISMATCH',
          );
        }
        return;
      }
    }
  }

  private inferAssignTarget(target: Expr, env: ScopeEnv, line: number): StaticType {
    if (target.kind === 'IdentExpr') {
      const t = env.get(target.name);
      if (!t) throw unknownIdentError(target.name, line);
      return t;
    }
    if (target.kind === 'UnaryExpr' && target.op === '*') {
      const ptr = this.inferExpr(target.expr, env);
      return ptr.kind === 'pointer' ? ptr.elem : UNKNOWN;
    }
    return this.inferExpr(target, env);
  }

  private inferExprListMulti(exprs: Expr[], env: ScopeEnv): StaticType[] {
    if (exprs.length === 1) {
      return this.inferExprMulti(exprs[0], env);
    }
    return exprs.map((e) => this.inferExpr(e, env));
  }

  private inferExprMulti(expr: Expr, env: ScopeEnv): StaticType[] {
    if (expr.kind === 'CallExpr') {
      return this.inferCall(expr, env);
    }
    if (expr.kind === 'IndexExpr') {
      const obj = this.inferExpr(expr.object, env);
      this.inferExpr(expr.index, env);
      if (obj.kind === 'map') {
        return [obj.val, BOOL_TYPE];
      }
      if (obj.kind === 'slice' || obj.kind === 'array') {
        return [obj.elem];
      }
      return [UNKNOWN];
    }
    if (expr.kind === 'TypeAssertExpr') {
      this.inferExpr(expr.expr, env);
      return [this.resolveTypeExpr(expr.typeExpr), BOOL_TYPE];
    }
    if (expr.kind === 'UnaryExpr' && expr.op === '<-') {
      const ch = this.inferExpr(expr.expr, env);
      return [ch.kind === 'chan' ? ch.elem : UNKNOWN, BOOL_TYPE];
    }
    return [this.inferExpr(expr, env)];
  }

  private inferCall(call: CallExpr, env: ScopeEnv): StaticType[] {
    if (call.callee.kind === 'IdentExpr' && call.callee.name === 'make') {
      const typeArg = call.args[0];
      for (const arg of call.args.slice(1)) {
        this.inferExpr(arg, env);
      }
      if (typeArg && typeArg.kind === 'TypeArgExpr') {
        return [this.resolveTypeExpr(typeArg.typeExpr)];
      }
      return [UNKNOWN];
    }

    if (call.callee.kind === 'IdentExpr' && call.callee.name === 'new') {
      const typeArg = call.args[0];
      if (typeArg && typeArg.kind === 'TypeArgExpr') {
        return [{ kind: 'pointer', elem: this.resolveTypeExpr(typeArg.typeExpr) }];
      }
      return [UNKNOWN];
    }

    if (call.callee.kind === 'TypeArgExpr') {
      for (const arg of call.args) {
        this.inferExpr(arg, env);
      }
      return [this.resolveTypeExpr(call.callee.typeExpr)];
    }

    if (call.callee.kind === 'IdentExpr' && call.callee.name === 'append') {
      const argTypes = call.args.map((a) => this.inferExpr(a, env));
      return [argTypes[0] ?? UNKNOWN];
    }

    const calleeType = this.inferExpr(call.callee, env);
    let argTypes: StaticType[] = [];
    if (call.args.length === 1 && call.args[0].kind === 'CallExpr' && !call.spread) {
      argTypes = this.inferCall(call.args[0], env);
    } else {
      argTypes = call.args.map((a) => this.inferExpr(a, env));
    }

    if (calleeType.kind === 'func') {
      if (calleeType.params.length > 0 && !calleeType.variadic) {
        const count = Math.min(calleeType.params.length, argTypes.length);
        for (let i = 0; i < count; i++) {
          if (!this.checkAssignable(calleeType.params[i], argTypes[i])) {
            throw new GoRuntimeError(
              `Argumen ke-${i + 1} bertipe ${formatStaticType(argTypes[i])} tidak cocok dengan parameter bertipe ${formatStaticType(calleeType.params[i])}`,
              call.line,
              'TYPE_MISMATCH',
            );
          }
        }
      }
      return calleeType.returns.length > 0 ? calleeType.returns : [UNKNOWN];
    }

    return [UNKNOWN];
  }

  private inferExpr(expr: Expr, env: ScopeEnv): StaticType {
    switch (expr.kind) {
      case 'IntLitExpr':
        return UNTYPED_INT_TYPE;
      case 'FloatLitExpr':
        return FLOAT_TYPE;
      case 'StringLitExpr':
        return STRING_TYPE;
      case 'RuneLitExpr':
        return UNTYPED_INT_TYPE;
      case 'TypeArgExpr':
        return UNKNOWN;
      case 'IdentExpr': {
        const t = env.get(expr.name);
        if (!t) {
          throw unknownIdentError(expr.name, expr.line);
        }
        return t;
      }
      case 'UnaryExpr': {
        if (expr.op === '&') {
          return { kind: 'pointer', elem: this.inferExpr(expr.expr, env) };
        }
        if (expr.op === '*') {
          const inner = this.inferExpr(expr.expr, env);
          return inner.kind === 'pointer' ? inner.elem : UNKNOWN;
        }
        if (expr.op === '<-') {
          const ch = this.inferExpr(expr.expr, env);
          return ch.kind === 'chan' ? ch.elem : UNKNOWN;
        }
        const inner = this.inferExpr(expr.expr, env);
        if (expr.op === '!' && inner.kind !== 'unknown' && inner.kind !== 'bool') {
          throw new GoRuntimeError(
            `Operator ! membutuhkan tipe bool, bukan ${formatStaticType(inner)}`,
            expr.line,
            'TYPE_MISMATCH',
          );
        }
        if ((expr.op === '-' || expr.op === '+') && inner.kind !== 'unknown' && !isNumeric(inner)) {
          throw new GoRuntimeError(
            `Operator ${expr.op} hanya berlaku untuk angka`,
            expr.line,
            'TYPE_MISMATCH',
          );
        }
        return inner;
      }
      case 'BinaryExpr': {
        const left = this.inferExpr(expr.left, env);
        const right = this.inferExpr(expr.right, env);
        return this.checkBinaryResult(expr.op, left, right, expr.line);
      }
      case 'CallExpr':
        return this.inferCall(expr, env)[0] ?? UNKNOWN;
      case 'SelectorExpr': {
        let obj = this.inferExpr(expr.object, env);
        if (obj.kind === 'package') {
          return STDLIB_EXPORTS[obj.name]?.[expr.field] ?? UNKNOWN;
        }
        if (obj.kind === 'error' && expr.field === 'Error') {
          return fnType([], [STRING_TYPE]);
        }
        if (obj.kind === 'pointer') {
          obj = obj.elem;
        }
        if (obj.kind === 'named') {
          const stdlibMethod = STDLIB_TYPE_METHODS[obj.name]?.[expr.field];
          if (stdlibMethod) return stdlibMethod;
          const method = this.methods.get(obj.name)?.get(expr.field);
          if (method) return method;
          const def = this.typeDefs.get(obj.name);
          if (def && def.kind === 'StructType') {
            const field = def.fields.find((f) => f.name === expr.field);
            if (field) return this.resolveTypeExpr(field.type);
          }
        }
        return UNKNOWN;
      }
      case 'IndexExpr': {
        const obj = this.inferExpr(expr.object, env);
        this.inferExpr(expr.index, env);
        if (obj.kind === 'slice' || obj.kind === 'array') return obj.elem;
        if (obj.kind === 'string') return INT_TYPE;
        if (obj.kind === 'map') return obj.val;
        return UNKNOWN;
      }
      case 'SliceExpr': {
        const obj = this.inferExpr(expr.object, env);
        if (expr.low) this.inferExpr(expr.low, env);
        if (expr.high) this.inferExpr(expr.high, env);
        return obj;
      }
      case 'CompositeLitExpr': {
        const resolved = this.resolveTypeExpr(expr.typeExpr);
        const isStruct =
          expr.typeExpr.kind === 'StructType' ||
          (expr.typeExpr.kind === 'IdentType' &&
            this.typeDefs.get(expr.typeExpr.name)?.kind === 'StructType');
        for (const el of expr.elements) {
          if (el.key && !isStruct) {
            this.inferExpr(el.key, env);
          }
          this.inferExpr(el.value, env);
        }
        return resolved;
      }
      case 'FuncLitExpr': {
        const litEnv = new ScopeEnv(env);
        for (const p of expr.params) {
          litEnv.define(p.name, this.resolveTypeExpr(p.type));
        }
        const returns = expr.returns.map((r) => this.resolveTypeExpr(r.type));
        let hasNamed = false;
        for (const r of expr.returns) {
          if (r.name) {
            hasNamed = true;
            litEnv.define(r.name, this.resolveTypeExpr(r.type));
          }
        }
        this.checkBlock(expr.body, litEnv, returns, hasNamed);
        return fnType(
          expr.params.map((p) => this.resolveTypeExpr(p.type)),
          returns,
          expr.params.some((p) => p.variadic),
        );
      }
      case 'TypeAssertExpr':
        this.inferExpr(expr.expr, env);
        return this.resolveTypeExpr(expr.typeExpr);
    }
  }

  private checkBinaryResult(op: string, l: StaticType, r: StaticType, line: number): StaticType {
    if (op === '&&' || op === '||') {
      if ((l.kind !== 'unknown' && l.kind !== 'bool') || (r.kind !== 'unknown' && r.kind !== 'bool')) {
        throw new GoRuntimeError(
          `Operator '${op}' membutuhkan operand bool`,
          line,
          'TYPE_MISMATCH',
        );
      }
      return BOOL_TYPE;
    }

    if (op === '==' || op === '!=') {
      return BOOL_TYPE;
    }

    if (op === '<' || op === '<=' || op === '>' || op === '>=') {
      if (l.kind !== 'unknown' && r.kind !== 'unknown') {
        const bothNum = isNumeric(l) && isNumeric(r);
        const bothStr = l.kind === 'string' && r.kind === 'string';
        if (!bothNum && !bothStr) {
          throw new GoRuntimeError(
            `Tidak dapat membandingkan ${formatStaticType(l)} dan ${formatStaticType(r)}`,
            line,
            'TYPE_MISMATCH',
          );
        }
      }
      return BOOL_TYPE;
    }

    if (op === '+') {
      if (l.kind === 'unknown' || r.kind === 'unknown') return UNKNOWN;
      if (l.kind === 'string' && r.kind === 'string') return STRING_TYPE;
      if (isNumeric(l) && isNumeric(r)) {
        if (l.kind === 'float' || r.kind === 'float') return FLOAT_TYPE;
        if (l.kind === 'untyped_int' && r.kind === 'untyped_int') return UNTYPED_INT_TYPE;
        return INT_TYPE;
      }
      throw new GoRuntimeError(
        `Operator '+' tidak valid antara ${formatStaticType(l)} dan ${formatStaticType(r)}`,
        line,
        'TYPE_MISMATCH',
      );
    }

    if (l.kind === 'unknown' || r.kind === 'unknown') return UNKNOWN;
    if (isNumeric(l) && isNumeric(r)) {
      if (l.kind === 'float' || r.kind === 'float') return FLOAT_TYPE;
      if (l.kind === 'untyped_int' && r.kind === 'untyped_int') return UNTYPED_INT_TYPE;
      return INT_TYPE;
    }
    throw new GoRuntimeError(
      `Operator '${op}' tidak valid antara ${formatStaticType(l)} dan ${formatStaticType(r)}`,
      line,
      'TYPE_MISMATCH',
    );
  }
}

export function checkGoProgram(program: ProgramNode): void {
  new GoTypeChecker().check(program);
}
