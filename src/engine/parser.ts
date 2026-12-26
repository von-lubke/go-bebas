import { GoSyntaxError, tokenizeGo } from './lexer';
import {
  BlockStmt,
  CallExpr,
  CompositeElement,
  ConstDeclNode,
  DeclNode,
  Expr,
  FuncDeclNode,
  IfStmt,
  InterfaceMethodSpec,
  ParamSpec,
  ProgramNode,
  SelectCaseClause,
  Stmt,
  StructFieldSpec,
  SwitchCaseClause,
  Token,
  TokenType,
  TypeDeclNode,
  TypeExpr,
  VarDeclNode,
} from './tokens';

const BUILTIN_TYPES = new Set([
  'int', 'int8', 'int16', 'int32', 'int64',
  'uint', 'uint8', 'uint16', 'uint32', 'uint64',
  'float32', 'float64', 'string', 'bool', 'byte', 'rune', 'error', 'any',
]);

class GoParser {
  private tokens: Token[];
  private pos = 0;
  private allowCompositeLit = true;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private cur(): Token {
    return this.tokens[this.pos] || this.tokens[this.tokens.length - 1];
  }

  private peek(offset = 1): Token {
    return this.tokens[this.pos + offset] || this.tokens[this.tokens.length - 1];
  }

  private check(type: TokenType): boolean {
    return this.cur().type === type;
  }

  private match(...types: TokenType[]): Token | null {
    if (types.includes(this.cur().type)) {
      const tok = this.cur();
      this.pos++;
      return tok;
    }
    return null;
  }

  private expect(type: TokenType, msg?: string): Token {
    if (this.cur().type === type) {
      const tok = this.cur();
      this.pos++;
      return tok;
    }
    throw new GoSyntaxError(
      msg || `Diharapkan '${type}', tetapi ditemukan '${this.cur().value || this.cur().type}'`,
      this.cur().line,
      this.cur().col
    );
  }

  private skipSemis(): void {
    while (this.check('SEMI')) {
      this.pos++;
    }
  }

  public parseProgram(): ProgramNode {
    this.skipSemis();
    let packageName = 'main';
    if (this.match('PACKAGE')) {
      packageName = this.expect('IDENT', 'Nama package diharapkan setelah kata kunci package').value;
      this.skipSemis();
    }

    const imports: { alias?: string; path: string; line: number }[] = [];
    while (this.check('IMPORT')) {
      const impTok = this.expect('IMPORT');
      if (this.match('LPAREN')) {
        this.skipSemis();
        while (!this.check('RPAREN') && !this.check('EOF')) {
          let alias: string | undefined;
          if (this.check('IDENT') || this.check('DOT')) {
            alias = this.cur().value;
            this.pos++;
          }
          const p = this.expect('STRING', 'Path import harus berupa string dalam tanda kutip');
          imports.push({ alias, path: p.value, line: p.line });
          this.skipSemis();
        }
        this.expect('RPAREN', 'Diharapkan ) untuk menutup blok import');
      } else {
        let alias: string | undefined;
        if (this.check('IDENT') || this.check('DOT')) {
          alias = this.cur().value;
          this.pos++;
        }
        const p = this.expect('STRING', 'Path import harus berupa string dalam tanda kutip');
        imports.push({ alias, path: p.value, line: impTok.line });
      }
      this.skipSemis();
    }

    const declarations: DeclNode[] = [];
    while (!this.check('EOF')) {
      this.skipSemis();
      if (this.check('EOF')) break;
      if (this.check('FUNC')) {
        declarations.push(this.parseFuncDecl());
      } else if (this.check('TYPE')) {
        declarations.push(...this.parseTypeDeclList());
      } else if (this.check('VAR')) {
        declarations.push(...this.parseVarDeclList());
      } else if (this.check('CONST')) {
        declarations.push(...this.parseConstDeclList());
      } else {
        throw new GoSyntaxError(
          `Deklarasi tidak dikenali '${this.cur().value}'. Di tingkat atas file Go hanya boleh ada package, import, func, type, var, atau const.`,
          this.cur().line,
          this.cur().col
        );
      }
      this.skipSemis();
    }

    return { kind: 'Program', packageName, imports, declarations };
  }

  private parseFuncDecl(): FuncDeclNode {
    const start = this.expect('FUNC');
    let receiver: { name: string; type: TypeExpr } | undefined;

    if (this.check('LPAREN')) {
      const recvParams = this.parseParamList();
      if (recvParams.length !== 1) {
        throw new GoSyntaxError('Receiver method harus memiliki tepat satu parameter', start.line, start.col);
      }
      receiver = { name: recvParams[0].name, type: recvParams[0].type };
    }

    const name = this.expect('IDENT', 'Nama fungsi diharapkan setelah func').value;
    const params = this.parseParamList();
    const returns = this.parseReturnList();
    const body = this.parseBlock();

    return { kind: 'FuncDecl', receiver, name, params, returns, body, line: start.line };
  }

