import { GoDiagnosticMeta, GoErrorCode } from './errors';
import { runGoCode } from './interpreter';
import { parseGo } from './parser';
import { DeclNode, Expr, ProgramNode, Stmt } from './tokens';

export type AstConstraint =
  | { kind: 'varDecl'; name?: string }
  | { kind: 'constDecl'; name?: string }
  | { kind: 'funcDecl'; name: string }
  | { kind: 'structDecl'; name: string }
  | { kind: 'call'; name: string; pkg?: string }
  | { kind: 'switchStmt' }
  | { kind: 'selectStmt' }
  | { kind: 'forLoop' }
  | { kind: 'rangeLoop' }
  | { kind: 'branch'; keyword: 'break' | 'continue' }
  | { kind: 'channelOp' };

export interface RequiredCodeCheck {
  ast: AstConstraint;
  message: string;
}

export interface LessonTestCase {
  id: string;
  label: string;
  stdin?: string;
  expectedOutput: string;
  requiredCodeCheck?: RequiredCodeCheck;
}

export interface TestCaseResult {
  id: string;
  label: string;
  stdin: string;
  expectedOutput: string;
  actualOutput: string;
  passed: boolean;
  error: string | null;
  errorCode?: GoErrorCode | null;
  errorMeta?: GoDiagnosticMeta;
  executionMs: number;
}

export interface LessonEvaluationResult {
  allPassed: boolean;
  passedCount: number;
  totalCount: number;
  results: TestCaseResult[];
}

export function normalizeOutput(text: string): string {
  return text
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((line) => line.replace(/\s+$/g, ''))
    .join('\n')
    .trim();
}

function matchesCall(expr: Expr, name: string, pkg?: string): boolean {
  if (expr.kind !== 'CallExpr') return false;
  if (pkg) {
    return (
      expr.callee.kind === 'SelectorExpr' &&
      expr.callee.object.kind === 'IdentExpr' &&
      expr.callee.object.name === pkg &&
      expr.callee.field === name
    );
  }
  return expr.callee.kind === 'IdentExpr' && expr.callee.name === name;
}

function matchesInExpr(expr: Expr | undefined, constraint: AstConstraint): boolean {
  if (!expr) return false;
  if (constraint.kind === 'call' && matchesCall(expr, constraint.name, constraint.pkg)) {
    return true;
  }
  if (constraint.kind === 'channelOp' && expr.kind === 'UnaryExpr' && expr.op === '<-') {
    return true;
  }

  switch (expr.kind) {
    case 'IdentExpr':
    case 'IntLitExpr':
    case 'FloatLitExpr':
    case 'StringLitExpr':
    case 'RuneLitExpr':
    case 'TypeArgExpr':
      return false;
    case 'UnaryExpr':
    case 'TypeAssertExpr':
      return matchesInExpr(expr.expr, constraint);
    case 'BinaryExpr':
      return matchesInExpr(expr.left, constraint) || matchesInExpr(expr.right, constraint);
    case 'CallExpr':
      return (
        matchesInExpr(expr.callee, constraint) ||
        expr.args.some((arg) => matchesInExpr(arg, constraint))
      );
    case 'SelectorExpr':
      return matchesInExpr(expr.object, constraint);
    case 'IndexExpr':
      return matchesInExpr(expr.object, constraint) || matchesInExpr(expr.index, constraint);
    case 'SliceExpr':
      return (
        matchesInExpr(expr.object, constraint) ||
        matchesInExpr(expr.low, constraint) ||
        matchesInExpr(expr.high, constraint)
      );
    case 'CompositeLitExpr':
      return expr.elements.some(
        (el) => matchesInExpr(el.key, constraint) || matchesInExpr(el.value, constraint),
      );
    case 'FuncLitExpr':
      return matchesInStmt(expr.body, constraint);
    default: {
      const _exhaustive: never = expr;
      return Boolean(_exhaustive);
    }
  }
}

function matchesInDecl(decl: DeclNode, constraint: AstConstraint): boolean {
  switch (decl.kind) {
    case 'VarDecl':
      if (
        constraint.kind === 'varDecl' &&
        (constraint.name === undefined || decl.names.includes(constraint.name))
      ) {
        return true;
      }
      return decl.values.some((v) => matchesInExpr(v, constraint));
    case 'ConstDecl':
      if (
        constraint.kind === 'constDecl' &&
        (constraint.name === undefined || decl.names.includes(constraint.name))
      ) {
        return true;
      }
      return decl.values.some((v) => matchesInExpr(v, constraint));
    case 'TypeDecl':
      return (
        constraint.kind === 'structDecl' &&
        decl.name === constraint.name &&
        decl.typeExpr.kind === 'StructType'
      );
    case 'FuncDecl':
      if (constraint.kind === 'funcDecl' && decl.name === constraint.name) {
        return true;
      }
      return matchesInStmt(decl.body, constraint);
    default: {
      const _exhaustive: never = decl;
      return Boolean(_exhaustive);
    }
  }
}

