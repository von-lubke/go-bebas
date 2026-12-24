export type GoErrorCode =
  | 'UNCLOSED_LITERAL'
  | 'SYNTAX_UNEXPECTED'
  | 'MISSING_MAIN'
  | 'MISSING_IMPORT'
  | 'UNDEFINED_IDENT'
  | 'CONST_ASSIGN'
  | 'EXECUTION_LIMIT'
  | 'DIVIDE_BY_ZERO'
  | 'DEADLOCK'
  | 'TYPE_MISMATCH'
  | 'RUNTIME_ERROR';

export interface GoDiagnosticMeta {
  pkg?: string;
  ident?: string;
  line?: number;
}

export class GoSyntaxError extends Error {
  line: number;
  col: number;
  code: GoErrorCode;
  meta?: GoDiagnosticMeta;

  constructor(
    message: string,
    line: number,
    col: number,
    code: GoErrorCode = 'SYNTAX_UNEXPECTED',
    meta?: GoDiagnosticMeta,
  ) {
    super(`Baris ${line}: ${message}`);
    this.name = 'GoSyntaxError';
    this.line = line;
    this.col = col;
    this.code = code;
    this.meta = meta;
  }
}

export class GoRuntimeError extends Error {
  line?: number;
  code: GoErrorCode;
  meta?: GoDiagnosticMeta;

  constructor(
    message: string,
    line?: number,
    code: GoErrorCode = 'RUNTIME_ERROR',
    meta?: GoDiagnosticMeta,
  ) {
    super(line ? `Baris ${line}: ${message}` : message);
    this.name = 'GoRuntimeError';
    this.line = line;
    this.code = code;
    this.meta = meta;
  }
}