  private parseParamList(): ParamSpec[] {
    this.expect('LPAREN', 'Diharapkan ( untuk daftar parameter');
    const params: ParamSpec[] = [];
    if (this.match('RPAREN')) return params;

    // Parse comma-separated parameter groups: (a, b int, c ...string) or (int, string)
    const rawItems: { first: string | null; type?: TypeExpr; variadic?: boolean }[] = [];

    while (!this.check('RPAREN') && !this.check('EOF')) {
      const savedPos = this.pos;

      // Case 1: "...Type" (unnamed variadic)
      if (this.match('ELLIPSIS')) {
        const t = this.parseType();
        rawItems.push({ first: null, type: t, variadic: true });
      } else if (this.check('IDENT') && (this.peek().type === 'COMMA' || this.peek().type === 'RPAREN')) {
        // Could be an identifier name sharing the next type, OR an unnamed single-ident type (e.g., (int, error))
        const ident = this.cur().value;
        this.pos++;
        rawItems.push({ first: ident });
      } else if (this.check('IDENT') && !this.isTypeStartOnly(this.cur())) {
        // Check if this IDENT is a parameter name followed by a type (or ...type)
        const nameTok = this.cur();
        this.pos++;
        if (this.match('ELLIPSIS')) {
          const t = this.parseType();
          rawItems.push({ first: nameTok.value, type: t, variadic: true });
        } else if (this.canStartType()) {
          const t = this.parseType();
          rawItems.push({ first: nameTok.value, type: t });
        } else {
          // Backtrack and parse as unnamed type (e.g. pkg.Type)
          this.pos = savedPos;
          const t = this.parseType();
          rawItems.push({ first: null, type: t });
        }
      } else {
        const t = this.parseType();
        rawItems.push({ first: null, type: t });
      }

      if (!this.match('COMMA')) {
        break;
      }
      if (this.check('RPAREN')) break;
    }

    this.expect('RPAREN', 'Diharapkan ) untuk menutup daftar parameter');

    // Determine whether unnamed items are types or names sharing a later type
    const hasAnyNamedWithType = rawItems.some((item) => item.first !== null && item.type !== undefined);
    if (hasAnyNamedWithType) {
      // Back-propagate types to preceding bare idents
      let pendingNames: string[] = [];
      for (const item of rawItems) {
        if (item.type) {
          for (const n of pendingNames) {
            params.push({ name: n, type: item.type, variadic: false });
          }
          pendingNames = [];
          params.push({ name: item.first || '', type: item.type, variadic: item.variadic });
        } else if (item.first !== null) {
          pendingNames.push(item.first);
        }
      }
      for (const n of pendingNames) {
        params.push({ name: '', type: { kind: 'IdentType', name: n } });
      }
    } else {
      for (const item of rawItems) {
        if (item.type) {
          params.push({ name: item.first || '', type: item.type, variadic: item.variadic });
        } else if (item.first !== null) {
          params.push({ name: '', type: { kind: 'IdentType', name: item.first } });
        }
      }
    }

    return params;
  }

  private isTypeStartOnly(tok: Token): boolean {
    return BUILTIN_TYPES.has(tok.value) && this.peek().type === 'DOT';
  }

  private parseReturnList(): ParamSpec[] {
    if (this.check('LBRACE') || this.check('SEMI') || this.check('EOF')) {
      return [];
    }
    if (this.check('LPAREN')) {
      return this.parseParamList();
    }
    if (this.canStartType()) {
      const t = this.parseType();
      return [{ name: '', type: t }];
    }
    return [];
  }

  private canStartType(): boolean {
    const t = this.cur().type;
    return (
      t === 'IDENT' ||
      t === 'LBRACK' ||
      t === 'MAP' ||
      t === 'STAR' ||
      t === 'STRUCT' ||
      t === 'INTERFACE' ||
      t === 'CHAN' ||
      t === 'FUNC' ||
      t === 'ARROW'
    );
  }

