const INDENT = '    ';

interface LineBraces {
  leadingClose: number;
  netDelta: number;
  isCaseLabel: boolean;
}

/**
 * Inspects braces on a single Go line while ignoring string literals, rune literals,
 * and comments, plus tracks multi-line raw strings (`...`) and block comments.
 */
function analyzeLineBraces(
  line: string,
  state: { inRawString: boolean; inBlockComment: boolean },
): LineBraces {
  const trimmed = line.trim();
  const isCaseLabel =
    !state.inRawString &&
    !state.inBlockComment &&
    (/^case\b.*:\s*(\/\/.*)?$/.test(trimmed) || /^default\s*:\s*(\/\/.*)?$/.test(trimmed));

  let leadingClose = 0;
  let seenNonClosing = false;
  let netDelta = 0;

  let i = 0;
  while (i < line.length) {
    const ch = line[i];
    const next = line[i + 1];

    if (state.inBlockComment) {
      if (ch === '*' && next === '/') {
        state.inBlockComment = false;
        i += 2;
        continue;
      }
      i++;
      continue;
    }

    if (state.inRawString) {
      if (ch === '`') {
        state.inRawString = false;
      }
      i++;
      continue;
    }

    // Line comment
    if (ch === '/' && next === '/') {
      break;
    }

    // Block comment start
    if (ch === '/' && next === '*') {
      state.inBlockComment = true;
      i += 2;
      continue;
    }

    // Raw string start
    if (ch === '`') {
      seenNonClosing = true;
      state.inRawString = true;
      i++;
      continue;
    }

    // Double-quoted string or rune literal
    if (ch === '"' || ch === "'") {
      seenNonClosing = true;
      const quote = ch;
      i++;
      while (i < line.length) {
        if (line[i] === '\\') {
          i += 2;
          continue;
        }
        if (line[i] === quote) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }

    if (ch === ' ' || ch === '\t') {
      i++;
      continue;
    }

    if (ch === '}' || ch === ')') {
      if (!seenNonClosing) {
        leadingClose++;
      }
      netDelta--;
      i++;
      continue;
    }

    if (ch === '{' || ch === '(') {
      seenNonClosing = true;
      netDelta++;
      i++;
      continue;
    }

    seenNonClosing = true;
    i++;
  }

  return { leadingClose, netDelta, isCaseLabel };
}

/**
 * Lightweight client-side Go formatter (gofmt-style indentation & whitespace cleanup).
 * Safe on incomplete or syntactically invalid code while editing.
 */
export function formatGoCode(source: string): string {
  const normalized = source.replace(/\r\n/g, '\n');
  const rawLines = normalized.split('\n');
  const out: string[] = [];

  let indentLevel = 0;
  let inSwitchOrSelectCaseBody = false;
  const switchDepthStack: number[] = [];
  const state = { inRawString: false, inBlockComment: false };

  let prevBlank = false;
  for (let idx = 0; idx < rawLines.length; idx++) {
    const raw = rawLines[idx];

    // Inside multi-line raw string: keep exact characters untouched
    if (state.inRawString) {
      out.push(raw);
      analyzeLineBraces(raw, state);
      prevBlank = false;
      continue;
    }

    const trimmed = raw.trim();
    if (trimmed === '') {
      if (!prevBlank && out.length > 0) {
        out.push('');
        prevBlank = true;
      }
      continue;
    }
    prevBlank = false;

    const wasInBlockComment = state.inBlockComment;
    const { leadingClose, netDelta, isCaseLabel } = analyzeLineBraces(trimmed, state);

    if (wasInBlockComment) {
      out.push(`${INDENT.repeat(indentLevel)}${trimmed}`);
      continue;
    }

    // Track switch/select blocks so case labels align with switch, and body indents +1
    const effectiveDepthBeforeClose = Math.max(0, indentLevel - leadingClose);
    while (
      switchDepthStack.length > 0 &&
      effectiveDepthBeforeClose < switchDepthStack[switchDepthStack.length - 1]
    ) {
      switchDepthStack.pop();
      inSwitchOrSelectCaseBody = false;
    }

    let lineIndent = effectiveDepthBeforeClose;
    if (isCaseLabel) {
      // Align case/default directly with enclosing switch/select block
      if (switchDepthStack.length > 0) {
        lineIndent = switchDepthStack[switchDepthStack.length - 1] - 1;
      } else {
        lineIndent = Math.max(0, lineIndent - 1);
      }
      inSwitchOrSelectCaseBody = true;
    } else if (inSwitchOrSelectCaseBody && switchDepthStack.length > 0) {
      const switchLevel = switchDepthStack[switchDepthStack.length - 1];
      if (effectiveDepthBeforeClose === switchLevel) {
        lineIndent = switchLevel;
      }
    }

    // Normalize missing space before trailing '{' on control/func headers (outside strings)
    const cleaned = trimmed
      .replace(/^(if|for|switch|select|else)\s*\{$/, '$1 {')
      .replace(/\}\s*else\b/, '} else')
      .replace(/\)\s*\{$/, ') {');

    out.push(`${INDENT.repeat(Math.max(0, lineIndent))}${cleaned}`);

    indentLevel = Math.max(0, indentLevel + netDelta);

    if (/^(switch|select)\b.*\{\s*(\/\/.*)?$/.test(cleaned)) {
      switchDepthStack.push(indentLevel);
      inSwitchOrSelectCaseBody = false;
    }
  }

  // Trim trailing blank lines cleanly
  while (out.length > 0 && out[out.length - 1] === '') {
    out.pop();
  }

  return out.join('\n');
}