function matchesInStmt(stmt: Stmt | undefined, constraint: AstConstraint): boolean {
  if (!stmt) return false;
  switch (stmt.kind) {
    case 'VarDecl':
    case 'ConstDecl':
    case 'TypeDecl':
      return matchesInDecl(stmt, constraint);
    case 'BlockStmt':
      return stmt.stmts.some((s) => matchesInStmt(s, constraint));
    case 'ExprStmt':
      return matchesInExpr(stmt.expr, constraint);
    case 'AssignStmt':
      return (
        stmt.lhs.some((e) => matchesInExpr(e, constraint)) ||
        stmt.rhs.some((e) => matchesInExpr(e, constraint))
      );
    case 'IncDecStmt':
      return matchesInExpr(stmt.expr, constraint);
    case 'ReturnStmt':
      return stmt.values.some((v) => matchesInExpr(v, constraint));
    case 'IfStmt':
      return (
        matchesInStmt(stmt.init, constraint) ||
        matchesInExpr(stmt.cond, constraint) ||
        matchesInStmt(stmt.body, constraint) ||
        matchesInStmt(stmt.elseBranch, constraint)
      );
    case 'ForStmt':
      if (constraint.kind === 'forLoop') return true;
      return (
        matchesInStmt(stmt.init, constraint) ||
        matchesInExpr(stmt.cond, constraint) ||
        matchesInStmt(stmt.post, constraint) ||
        matchesInStmt(stmt.body, constraint)
      );
    case 'RangeStmt':
      if (constraint.kind === 'rangeLoop' || constraint.kind === 'forLoop') return true;
      return (
        matchesInExpr(stmt.key, constraint) ||
        matchesInExpr(stmt.value, constraint) ||
        matchesInExpr(stmt.iterable, constraint) ||
        matchesInStmt(stmt.body, constraint)
      );
    case 'SwitchStmt':
      if (constraint.kind === 'switchStmt') return true;
      return (
        matchesInStmt(stmt.init, constraint) ||
        matchesInExpr(stmt.tag, constraint) ||
        stmt.cases.some(
          (c) =>
            (c.exprs ? c.exprs.some((e) => matchesInExpr(e, constraint)) : false) ||
            c.body.some((s) => matchesInStmt(s, constraint)),
        )
      );
    case 'SelectStmt':
      if (constraint.kind === 'selectStmt') return true;
      return stmt.cases.some(
        (c) =>
          (c.comm ? matchesInStmt(c.comm, constraint) : false) ||
          c.body.some((s) => matchesInStmt(s, constraint)),
      );
    case 'BranchStmt':
      return constraint.kind === 'branch' && stmt.keyword === constraint.keyword;
    case 'DeferStmt':
    case 'GoStmt':
      return matchesInExpr(stmt.call, constraint);
    case 'SendStmt':
      if (constraint.kind === 'channelOp') return true;
      return matchesInExpr(stmt.chan, constraint) || matchesInExpr(stmt.value, constraint);
    default: {
      const _exhaustive: never = stmt;
      return Boolean(_exhaustive);
    }
  }
}

export function matchesAstConstraint(program: ProgramNode, constraint: AstConstraint): boolean {
  return program.declarations.some((decl) => matchesInDecl(decl, constraint));
}

export function evaluateLessonCode(
  source: string,
  testCases: LessonTestCase[]
): LessonEvaluationResult {
  let parsedAst: ProgramNode | null = null;
  const results: TestCaseResult[] = testCases.map((tc) => {
    const run = runGoCode(source, tc.stdin ?? '');

    if (run.error) {
      return {
        id: tc.id,
        label: tc.label,
        stdin: tc.stdin ?? '',
        expectedOutput: tc.expectedOutput,
        actualOutput: run.stdout,
        passed: false,
        error: run.error,
        errorCode: run.errorCode,
        errorMeta: run.errorMeta,
        executionMs: run.executionMs,
      };
    }

    if (tc.requiredCodeCheck) {
      if (!parsedAst) {
        parsedAst = parseGo(source);
      }
      if (!matchesAstConstraint(parsedAst, tc.requiredCodeCheck.ast)) {
        return {
          id: tc.id,
          label: tc.label,
          stdin: tc.stdin ?? '',
          expectedOutput: tc.expectedOutput,
          actualOutput: run.stdout,
          passed: false,
          error: tc.requiredCodeCheck.message,
          errorCode: null,
          executionMs: run.executionMs,
        };
      }
    }

    const normExpected = normalizeOutput(tc.expectedOutput);
    const normActual = normalizeOutput(run.stdout);
    const passed = normActual === normExpected;

    return {
      id: tc.id,
      label: tc.label,
      stdin: tc.stdin ?? '',
      expectedOutput: tc.expectedOutput,
      actualOutput: run.stdout,
      passed,
      error: null,
      errorCode: null,
      executionMs: run.executionMs,
    };
  });

  const passedCount = results.filter((r) => r.passed).length;
  return {
    allPassed: passedCount === results.length && results.length > 0,
    passedCount,
    totalCount: results.length,
    results,
  };
}