  private parseType(): TypeExpr {
    if (this.match('STAR')) {
      return { kind: 'PointerType', elem: this.parseType() };
    }
    if (this.match('LBRACK')) {
      if (this.match('RBRACK')) {
        return { kind: 'SliceType', elem: this.parseType() };
      }
      if (this.match('ELLIPSIS')) {
        this.expect('RBRACK', 'Diharapkan ] setelah ... pada tipe array');
        return { kind: 'ArrayType', length: null, elem: this.parseType() };
      }
      const length = this.parseExpr();
      this.expect('RBRACK', 'Diharapkan ] pada tipe array');
      return { kind: 'ArrayType', length, elem: this.parseType() };
    }
    if (this.match('MAP')) {
      this.expect('LBRACK', 'Diharapkan [ setelah map');
      const key = this.parseType();
      this.expect('RBRACK', 'Diharapkan ] setelah tipe key map');
      const value = this.parseType();
      return { kind: 'MapType', key, value };
    }
    if (this.match('CHAN')) {
      this.match('ARROW'); // optional chan<-
      return { kind: 'ChanType', elem: this.parseType() };
    }
    if (this.match('ARROW')) {
      this.expect('CHAN', 'Diharapkan chan setelah <-');
      return { kind: 'ChanType', elem: this.parseType() };
    }
    if (this.match('STRUCT')) {
      this.expect('LBRACE', 'Diharapkan { setelah struct');
      this.skipSemis();
      const fields: StructFieldSpec[] = [];
      while (!this.check('RBRACE') && !this.check('EOF')) {
        const names: string[] = [];
        if (this.check('IDENT') && (this.peek().type === 'SEMI' || this.peek().type === 'RBRACE')) {
          // Embedded field
          const embedName = this.expect('IDENT').value;
          fields.push({ name: embedName, type: { kind: 'IdentType', name: embedName }, embedded: true });
        } else {
          names.push(this.expect('IDENT', 'Nama field struct diharapkan').value);
          while (this.match('COMMA')) {
            names.push(this.expect('IDENT', 'Nama field struct diharapkan setelah koma').value);
          }
          const fieldType = this.parseType();
          // Optional struct tag string (e.g. `json:"nama,omitempty"`)
          let tag: string | undefined;
          if (this.check('STRING')) {
            tag = this.cur().value;
            this.pos++;
          }
          for (const n of names) {
            fields.push({ name: n, type: fieldType, tag });
          }
        }
        this.skipSemis();
      }
      this.expect('RBRACE', 'Diharapkan } untuk menutup struct');
      return { kind: 'StructType', fields };
    }
    if (this.match('INTERFACE')) {
      this.expect('LBRACE', 'Diharapkan { setelah interface');
      this.skipSemis();
      const methods: InterfaceMethodSpec[] = [];
      while (!this.check('RBRACE') && !this.check('EOF')) {
        const mName = this.expect('IDENT', 'Nama method interface diharapkan').value;
        const params = this.parseParamList();
        const returns = this.parseReturnList();
        methods.push({ name: mName, params, returns });
        this.skipSemis();
      }
      this.expect('RBRACE', 'Diharapkan } untuk menutup interface');
      return { kind: 'InterfaceType', methods };
    }
    if (this.match('FUNC')) {
      const params = this.parseParamList();
      const returns = this.parseReturnList();
      return { kind: 'FuncType', params, returns };
    }
    const id = this.expect('IDENT', `Tipe data diharapkan, tetapi ditemukan '${this.cur().value}'`);
    if (this.match('DOT')) {
      const sub = this.expect('IDENT', 'Nama tipe diharapkan setelah titik');
      return { kind: 'IdentType', pkg: id.value, name: sub.value };
    }
    return { kind: 'IdentType', name: id.value };
  }

  private parseTypeDeclList(): TypeDeclNode[] {
    const start = this.expect('TYPE');
    const decls: TypeDeclNode[] = [];
    if (this.match('LPAREN')) {
      this.skipSemis();
      while (!this.check('RPAREN') && !this.check('EOF')) {
        const name = this.expect('IDENT', 'Nama tipe diharapkan').value;
        this.match('ASSIGN'); // optional type alias
        const typeExpr = this.parseType();
        decls.push({ kind: 'TypeDecl', name, typeExpr, line: start.line });
        this.skipSemis();
      }
      this.expect('RPAREN', 'Diharapkan ) untuk menutup deklarasi type');
    } else {
      const name = this.expect('IDENT', 'Nama tipe diharapkan').value;
      this.match('ASSIGN');
      const typeExpr = this.parseType();
      decls.push({ kind: 'TypeDecl', name, typeExpr, line: start.line });
    }
    return decls;
  }

  private parseVarDeclList(): VarDeclNode[] {
    this.expect('VAR');
    const decls: VarDeclNode[] = [];
    if (this.match('LPAREN')) {
      this.skipSemis();
      while (!this.check('RPAREN') && !this.check('EOF')) {
        decls.push(this.parseSingleVarSpec());
        this.skipSemis();
      }
      this.expect('RPAREN', 'Diharapkan ) untuk menutup blok var');
    } else {
      decls.push(this.parseSingleVarSpec());
    }
    return decls;
  }

