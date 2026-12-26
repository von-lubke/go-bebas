export type TokenType =
  | 'EOF'
  | 'IDENT'
  | 'INT'
  | 'FLOAT'
  | 'STRING'
  | 'RUNE'
  // Keywords
  | 'PACKAGE'
  | 'IMPORT'
  | 'FUNC'
  | 'VAR'
  | 'CONST'
  | 'TYPE'
  | 'STRUCT'
  | 'INTERFACE'
  | 'MAP'
  | 'CHAN'
  | 'IF'
  | 'ELSE'
  | 'FOR'
  | 'RANGE'
  | 'SWITCH'
  | 'CASE'
  | 'DEFAULT'
  | 'RETURN'
  | 'BREAK'
  | 'CONTINUE'
  | 'DEFER'
  | 'GO'
  | 'SELECT'
  | 'FALLTHROUGH'
  // Operators & Punctuation
  | 'PLUS'
  | 'MINUS'
  | 'STAR'
  | 'SLASH'
  | 'PERCENT'
  | 'AMP'
  | 'PIPE'
  | 'CARET'
  | 'SHL'
  | 'SHR'
  | 'PLUS_ASSIGN'
  | 'MINUS_ASSIGN'
  | 'STAR_ASSIGN'
  | 'SLASH_ASSIGN'
  | 'PERCENT_ASSIGN'
  | 'INC'
  | 'DEC'
  | 'AND'
  | 'OR'
  | 'ARROW'
  | 'EQ'
  | 'NEQ'
  | 'LT'
  | 'LTE'
  | 'GT'
  | 'GTE'
  | 'ASSIGN'
  | 'DEFINE'
  | 'NOT'
  | 'ELLIPSIS'
  | 'LPAREN'
  | 'RPAREN'
  | 'LBRACK'
  | 'RBRACK'
  | 'LBRACE'
  | 'RBRACE'
  | 'COMMA'
  | 'DOT'
  | 'SEMI'
  | 'COLON';

export interface Token {
  type: TokenType;
  value: string;
  line: number;
  col: number;
}

export const KEYWORDS: Record<string, TokenType> = {
  package: 'PACKAGE',
  import: 'IMPORT',
  func: 'FUNC',
  var: 'VAR',
  const: 'CONST',
  type: 'TYPE',
  struct: 'STRUCT',
  interface: 'INTERFACE',
  map: 'MAP',
  chan: 'CHAN',
  if: 'IF',
  else: 'ELSE',
  for: 'FOR',
  range: 'RANGE',
  switch: 'SWITCH',
  case: 'CASE',
  default: 'DEFAULT',
  return: 'RETURN',
  break: 'BREAK',
  continue: 'CONTINUE',
  defer: 'DEFER',
  go: 'GO',
  select: 'SELECT',
  fallthrough: 'FALLTHROUGH',
};

// AST Types
export interface ProgramNode {
  kind: 'Program';
  packageName: string;
  imports: { alias?: string; path: string; line: number }[];
  declarations: DeclNode[];
}

export type DeclNode =
  | FuncDeclNode
  | TypeDeclNode
  | VarDeclNode
  | ConstDeclNode;

export interface ParamSpec {
  name: string;
  type: TypeExpr;
  variadic?: boolean;
}

export interface FuncDeclNode {
  kind: 'FuncDecl';
  receiver?: { name: string; type: TypeExpr };
  name: string;
  params: ParamSpec[];
  returns: ParamSpec[];
  body: BlockStmt;
  line: number;
}

export interface StructFieldSpec {
  name: string;
  type: TypeExpr;
  embedded?: boolean;
  tag?: string;
}

export interface InterfaceMethodSpec {
  name: string;
  params: ParamSpec[];
  returns: ParamSpec[];
}

export interface TypeDeclNode {
  kind: 'TypeDecl';
  name: string;
  typeExpr: TypeExpr;
  line: number;
}

export interface VarDeclNode {
  kind: 'VarDecl';
  names: string[];
  typeExpr?: TypeExpr;
  values: Expr[];
  line: number;
}

export interface ConstDeclNode {
  kind: 'ConstDecl';
  names: string[];
  typeExpr?: TypeExpr;
  values: Expr[];
  line: number;
}

export type TypeExpr =
  | { kind: 'IdentType'; name: string; pkg?: string }
  | { kind: 'SliceType'; elem: TypeExpr }
  | { kind: 'ArrayType'; length: Expr | null; elem: TypeExpr }
  | { kind: 'MapType'; key: TypeExpr; value: TypeExpr }
  | { kind: 'PointerType'; elem: TypeExpr }
  | { kind: 'ChanType'; elem: TypeExpr }
  | { kind: 'StructType'; fields: StructFieldSpec[] }
  | { kind: 'InterfaceType'; methods: InterfaceMethodSpec[] }
  | { kind: 'FuncType'; params: ParamSpec[]; returns: ParamSpec[] };

export interface BlockStmt {
  kind: 'BlockStmt';
  stmts: Stmt[];
  line: number;
}

