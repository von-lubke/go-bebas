import { KEYWORDS, Token, TokenType } from './tokens';

export class GoSyntaxError extends Error {
  line: number;
  col: number;

  constructor(message: string, line: number, col: number) {
    super(`Baris ${line}: ${message}`);
    this.name = 'GoSyntaxError';
    this.line = line;
    this.col = col;
  }
}

const ASI_TOKENS = new Set<TokenType>([
  'IDENT',
  'INT',
  'FLOAT',
  'STRING',
  'RUNE',
  'BREAK',
  'CONTINUE',
  'FALLTHROUGH',
  'RETURN',
  'INC',
  'DEC',
  'RPAREN',
  'RBRACK',
  'RBRACE',
]);

export function tokenizeGo(source: string): Token[] {
  const tokens: Token[] = [];
  let pos = 0;
  let line = 1;
  let col = 1;
  const len = source.length;

  const peek = (offset = 0) => (pos + offset < len ? source[pos + offset] : '');
  const advance = () => {
    const ch = source[pos++];
    if (ch === '\n') {
      line++;
      col = 1;
    } else {
      col++;
    }
    return ch;
  };

  const pushSemiIfNeeded = (semiLine: number, semiCol: number) => {
    const last = tokens[tokens.length - 1];
    if (last && ASI_TOKENS.has(last.type)) {
      tokens.push({ type: 'SEMI', value: ';', line: semiLine, col: semiCol });
    }
  };

  while (pos < len) {
    const ch = peek();

    // Whitespace
    if (ch === ' ' || ch === '\t' || ch === '\r') {
      advance();
      continue;
    }

    // Newline -> Go Automatic Semicolon Insertion (ASI)
    if (ch === '\n') {
      const semiLine = line;
      const semiCol = col;
      advance();
      pushSemiIfNeeded(semiLine, semiCol);
      continue;
    }

    // Comments
    if (ch === '/' && peek(1) === '/') {
      while (pos < len && peek() !== '\n') {
        advance();
      }
      continue;
    }

    if (ch === '/' && peek(1) === '*') {
      const startLine = line;
      const startCol = col;
      advance();
      advance();
      let sawNewline = false;
      let closed = false;
      while (pos < len) {
        if (peek() === '*' && peek(1) === '/') {
          advance();
          advance();
          closed = true;
          break;
        }
        if (peek() === '\n') {
          sawNewline = true;
        }
        advance();
      }
      if (!closed) {
        throw new GoSyntaxError('Komentar blok /* tidak ditutup dengan */', startLine, startCol);
      }
      if (sawNewline) {
        pushSemiIfNeeded(line, col);
      }
      continue;
    }

    const startLine = line;
    const startCol = col;

    // Interpreted string literal
    if (ch === '"') {
      advance();
      let str = '';
      let closed = false;
      while (pos < len) {
        const c = advance();
        if (c === '"') {
          closed = true;
          break;
        }
        if (c === '\n') {
          throw new GoSyntaxError('String tidak ditutup sebelum akhir baris', startLine, startCol);
        }
        if (c === '\\') {
          if (pos >= len) {
            throw new GoSyntaxError('Escape sequence tidak lengkap', line, col);
          }
          const esc = advance();
          switch (esc) {
            case 'n': str += '\n'; break;
            case 't': str += '\t'; break;
            case 'r': str += '\r'; break;
            case '\\': str += '\\'; break;
            case '"': str += '"'; break;
            case 'a': str += '\x07'; break;
            case 'b': str += '\b'; break;
            case 'f': str += '\f'; break;
            case 'v': str += '\v'; break;
            default: str += esc; break;
          }
        } else {
          str += c;
        }
      }
      if (!closed) {
        throw new GoSyntaxError('String literal tidak ditutup dengan tanda kutip "', startLine, startCol);
      }
      tokens.push({ type: 'STRING', value: str, line: startLine, col: startCol });
      continue;
    }

    // Raw string literal
    if (ch === '`') {
      advance();
      let str = '';
      let closed = false;
      while (pos < len) {
        const c = advance();
        if (c === '`') {
          closed = true;
          break;
        }
        if (c !== '\r') {
          str += c;
        }
      }
      if (!closed) {
        throw new GoSyntaxError('Raw string tidak ditutup dengan backtick `', startLine, startCol);
      }
      tokens.push({ type: 'STRING', value: str, line: startLine, col: startCol });
      continue;
    }

    // Rune literal
    if (ch === "'") {
      advance();
      let val = '';
      if (peek() === '\\') {
        advance();
        const esc = advance();
        switch (esc) {
          case 'n': val = '\n'; break;
          case 't': val = '\t'; break;
          case 'r': val = '\r'; break;
          case '\\': val = '\\'; break;
          case "'": val = "'"; break;
          case '0': val = '\0'; break;
          default: val = esc; break;
        }
      } else if (pos < len) {
        val = advance();
      }
      if (peek() !== "'") {
        throw new GoSyntaxError("Rune literal harus ditutup dengan tanda kutip tunggal '", startLine, startCol);
      }
      advance();
      tokens.push({ type: 'RUNE', value: val, line: startLine, col: startCol });
      continue;
    }

    // Numbers
    if ((ch >= '0' && ch <= '9') || (ch === '.' && peek(1) >= '0' && peek(1) <= '9')) {
      let numStr = '';
      let isFloat = false;
      if (ch === '0' && (peek(1) === 'x' || peek(1) === 'X')) {
        numStr += advance() + advance();
        while (pos < len && /[0-9a-fA-F_]/.test(peek())) {
          const c = advance();
          if (c !== '_') numStr += c;
        }
        tokens.push({ type: 'INT', value: String(parseInt(numStr, 16)), line: startLine, col: startCol });
        continue;
      }
      while (pos < len && /[0-9_]/.test(peek())) {
        const c = advance();
        if (c !== '_') numStr += c;
      }
      if (peek() === '.' && peek(1) !== '.') {
        isFloat = true;
        numStr += advance();
        while (pos < len && /[0-9_]/.test(peek())) {
          const c = advance();
          if (c !== '_') numStr += c;
        }
      }
      if (peek() === 'e' || peek() === 'E') {
        isFloat = true;
        numStr += advance();
        if (peek() === '+' || peek() === '-') {
          numStr += advance();
        }
        while (pos < len && /[0-9_]/.test(peek())) {
          const c = advance();
          if (c !== '_') numStr += c;
        }
      }
      tokens.push({
        type: isFloat ? 'FLOAT' : 'INT',
        value: numStr,
        line: startLine,
        col: startCol,
      });
      continue;
    }

    // Identifiers and keywords
    if (/[a-zA-Z_]/.test(ch)) {
      let ident = '';
      while (pos < len && /[a-zA-Z0-9_]/.test(peek())) {
        ident += advance();
      }
      const kw = KEYWORDS[ident];
      tokens.push({
        type: kw || 'IDENT',
        value: ident,
        line: startLine,
        col: startCol,
      });
      continue;
    }

    // Multi-char operators
    const two = ch + peek(1);
    const three = two + peek(2);

    if (three === '...') {
      advance(); advance(); advance();
      tokens.push({ type: 'ELLIPSIS', value: '...', line: startLine, col: startCol });
      continue;
    }

    const twoCharMap: Record<string, TokenType> = {
      ':=': 'DEFINE',
      '<-': 'ARROW',
      '++': 'INC',
      '--': 'DEC',
      '+=': 'PLUS_ASSIGN',
      '-=': 'MINUS_ASSIGN',
      '*=': 'STAR_ASSIGN',
      '/=': 'SLASH_ASSIGN',
      '%=': 'PERCENT_ASSIGN',
      '&&': 'AND',
      '||': 'OR',
      '==': 'EQ',
      '!=': 'NEQ',
      '<=': 'LTE',
      '>=': 'GTE',
      '<<': 'SHL',
      '>>': 'SHR',
    };

    if (twoCharMap[two]) {
      advance(); advance();
      tokens.push({ type: twoCharMap[two], value: two, line: startLine, col: startCol });
      continue;
    }

    const oneCharMap: Record<string, TokenType> = {
      '+': 'PLUS',
      '-': 'MINUS',
      '*': 'STAR',
      '/': 'SLASH',
      '%': 'PERCENT',
      '&': 'AMP',
      '|': 'PIPE',
      '^': 'CARET',
      '<': 'LT',
      '>': 'GT',
      '=': 'ASSIGN',
      '!': 'NOT',
      '(': 'LPAREN',
      ')': 'RPAREN',
      '[': 'LBRACK',
      ']': 'RBRACK',
      '{': 'LBRACE',
      '}': 'RBRACE',
      ',': 'COMMA',
      '.': 'DOT',
      ';': 'SEMI',
      ':': 'COLON',
    };

    if (oneCharMap[ch]) {
      advance();
      tokens.push({ type: oneCharMap[ch], value: ch, line: startLine, col: startCol });
      continue;
    }

    throw new GoSyntaxError(`Karakter tidak dikenal '${ch}'`, startLine, startCol);
  }

  pushSemiIfNeeded(line, col);
  tokens.push({ type: 'EOF', value: '', line, col });
  return tokens;
}