  private parseSingleVarSpec(): VarDeclNode {
    const startLine = this.cur().line;
    const names = [this.expect('IDENT', 'Nama variabel diharapkan').value];
    while (this.match('COMMA')) {
      names.push(this.expect('IDENT', 'Nama variabel diharapkan setelah koma').value);
    }
    let typeExpr: TypeExpr | undefined;
    let values: Expr[] = [];
    if (!this.check('ASSIGN') && !this.check('SEMI') && !this.check('RPAREN') && !this.check('EOF')) {
      typeExpr = this.parseType();
    }
    if (this.match('ASSIGN')) {
      values = this.parseExprList();
    }
    return { kind: 'VarDecl', names, typeExpr, values, line: startLine };
  }

  private parseConstDeclList(): ConstDeclNode[] {
    this.expect('CONST');
    const decls: ConstDeclNode[] = [];
    if (this.match('LPAREN')) {
      this.skipSemis();
      let prevValues: Expr[] = [];
      let prevType: TypeExpr | undefined;
      while (!this.check('RPAREN') && !this.check('EOF')) {
        const spec = this.parseSingleConstSpec();
        if (spec.values.length === 0 && prevValues.length > 0) {
          spec.values = prevValues;
          if (!spec.typeExpr) spec.typeExpr = prevType;
        } else {
          prevValues = spec.values;
          prevType = spec.typeExpr;
        }
        decls.push(spec);
        this.skipSemis();
      }
      this.expect('RPAREN', 'Diharapkan ) untuk menutup blok const');
    } else {
      decls.push(this.parseSingleConstSpec());
    }
    return decls;
  }

  private parseSingleConstSpec(): ConstDeclNode {
    const startLine = this.cur().line;
    const names = [this.expect('IDENT', 'Nama konstanta diharapkan').value];
    while (this.match('COMMA')) {
      names.push(this.expect('IDENT', 'Nama konstanta diharapkan setelah koma').value);
    }
    let typeExpr: TypeExpr | undefined;
    let values: Expr[] = [];
    if (!this.check('ASSIGN') && !this.check('SEMI') && !this.check('RPAREN') && !this.check('EOF')) {
      typeExpr = this.parseType();
    }
    if (this.match('ASSIGN')) {
      values = this.parseExprList();
    }
    return { kind: 'ConstDecl', names, typeExpr, values, line: startLine };
  }

  private parseBlock(): BlockStmt {
    const start = this.expect('LBRACE', 'Diharapkan { untuk memulai blok kode');
    this.skipSemis();
    const stmts: Stmt[] = [];
    while (!this.check('RBRACE') && !this.check('EOF')) {
      stmts.push(...this.parseStmtList());
      this.skipSemis();
    }
    this.expect('RBRACE', 'Diharapkan } untuk menutup blok kode');
    return { kind: 'BlockStmt', stmts, line: start.line };
  }

  private parseStmtList(): Stmt[] {
    if (this.check('VAR')) return this.parseVarDeclList();
    if (this.check('CONST')) return this.parseConstDeclList();
    if (this.check('TYPE')) return this.parseTypeDeclList();
    return [this.parseStmt()];
  }

  private parseStmt(): Stmt {
    const tok = this.cur();

    if (this.check('LBRACE')) {
      return this.parseBlock();
    }
    if (this.check('IF')) {
      return this.parseIfStmt();
    }
    if (this.check('FOR')) {
      return this.parseForStmt();
    }
    if (this.check('SWITCH')) {
      return this.parseSwitchStmt();
    }
    if (this.check('SELECT')) {
      return this.parseSelectStmt();
    }
    if (this.match('RETURN')) {
      const values: Expr[] = [];
      if (!this.check('SEMI') && !this.check('RBRACE') && !this.check('EOF')) {
        values.push(...this.parseExprList());
      }
      return { kind: 'ReturnStmt', values, line: tok.line };
    }
    if (this.match('BREAK')) {
      return { kind: 'BranchStmt', keyword: 'break', line: tok.line };
    }
    if (this.match('CONTINUE')) {
      return { kind: 'BranchStmt', keyword: 'continue', line: tok.line };
    }
    if (this.match('DEFER')) {
      const expr = this.parseExpr();
      if (expr.kind !== 'CallExpr') {
        throw new GoSyntaxError('Ekspresi setelah defer harus berupa pemanggilan fungsi', tok.line, tok.col);
      }
      return { kind: 'DeferStmt', call: expr, line: tok.line };
    }
    if (this.match('GO')) {
      const expr = this.parseExpr();
      if (expr.kind !== 'CallExpr') {
        throw new GoSyntaxError('Ekspresi setelah go harus berupa pemanggilan fungsi', tok.line, tok.col);
      }
      return { kind: 'GoStmt', call: expr, line: tok.line };
    }

    return this.parseSimpleStmt();
  }