export type Stmt =
  | BlockStmt
  | VarDeclNode
  | ConstDeclNode
  | TypeDeclNode
  | ExprStmt
  | AssignStmt
  | IncDecStmt
  | ReturnStmt
  | IfStmt
  | ForStmt
  | RangeStmt
  | SwitchStmt
  | SelectStmt
  | BranchStmt
  | DeferStmt
  | GoStmt
  | SendStmt;

export interface ExprStmt {
  kind: 'ExprStmt';
  expr: Expr;
  line: number;
}

export interface AssignStmt {
  kind: 'AssignStmt';
  lhs: Expr[];
  op: '=' | ':=' | '+=' | '-=' | '*=' | '/=' | '%=';
  rhs: Expr[];
  line: number;
}

export interface IncDecStmt {
  kind: 'IncDecStmt';
  expr: Expr;
  op: '++' | '--';
  line: number;
}

export interface ReturnStmt {
  kind: 'ReturnStmt';
  values: Expr[];
  line: number;
}

export interface IfStmt {
  kind: 'IfStmt';
  init?: Stmt;
  cond: Expr;
  body: BlockStmt;
  elseBranch?: BlockStmt | IfStmt;
  line: number;
}

export interface ForStmt {
  kind: 'ForStmt';
  init?: Stmt;
  cond?: Expr;
  post?: Stmt;
  body: BlockStmt;
  line: number;
}

export interface RangeStmt {
  kind: 'RangeStmt';
  key?: Expr;
  value?: Expr;
  define: boolean;
  iterable: Expr;
  body: BlockStmt;
  line: number;
}

export interface SwitchCaseClause {
  exprs: Expr[] | null; // null => default
  body: Stmt[];
  line: number;
}

export interface SwitchStmt {
  kind: 'SwitchStmt';
  init?: Stmt;
  tag?: Expr;
  cases: SwitchCaseClause[];
  line: number;
}

export interface SelectCaseClause {
  comm: SendStmt | AssignStmt | ExprStmt | null; // null => default
  body: Stmt[];
  line: number;
}

export interface SelectStmt {
  kind: 'SelectStmt';
  cases: SelectCaseClause[];
  line: number;
}

export interface BranchStmt {
  kind: 'BranchStmt';
  keyword: 'break' | 'continue';
  line: number;
}

export interface DeferStmt {
  kind: 'DeferStmt';
  call: CallExpr;
  line: number;
}

export interface GoStmt {
  kind: 'GoStmt';
  call: CallExpr;
  line: number;
}

export interface SendStmt {
  kind: 'SendStmt';
  chan: Expr;
  value: Expr;
  line: number;
}

export type Expr =
  | IdentExpr
  | IntLitExpr
  | FloatLitExpr
  | StringLitExpr
  | RuneLitExpr
  | UnaryExpr
  | BinaryExpr
  | CallExpr
  | SelectorExpr
  | IndexExpr
  | SliceExpr
  | CompositeLitExpr
  | FuncLitExpr
  | TypeAssertExpr
  | TypeArgExpr;

export interface IdentExpr {
  kind: 'IdentExpr';
  name: string;
  line: number;
}

export interface IntLitExpr {
  kind: 'IntLitExpr';
  value: number;
  line: number;
}

export interface FloatLitExpr {
  kind: 'FloatLitExpr';
  value: number;
  line: number;
}

export interface StringLitExpr {
  kind: 'StringLitExpr';
  value: string;
  line: number;
}

export interface RuneLitExpr {
  kind: 'RuneLitExpr';
  value: number;
  line: number;
}

export interface UnaryExpr {
  kind: 'UnaryExpr';
  op: '+' | '-' | '!' | '&' | '*' | '<-';
  expr: Expr;
  line: number;
}

export interface BinaryExpr {
  kind: 'BinaryExpr';
  op: string;
  left: Expr;
  right: Expr;
  line: number;
}

export interface CallExpr {
  kind: 'CallExpr';
  callee: Expr;
  args: Expr[];
  spread?: boolean;
  line: number;
}

export interface SelectorExpr {
  kind: 'SelectorExpr';
  object: Expr;
  field: string;
  line: number;
}

export interface IndexExpr {
  kind: 'IndexExpr';
  object: Expr;
  index: Expr;
  line: number;
}

export interface SliceExpr {
  kind: 'SliceExpr';
  object: Expr;
  low?: Expr;
  high?: Expr;
  line: number;
}

export interface CompositeElement {
  key?: Expr;
  value: Expr;
}

export interface CompositeLitExpr {
  kind: 'CompositeLitExpr';
  typeExpr: TypeExpr;
  elements: CompositeElement[];
  line: number;
}

export interface FuncLitExpr {
  kind: 'FuncLitExpr';
  params: ParamSpec[];
  returns: ParamSpec[];
  body: BlockStmt;
  line: number;
}

export interface TypeAssertExpr {
  kind: 'TypeAssertExpr';
  expr: Expr;
  typeExpr: TypeExpr;
  line: number;
}

export interface TypeArgExpr {
  kind: 'TypeArgExpr';
  typeExpr: TypeExpr;
  line: number;
}
