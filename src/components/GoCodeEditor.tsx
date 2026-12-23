import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import {
  AutocompleteContext,
  AutocompleteResult,
  getGoSuggestions,
  getInlineGhostText,
  GoSuggestion,
} from '../utils/goAutocomplete';
import { HIGHLIGHT_CLASS, highlightGoCode } from '../utils/goHighlight';

interface GoCodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  onReset?: () => void;
  onShortcutRun?: () => void;
  fileName?: string;
  minHeightClass?: string;
  autocompleteContext?: AutocompleteContext;
}

export function GoCodeEditor({
  value,
  onChange,
  onReset,
  onShortcutRun,
  fileName = 'main.go',
  minHeightClass = 'min-h-[300px]',
  autocompleteContext,
}: GoCodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);

  // Terminal-style inline autocomplete state (no floating modal)
  const [ac, setAc] = useState<AutocompleteResult | null>(null);
  const [acIndex, setAcIndex] = useState(0);
  const [cursorPos, setCursorPos] = useState<number>(0);

  // Clear suggestions when switching lesson/context
  useEffect(() => {
    setAc(null);
    setAcIndex(0);
  }, [autocompleteContext?.chapterNumber, autocompleteContext?.scopeLabel]);

  const lineCount = useMemo(() => Math.max(12, value.split('\n').length), [value]);

  // Only show inline ghost text when cursor is at the end of its line (no overlapping existing text)
  const ghostText = useMemo(() => {
    if (!ac || ac.items.length === 0) return '';
    if (cursorPos !== ac.replaceEnd) return '';
    const nextChar = value[cursorPos];
    if (nextChar !== undefined && nextChar !== '\n' && nextChar !== '\r') return '';
    return getInlineGhostText(value, ac, acIndex);
  }, [ac, acIndex, cursorPos, value]);

  // Highlight before & after cursor separately only when ghostText is active
  const beforeTokens = useMemo(
    () => highlightGoCode(ghostText ? value.slice(0, cursorPos) : value),
    [value, ghostText, cursorPos],
  );
  const afterTokens = useMemo(
    () => (ghostText ? highlightGoCode(value.slice(cursorPos)) : []),
    [value, ghostText, cursorPos],
  );

  const refreshAutocomplete = (nextCode: string, nextCursor: number, manual = false) => {
    setCursorPos(nextCursor);
    const res = getGoSuggestions(nextCode, nextCursor, manual, autocompleteContext);
    if (res.items.length > 0) {
      setAc(res);
      setAcIndex(0);
    } else {
      setAc(null);
    }
  };

  const applySuggestion = (item: GoSuggestion) => {
    const ta = textareaRef.current;
    if (!ta || !ac) return;

    const next =
      value.slice(0, ac.replaceStart) + item.insertText + value.slice(ac.replaceEnd);
    const nextCursor =
      ac.replaceStart +
      (item.cursorOffset !== undefined ? item.cursorOffset : item.insertText.length);

    onChange(next);
    setAc(null);
    setCursorPos(nextCursor);

    window.requestAnimationFrame(() => {
      ta.focus();
      ta.selectionStart = ta.selectionEnd = nextCursor;
      if (item.insertText.endsWith('.')) {
        refreshAutocomplete(next, nextCursor, true);
      }
    });
  };

  const syncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (preRef.current) {
      preRef.current.scrollTop = ta.scrollTop;
      preRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value;
    const nextCursor = e.target.selectionStart;
    onChange(next);
    refreshAutocomplete(next, nextCursor, false);
  };

  const handleCursorSync = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const pos = e.currentTarget.selectionStart;
    setCursorPos(pos);
    if (ac && pos !== ac.replaceEnd) {
      setAc(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = e.currentTarget;

    // Ctrl+Space -> manually trigger contextual suggestions in terminal bar
    if (e.ctrlKey && e.code === 'Space') {
      e.preventDefault();
      refreshAutocomplete(value, ta.selectionStart, true);
      return;
    }

    // Terminal-style completion controls (Tab accepts, Esc dismisses, Alt+Arrow cycles)
    if (ac && ac.items.length > 0) {
      if (e.key === 'Tab') {
        e.preventDefault();
        applySuggestion(ac.items[acIndex] ?? ac.items[0]);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setAc(null);
        return;
      }
      if (e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        setAcIndex((prev) => (prev + 1) % ac.items.length);
        return;
      }
      if (e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        setAcIndex((prev) => (prev - 1 + ac.items.length) % ac.items.length);
        return;
      }
    }

    // Ctrl+Enter / Cmd+Enter -> trigger run/check
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && onShortcutRun) {
      e.preventDefault();
      setAc(null);
      onShortcutRun();
      return;
    }

    // Auto-close quotes & brackets: "", '', ``, (), [], {}
    const AUTO_CLOSE_PAIRS: Record<string, string> = {
      '"': '"',
      "'": "'",
      '`': '`',
      '(': ')',
      '[': ']',
      '{': '}',
    };
    const CLOSING_CHARS = new Set(['"', "'", '`', ')', ']', '}']);

    if (!e.ctrlKey && !e.metaKey && !e.altKey) {
      const start = ta.selectionStart;
      const end = ta.selectionEnd;

      // Smart Backspace: delete empty pair like "", (), {}, []
      if (e.key === 'Backspace' && start === end && start > 0) {
        const prevChar = value[start - 1];
        const nextChar = value[start];
        if (AUTO_CLOSE_PAIRS[prevChar] && AUTO_CLOSE_PAIRS[prevChar] === nextChar) {
          e.preventDefault();
          const next = value.slice(0, start - 1) + value.slice(start + 1);
          onChange(next);
          setCursorPos(start - 1);
          window.requestAnimationFrame(() => {
            ta.selectionStart = ta.selectionEnd = start - 1;
          });
          return;
        }
      }

      // Skip over closing quote/bracket if already right in front of cursor
      if (start === end && CLOSING_CHARS.has(e.key) && value[start] === e.key) {
        // For quotes, only skip over if not escaped by backslash
        if (value[start - 1] !== '\\') {
          e.preventDefault();
          setCursorPos(start + 1);
          window.requestAnimationFrame(() => {
            ta.selectionStart = ta.selectionEnd = start + 1;
          });
          return;
        }
      }

      // Auto-insert matching closing quote/bracket (or wrap selected text)
      const closeChar = AUTO_CLOSE_PAIRS[e.key];
      if (closeChar) {
        const isQuote = e.key === '"' || e.key === "'" || e.key === '`';
        const prevChar = value[start - 1] ?? '';
        const shouldSkipAutoClose = isQuote && (prevChar === '\\' || /[a-zA-Z0-9_]/.test(prevChar));

        if (!shouldSkipAutoClose) {
          e.preventDefault();
          if (start !== end) {
            // Wrap selected text
            const selected = value.slice(start, end);
            const next = value.slice(0, start) + e.key + selected + closeChar + value.slice(end);
            onChange(next);
            setCursorPos(end + 1);
            window.requestAnimationFrame(() => {
              ta.selectionStart = start + 1;
              ta.selectionEnd = end + 1;
            });
          } else {
            const next = value.slice(0, start) + e.key + closeChar + value.slice(end);
            onChange(next);
            setCursorPos(start + 1);
            window.requestAnimationFrame(() => {
              ta.selectionStart = ta.selectionEnd = start + 1;
            });
          }
          return;
        }
      }
    }

    // Tab -> insert 4 spaces cleanly when no suggestion is active
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = value.slice(0, start) + '    ' + value.slice(end);
      onChange(next);
      setCursorPos(start + 4);
      window.requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 4;
      });
      return;
    }

    // Enter -> preserve indentation & auto-indent after '{'
    if (e.key === 'Enter') {
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const before = value.slice(0, start);
      const lastNewline = before.lastIndexOf('\n');
      const currentLine = before.slice(lastNewline + 1);
      const indentMatch = currentLine.match(/^(\s*)/);
      const baseIndent = indentMatch ? indentMatch[1] : '';
      const trimmedLine = currentLine.trimEnd();
      const extraIndent = trimmedLine.endsWith('{') ? '    ' : '';

      e.preventDefault();
      setAc(null);
      const insert = '\n' + baseIndent + extraIndent;
      const next = value.slice(0, start) + insert + value.slice(end);
      onChange(next);
      setCursorPos(start + insert.length);
      window.requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + insert.length;
      });
    }
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const activeSuggestion = ac && ac.items.length > 0 ? ac.items[acIndex] ?? ac.items[0] : null;

  return (
    <div
      className="flex flex-col flex-1 min-h-0 rounded-xl border overflow-hidden"
      style={{ backgroundColor: 'var(--gb-code-bg)', borderColor: 'var(--gb-code-border)' }}
    >
      {/* Editor Header */}
      <div
        className="flex items-center justify-between gap-4 px-4 py-2 border-b shrink-0"
        style={{ backgroundColor: 'var(--gb-code-header)', borderColor: 'var(--gb-code-border)' }}
      >
        <div className="flex items-center gap-2 text-xs font-mono text-slate-300 min-w-0">
          <span className="font-semibold truncate" style={{ color: '#00ADD8' }}>{fileName}</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-slate-400 tabular-nums whitespace-nowrap">
            {value.split('\n').length} baris
          </span>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white rounded-md hover:bg-slate-800/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Disalin' : 'Salin'}</span>
          </button>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white rounded-md hover:bg-slate-800/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Kode</span>
            </button>
          )}
        </div>
      </div>

      {/* Code Surface */}
      <div className={`relative flex flex-1 min-h-0 overflow-hidden ${minHeightClass}`}>
        {/* Line Numbers Gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-12 py-4 pr-3 pl-2 text-right font-mono text-[13px] leading-6 text-slate-600 select-none overflow-hidden border-r bg-black/25 shrink-0 tabular-nums"
          style={{ borderColor: 'var(--gb-code-border)' }}
        >
          {Array.from({ length: lineCount }, (_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>

        {/* Highlight Layer (+ Inline Ghost Text) + Textarea Layer */}
        <div className="relative flex-1 min-w-0 overflow-hidden">
          <pre
            ref={preRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 m-0 p-4 font-mono [font-variant-ligatures:none] text-[13px] leading-6 whitespace-pre overflow-hidden"
          >
            {beforeTokens.map((tok, i) => (
              <span key={`b-${i}`} className={HIGHLIGHT_CLASS[tok.kind]}>
                {tok.text}
              </span>
            ))}
            {ghostText && (
              <span className="text-slate-500/75">{ghostText}</span>
            )}
            {afterTokens.map((tok, i) => (
              <span key={`a-${i}`} className={HIGHLIGHT_CLASS[tok.kind]}>
                {tok.text}
              </span>
            ))}
            {value.endsWith('\n') ? ' ' : ''}
          </pre>

          <textarea
            ref={textareaRef}
            aria-label="Editor kode Go"
            value={value}
            onChange={handleChange}
            onClick={handleCursorSync}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            className="relative z-10 w-full h-full resize-none bg-transparent p-4 font-mono [font-variant-ligatures:none] text-[13px] leading-6 text-transparent caret-[#00ADD8] selection:bg-[#00ADD8]/25 whitespace-pre overflow-auto focus:outline-none"
          />
        </div>
      </div>

      {/* Compact 1-Line Terminal Suggestion Bar */}
      <div
        aria-live="polite"
        className="flex items-center justify-between gap-3 px-3.5 py-1.5 border-t font-mono text-[11px] shrink-0 min-h-[32px]"
        style={{ backgroundColor: '#07090D', borderColor: 'var(--gb-code-border)' }}
      >
        {ac && ac.items.length > 0 ? (
          <>
            <div className="flex items-center gap-1.5 overflow-x-auto min-w-0">
              <span className="select-none shrink-0" style={{ color: '#00ADD8' }}>&gt;</span>
              {ac.items.map((item, idx) => {
                const selected = idx === acIndex;
                return (
                  <button
                    key={`${item.kind}-${item.label}`}
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applySuggestion(item);
                    }}
                    onMouseEnter={() => setAcIndex(idx)}
                    style={
                      selected
                        ? {
                            backgroundColor: 'rgba(0, 173, 216, 0.18)',
                            color: '#38BDF8',
                            borderColor: 'rgba(0, 173, 216, 0.45)',
                          }
                        : undefined
                    }
                    className={`px-1.5 py-0.5 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
                      selected
                        ? ''
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/80 border-transparent'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
            <div className="hidden sm:flex items-center gap-2 text-slate-400 shrink-0 truncate max-w-[45%]">
              {activeSuggestion && (
                <span className="truncate" title={`${activeSuggestion.detail} — ${activeSuggestion.doc}`}>
                  {activeSuggestion.doc}
                </span>
              )}
              <span className="px-1.5 py-0.2 rounded bg-slate-800 text-slate-300 text-[10px] shrink-0">
                Tab
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 text-slate-500 truncate min-w-0">
              <span className="text-slate-600 select-none">&gt;</span>
              <span className="truncate">
                {autocompleteContext?.scopeLabel ?? 'Mode Playground'}
              </span>
            </div>
            <div className="hidden sm:flex items-center gap-2 text-slate-500 shrink-0 text-[10px]">
              <span>Tab lengkapi</span>
              <span aria-hidden="true">·</span>
              <span>Ctrl+Space saran</span>
              <span aria-hidden="true">·</span>
              <span>Ctrl+Enter jalankan</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