  private parseSimpleStmt(): Stmt {
    const startLine = this.cur().line;
    const lhs = this.parseExprList();

    // Channel send: ch <- value
    if (lhs.length === 1 && this.match('ARROW')) {
      const value = this.parseExpr();
      return { kind: 'SendStmt', chan: lhs[0], value, line: startLine };
    }

    // Inc / Dec
    if (lhs.length === 1 && (this.check('INC') || this.check('DEC'))) {
      const op = this.cur().value as '++' | '--';
      this.pos++;
      return { kind: 'IncDecStmt', expr: lhs[0], op, line: startLine };
    }

    // Assignment or short variable declaration
    if (
      this.check('ASSIGN') ||
      this.check('DEFINE') ||
      this.check('PLUS_ASSIGN') ||
      this.check('MINUS_ASSIGN') ||
      this.check('STAR_ASSIGN') ||
      this.check('SLASH_ASSIGN') ||
      this.check('PERCENT_ASSIGN')
    ) {
      const op = this.cur().value as '=' | ':=' | '+=' | '-=' | '*=' | '/=' | '%=';
      this.pos++;
      const rhs = this.parseExprList();
      return { kind: 'AssignStmt', lhs, op, rhs, line: startLine };
    }

    if (lhs.length !== 1) {
      throw new GoSyntaxError('Daftar ekspresi tanpa assignment tidak valid', startLine, this.cur().col);
    }

    return { kind: 'ExprStmt', expr: lhs[0], line: startLine };
  }

  private parseIfStmt(): IfStmt {
    const start = this.expect('IF');
    const prevAllow = this.allowCompositeLit;
    this.allowCompositeLit = false;

    let init: Stmt | undefined;
    let cond: Expr;

    const first = this.parseSimpleStmt();
    if (this.match('SEMI')) {
      init = first;
      cond = this.parseExpr();
    } else if (first.kind === 'ExprStmt') {
      cond = first.expr;
    } else {
      throw new GoSyntaxError('Kondisi if tidak valid', start.line, start.col);
    }

    this.allowCompositeLit = prevAllow;
    const body = this.parseBlock();

    let elseBranch: BlockStmt | IfStmt | undefined;
    if (this.match('ELSE')) {
      if (this.check('IF')) {
        elseBranch = this.parseIfStmt();
      } else {
        elseBranch = this.parseBlock();
      }
    }

    return { kind: 'IfStmt', init, cond, body, elseBranch, line: start.line };
  }

  private parseForStmt(): Stmt {
    const start = this.expect('FOR');
    const prevAllow = this.allowCompositeLit;
    this.allowCompositeLit = false;

    // Infinite loop: for { ... }
    if (this.check('LBRACE')) {
      this.allowCompositeLit = prevAllow;
      const body = this.parseBlock();
      return { kind: 'ForStmt', body, line: start.line };
    }

    // Bare range: for range expr { ... }
    if (this.match('RANGE')) {
      const iterable = this.parseExpr();
      this.allowCompositeLit = prevAllow;
      const body = this.parseBlock();
      return { kind: 'RangeStmt', define: false, iterable, body, line: start.line };
    }

    // Check for range clause: for k, v := range x  OR  for k := range x  OR  for k, v = range x
    const saved = this.pos;
    let isRange = false;
    let keyExpr: Expr | undefined;
    let valExpr: Expr | undefined;
    let define = false;

    if (!this.check('SEMI')) {
      try {
        const lhs = this.parseExprList();
        if (this.check('DEFINE') || this.check('ASSIGN')) {
          const opTok = this.cur();
          if (this.peek().type === 'RANGE') {
            this.pos += 2; // consume := / = and range
            isRange = true;
            keyExpr = lhs[0];
            valExpr = lhs[1];
            define = opTok.type === 'DEFINE';
          }
        }
      } catch {
        isRange = false;
      }
    }

    if (isRange) {
      const iterable = this.parseExpr();
      this.allowCompositeLit = prevAllow;
      const body = this.parseBlock();
      return {
        kind: 'RangeStmt',
        key: keyExpr,
        value: valExpr,
        define,
        iterable,
        body,
        line: start.line,
      };
    }

    // Restore and parse regular for (while-style or 3-clause)
    this.pos = saved;

    let init: Stmt | undefined;
    let cond: Expr | undefined;
    let post: Stmt | undefined;

    if (this.match('SEMI')) {
      // for ; cond ; post
      if (!this.check('SEMI')) {
        cond = this.parseExpr();
      }
      this.expect('SEMI', 'Diharapkan ; dalam perulangan for');
      if (!this.check('LBRACE')) {
        post = this.parseSimpleStmt();
      }
    } else {
      const first = this.parseSimpleStmt();
      if (this.match('SEMI')) {
        init = first;
        if (!this.check('SEMI')) {
          cond = this.parseExpr();
        }
        this.expect('SEMI', 'Diharapkan ; kedua dalam perulangan for');
        if (!this.check('LBRACE')) {
          post = this.parseSimpleStmt();
        }
      } else if (first.kind === 'ExprStmt') {
        cond = first.expr;
      } else {
        throw new GoSyntaxError('Kondisi perulangan for tidak valid', start.line, start.col);
      }
    }

    this.allowCompositeLit = prevAllow;
    const body = this.parseBlock();
    return { kind: 'ForStmt', init, cond, post, body, line: start.line };
  }

  private parseSwitchStmt(): Stmt {
    const start = this.expect('SWITCH');
    const prevAllow = this.allowCompositeLit;
    this.allowCompositeLit = false;

    let init: Stmt | undefined;
    let tag: Expr | undefined;

    if (!this.check('LBRACE')) {
      const first = this.parseSimpleStmt();
      if (this.match('SEMI')) {
        init = first;
        if (!this.check('LBRACE')) {
          tag = this.parseExpr();
        }
      } else if (first.kind === 'ExprStmt') {
        tag = first.expr;
      } else {
        throw new GoSyntaxError('Ekspresi switch tidak valid', start.line, start.col);
      }
    }

    this.allowCompositeLit = prevAllow;
    this.expect('LBRACE', 'Diharapkan { untuk memulai switch');
    this.skipSemis();

    const cases: SwitchCaseClause[] = [];
    while (!this.check('RBRACE') && !this.check('EOF')) {
      const clauseLine = this.cur().line;
      let exprs: Expr[] | null = null;
      if (this.match('CASE')) {
        exprs = this.parseExprList();
        this.expect('COLON', 'Diharapkan : setelah nilai case');
      } else if (this.match('DEFAULT')) {
        exprs = null;
        this.expect('COLON', 'Diharapkan : setelah default');
      } else {
        throw new GoSyntaxError("Diharapkan 'case' atau 'default' di dalam switch", this.cur().line, this.cur().col);
      }
      this.skipSemis();
      const body: Stmt[] = [];
      while (!this.check('CASE') && !this.check('DEFAULT') && !this.check('RBRACE') && !this.check('EOF')) {
        body.push(...this.parseStmtList());
        this.skipSemis();
      }
      cases.push({ exprs, body, line: clauseLine });
    }

    this.expect('RBRACE', 'Diharapkan } untuk menutup switch');
    return { kind: 'SwitchStmt', init, tag, cases, line: start.line };
  }

  private parseSelectStmt(): Stmt {
    const start = this.expect('SELECT');
    this.expect('LBRACE', 'Diharapkan { untuk memulai select');
    this.skipSemis();

    const cases: SelectCaseClause[] = [];
    while (!this.check('RBRACE') && !this.check('EOF')) {
      const clauseLine = this.cur().line;
      let comm: SelectCaseClause['comm'] = null;
      if (this.match('CASE')) {
        const stmt = this.parseSimpleStmt();
        if (stmt.kind !== 'SendStmt' && stmt.kind !== 'AssignStmt' && stmt.kind !== 'ExprStmt') {
          throw new GoSyntaxError(
            'Kasus select harus berupa operasi kirim (ch <- v) atau terima (<-ch)',
            clauseLine,
            this.cur().col,
          );
        }
        comm = stmt;
        this.expect('COLON', 'Diharapkan : setelah kasus select');
      } else if (this.match('DEFAULT')) {
        comm = null;
        this.expect('COLON', 'Diharapkan : setelah default');
      } else {
        throw new GoSyntaxError(
          `Diharapkan 'case' atau 'default' di dalam select, ditemukan '${this.cur().value}'`,
          this.cur().line,
          this.cur().col,
        );
      }
      this.skipSemis();
      const body: Stmt[] = [];
      while (!this.check('CASE') && !this.check('DEFAULT') && !this.check('RBRACE') && !this.check('EOF')) {
        body.push(...this.parseStmtList());
        this.skipSemis();
      }
      cases.push({ comm, body, line: clauseLine });
    }

    this.expect('RBRACE', 'Diharapkan } untuk menutup select');
    return { kind: 'SelectStmt', cases, line: start.line };
  }

  private parseExprList(): Expr[] {
    const exprs = [this.parseExpr()];
    while (this.match('COMMA')) {
      exprs.push(this.parseExpr());
    }
    return exprs;
  }

  private parseExpr(minPrec = 1): Expr {
    let left = this.parseUnary();

    while (true) {
      const prec = this.getBinaryPrecedence(this.cur().type);
      if (prec < minPrec) break;

      const opTok = this.cur();
      this.pos++;
      const right = this.parseExpr(prec + 1);
      left = {
        kind: 'BinaryExpr',
        op: opTok.value,
        left,
        right,
        line: opTok.line,
      };
    }

    return left;
  }

  private getBinaryPrecedence(type: TokenType): number {
    switch (type) {
      case 'OR': return 1;
      case 'AND': return 2;
      case 'EQ':
      case 'NEQ':
      case 'LT':
      case 'LTE':
      case 'GT':
      case 'GTE':
        return 3;
      case 'PLUS':
      case 'MINUS':
      case 'PIPE':
      case 'CARET':
        return 4;
      case 'STAR':
      case 'SLASH':
      case 'PERCENT':
      case 'SHL':
      case 'SHR':
      case 'AMP':
        return 5;
      default:
        return 0;
    }
  }

  private parseUnary(): Expr {
    const tok = this.cur();
    if (
      tok.type === 'PLUS' ||
      tok.type === 'MINUS' ||
      tok.type === 'NOT' ||
      tok.type === 'AMP' ||
      tok.type === 'STAR' ||
      tok.type === 'ARROW'
    ) {
      this.pos++;
      const expr = this.parseUnary();
      return {
        kind: 'UnaryExpr',
        op: tok.value as '+' | '-' | '!' | '&' | '*' | '<-',
        expr,
        line: tok.line,
      };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();

    while (true) {
      if (this.match('DOT')) {
        if (this.match('LPAREN')) {
          const typeExpr = this.parseType();
          this.expect('RPAREN', 'Diharapkan ) pada type assertion');
          expr = { kind: 'TypeAssertExpr', expr, typeExpr, line: expr.line };
        } else {
          const field = this.expect('IDENT', 'Nama field atau method diharapkan setelah titik').value;
          expr = { kind: 'SelectorExpr', object: expr, field, line: expr.line };
        }
      } else if (this.match('LPAREN')) {
        const args: Expr[] = [];
        let spread = false;
        const isMakeCall = expr.kind === 'IdentExpr' && (expr.name === 'make' || expr.name === 'new');
        const prevAllow = this.allowCompositeLit;
        this.allowCompositeLit = true;

        if (!this.check('RPAREN')) {
          if (isMakeCall) {
            const typeLine = this.cur().line;
            const t = this.parseType();
            args.push({ kind: 'TypeArgExpr', typeExpr: t, line: typeLine });
            while (this.match('COMMA')) {
              if (this.check('RPAREN')) break;
              args.push(this.parseExpr());
            }
          } else {
            while (!this.check('RPAREN') && !this.check('EOF')) {
              args.push(this.parseExpr());
              if (this.match('ELLIPSIS')) {
                spread = true;
              }
              if (!this.match('COMMA')) break;
              if (this.check('RPAREN')) break;
            }
          }
        }
        this.allowCompositeLit = prevAllow;
        this.expect('RPAREN', 'Diharapkan ) untuk menutup pemanggilan fungsi');
        expr = { kind: 'CallExpr', callee: expr, args, spread, line: expr.line } as CallExpr;
      } else if (this.match('LBRACK')) {
        const prevAllow = this.allowCompositeLit;
        this.allowCompositeLit = true;
        let low: Expr | undefined;
        let high: Expr | undefined;
        if (this.match('COLON')) {
          if (!this.check('RBRACK')) {
            high = this.parseExpr();
          }
          this.allowCompositeLit = prevAllow;
          this.expect('RBRACK', 'Diharapkan ] untuk menutup slice');
          expr = { kind: 'SliceExpr', object: expr, low, high, line: expr.line };
        } else {
          const first = this.parseExpr();
          if (this.match('COLON')) {
            low = first;
            if (!this.check('RBRACK')) {
              high = this.parseExpr();
            }
            this.allowCompositeLit = prevAllow;
            this.expect('RBRACK', 'Diharapkan ] untuk menutup slice');
            expr = { kind: 'SliceExpr', object: expr, low, high, line: expr.line };
          } else {
            this.allowCompositeLit = prevAllow;
            this.expect('RBRACK', 'Diharapkan ] untuk menutup indeks');
            expr = { kind: 'IndexExpr', object: expr, index: first, line: expr.line };
          }
        }
      } else if (
        this.allowCompositeLit &&
        this.check('LBRACE') &&
        (expr.kind === 'IdentExpr' || expr.kind === 'SelectorExpr')
      ) {
        // Struct composite literal: User{Name: "A"} or pkg.Type{...}
        const typeExpr: TypeExpr =
          expr.kind === 'IdentExpr'
            ? { kind: 'IdentType', name: expr.name }
            : {
                kind: 'IdentType',
                pkg: expr.object.kind === 'IdentExpr' ? expr.object.name : undefined,
                name: expr.field,
              };
        expr = this.parseCompositeLitBody(typeExpr, expr.line);
      } else {
        break;
      }
    }

    return expr;
  }

  private parsePrimary(): Expr {
    const tok = this.cur();

    if (this.match('INT')) {
      return { kind: 'IntLitExpr', value: Number(tok.value), line: tok.line };
    }
    if (this.match('FLOAT')) {
      return { kind: 'FloatLitExpr', value: Number(tok.value), line: tok.line };
    }
    if (this.match('STRING')) {
      return { kind: 'StringLitExpr', value: tok.value, line: tok.line };
    }
    if (this.match('RUNE')) {
      return { kind: 'RuneLitExpr', value: tok.value.codePointAt(0) || 0, line: tok.line };
    }
    if (this.match('LPAREN')) {
      const prevAllow = this.allowCompositeLit;
      this.allowCompositeLit = true;
      const inner = this.parseExpr();
      this.allowCompositeLit = prevAllow;
      this.expect('RPAREN', 'Diharapkan ) untuk menutup tanda kurung');
      return inner;
    }
    if (this.match('FUNC')) {
      const params = this.parseParamList();
      const returns = this.parseReturnList();
      const prevAllow = this.allowCompositeLit;
      this.allowCompositeLit = true;
      const body = this.parseBlock();
      this.allowCompositeLit = prevAllow;
      return { kind: 'FuncLitExpr', params, returns, body, line: tok.line };
    }
    // Slice / Array / Map / Struct composite literal
    if (this.check('LBRACK') || this.check('MAP') || this.check('STRUCT')) {
      const typeExpr = this.parseType();
      if (this.check('LBRACE')) {
        return this.parseCompositeLitBody(typeExpr, tok.line);
      }
      // Type conversion like []byte("hello")
      if (this.match('LPAREN')) {
        const arg = this.parseExpr();
        this.expect('RPAREN', 'Diharapkan ) pada konversi tipe');
        return {
          kind: 'CallExpr',
          callee: { kind: 'TypeArgExpr', typeExpr, line: tok.line },
          args: [arg],
          line: tok.line,
        };
      }
      throw new GoSyntaxError('Diharapkan { untuk literal komposit', this.cur().line, this.cur().col);
    }
    if (this.match('IDENT')) {
      return { kind: 'IdentExpr', name: tok.value, line: tok.line };
    }

    throw new GoSyntaxError(
      `Ekspresi tidak terduga '${tok.value || tok.type}'`,
      tok.line,
      tok.col
    );
  }

  private parseCompositeLitBody(typeExpr: TypeExpr, line: number): Expr {
    this.expect('LBRACE', 'Diharapkan { untuk literal');
    const prevAllow = this.allowCompositeLit;
    this.allowCompositeLit = true;
    const elements: CompositeElement[] = [];

    while (!this.check('RBRACE') && !this.check('EOF')) {
      this.skipSemis();
      if (this.check('RBRACE')) break;

      // Support elided nested composite literal like []User{{Name: "A"}}
      let first: Expr;
      if (this.check('LBRACE')) {
        const elemType: TypeExpr =
          typeExpr.kind === 'SliceType' || typeExpr.kind === 'ArrayType'
            ? typeExpr.elem
            : typeExpr.kind === 'MapType'
              ? typeExpr.value
              : typeExpr;
        first = this.parseCompositeLitBody(elemType, this.cur().line);
      } else {
        first = this.parseExpr();
      }

      if (this.match('COLON')) {
        let value: Expr;
        if (this.check('LBRACE') && typeExpr.kind === 'MapType') {
          value = this.parseCompositeLitBody(typeExpr.value, this.cur().line);
        } else {
          value = this.parseExpr();
        }
        elements.push({ key: first, value });
      } else {
        elements.push({ value: first });
      }

      if (!this.match('COMMA')) {
        this.skipSemis();
        break;
      }
      this.skipSemis();
    }

    this.allowCompositeLit = prevAllow;
    this.expect('RBRACE', 'Diharapkan } untuk menutup literal');
    return { kind: 'CompositeLitExpr', typeExpr, elements, line };
  }
}

export function parseGo(source: string): ProgramNode {
  const tokens = tokenizeGo(source);
  const parser = new GoParser(tokens);
  return parser.parseProgram();
}
