import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AlignLeft, Check, Copy, RotateCcw } from 'lucide-react';
import {
  AutocompleteContext,
  AutocompleteResult,
  getGoSuggestions,
  getInlineGhostText,
  GoSuggestion,
} from '../utils/goAutocomplete';
import { formatGoCode } from '../utils/goFormat';
import { HIGHLIGHT_CLASS, highlightGoCode } from '../utils/goHighlight';

interface GoCodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  onReset?: () => void;
  onShortcutRun?: () => void;
  fileName?: string;
  minHeightClass?: string;
  autocompleteContext?: AutocompleteContext;
  errorLine?: number | null;
}

const SHARED_EDITOR_TEXT_CLASSES =
  'm-0 p-4 border-0 box-border text-left font-mono font-normal not-italic text-[13px] leading-6 tracking-normal whitespace-pre';

const SHARED_EDITOR_TEXT_STYLE: React.CSSProperties = {
  fontVariantLigatures: 'none',
  fontKerning: 'none',
  fontFeatureSettings: '"liga" 0, "calt" 0',
  letterSpacing: '0px',
  wordSpacing: '0px',
  tabSize: 4,
};

export function GoCodeEditor({
  value,
  onChange,
  onReset,
  onShortcutRun,
  fileName = 'main.go',
  minHeightClass = 'min-h-[300px]',
  autocompleteContext,
  errorLine = null,
}: GoCodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const preClipRef = useRef<HTMLDivElement | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);
  const gutterInnerRef = useRef<HTMLDivElement | null>(null);
  const errorBandRef = useRef<HTMLDivElement | null>(null);
  const hTrackRef = useRef<HTMLDivElement | null>(null);
  const hThumbRef = useRef<HTMLDivElement | null>(null);
  const vTrackRef = useRef<HTMLDivElement | null>(null);
  const vThumbRef = useRef<HTMLDivElement | null>(null);
  const scrollTimerRef = useRef<number | null>(null);
  const dragCleanupRef = useRef<(() => void) | null>(null);
  const prevScrollOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const hasOverflowRef = useRef<{ x: boolean; y: boolean }>({ x: false, y: false });
  const [copied, setCopied] = useState(false);
  const [formatted, setFormatted] = useState(false);
  const [isEditorHovered, setIsEditorHovered] = useState(false);
  const [isScrolling, setIsScrolling] = useState(false);
  const [draggingAxis, setDraggingAxis] = useState<'x' | 'y' | null>(null);
  const [overflowFlags, setOverflowFlags] = useState<{ x: boolean; y: boolean }>({
    x: false,
    y: false,
  });

  // Terminal-style inline autocomplete state (no floating modal)
  const [ac, setAc] = useState<AutocompleteResult | null>(null);
  const [acIndex, setAcIndex] = useState(0);
  const [cursorPos, setCursorPos] = useState<number>(0);

  // Clear suggestions & scroll indicators when switching lesson/context
  useEffect(() => {
    setAc(null);
    setAcIndex(0);
    prevScrollOffsetRef.current = { x: 0, y: 0 };
    setIsScrolling(false);
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
      scrollTimerRef.current = null;
    }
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

  // Lock highlight, gutter, and overlay scrollbar thumbs directly to textarea scroll/client offsets.
  const syncScroll = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;

    const sx = ta.scrollLeft;
    const sy = ta.scrollTop;
    const cw = ta.clientWidth;
    const ch = ta.clientHeight;
    const sw = ta.scrollWidth;
    const sh = ta.scrollHeight;

    if (preClipRef.current) {
      preClipRef.current.style.width = `${cw}px`;
      preClipRef.current.style.height = `${ch}px`;
    }
    if (preRef.current) {
      preRef.current.style.transform = `translate3d(${-sx}px, ${-sy}px, 0)`;
    }
    if (gutterInnerRef.current) {
      gutterInnerRef.current.style.transform = `translate3d(0, ${-sy}px, 0)`;
    }
    if (errorBandRef.current) {
      errorBandRef.current.style.transform = `translate3d(0, ${-sy}px, 0)`;
    }

    const maxScrollX = Math.max(0, sw - cw);
    const maxScrollY = Math.max(0, sh - ch);
    const hasX = maxScrollX > 1;
    const hasY = maxScrollY > 1;

    if (hasOverflowRef.current.x !== hasX || hasOverflowRef.current.y !== hasY) {
      hasOverflowRef.current = { x: hasX, y: hasY };
      setOverflowFlags({ x: hasX, y: hasY });
    }

    if (
      Math.abs(prevScrollOffsetRef.current.x - sx) > 0.5 ||
      Math.abs(prevScrollOffsetRef.current.y - sy) > 0.5
    ) {
      prevScrollOffsetRef.current = { x: sx, y: sy };
      setIsScrolling(true);
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
      scrollTimerRef.current = window.setTimeout(() => {
        scrollTimerRef.current = null;
        setIsScrolling(false);
      }, 1000);
    }

    if (hTrackRef.current && hThumbRef.current) {
      const rightInset = hasY ? 16 : 6;
      const trackWidth = Math.max(0, cw - 6 - rightInset);
      hTrackRef.current.style.right = `${rightInset}px`;
      if (hasX && trackWidth > 0) {
        const thumbWidth = Math.min(trackWidth, Math.max(28, Math.round((cw / sw) * trackWidth)));
        const maxThumbX = Math.max(0, trackWidth - thumbWidth);
        const thumbX = maxScrollX > 0 ? (sx / maxScrollX) * maxThumbX : 0;
        hThumbRef.current.style.width = `${thumbWidth}px`;
        hThumbRef.current.style.transform = `translate3d(${thumbX}px, 0, 0)`;
      }
    }

    if (vTrackRef.current && vThumbRef.current) {
      const bottomInset = hasX ? 16 : 6;
      const trackHeight = Math.max(0, ch - 6 - bottomInset);
      vTrackRef.current.style.bottom = `${bottomInset}px`;
      if (hasY && trackHeight > 0) {
        const thumbHeight = Math.min(trackHeight, Math.max(28, Math.round((ch / sh) * trackHeight)));
        const maxThumbY = Math.max(0, trackHeight - thumbHeight);
        const thumbY = maxScrollY > 0 ? (sy / maxScrollY) * maxThumbY : 0;
        vThumbRef.current.style.height = `${thumbHeight}px`;
        vThumbRef.current.style.transform = `translate3d(0, ${thumbY}px, 0)`;
      }
    }
  }, []);

  const handleScrollbarPointerDown = (
    axis: 'x' | 'y',
    isThumb: boolean,
    e: React.PointerEvent<HTMLDivElement>,
  ) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();

    const ta = textareaRef.current;
    if (!ta) return;

    const cw = ta.clientWidth;
    const ch = ta.clientHeight;
    const sw = ta.scrollWidth;
    const sh = ta.scrollHeight;
    const hasX = sw - cw > 1;
    const hasY = sh - ch > 1;
    const maxScroll = axis === 'x' ? Math.max(0, sw - cw) : Math.max(0, sh - ch);
    if (maxScroll <= 1) return;

    const trackLen =
      axis === 'x'
        ? Math.max(1, cw - 6 - (hasY ? 16 : 6))
        : Math.max(1, ch - 6 - (hasX ? 16 : 6));
    const thumbLen =
      axis === 'x'
        ? Math.min(trackLen, Math.max(28, Math.round((cw / sw) * trackLen)))
        : Math.min(trackLen, Math.max(28, Math.round((ch / sh) * trackLen)));
    const maxTravel = Math.max(1, trackLen - thumbLen);

    if (!isThumb) {
      const trackEl = axis === 'x' ? hTrackRef.current : vTrackRef.current;
      if (trackEl) {
        const rect = trackEl.getBoundingClientRect();
        const clickOffset = axis === 'x' ? e.clientX - rect.left : e.clientY - rect.top;
        const targetThumbPos = Math.max(0, Math.min(maxTravel, clickOffset - thumbLen / 2));
        const nextScroll = (targetThumbPos / maxTravel) * maxScroll;
        if (axis === 'x') ta.scrollLeft = nextScroll;
        else ta.scrollTop = nextScroll;
        syncScroll();
      }
    }

    const startPos = axis === 'x' ? e.clientX : e.clientY;
    const startScroll = axis === 'x' ? ta.scrollLeft : ta.scrollTop;

    dragCleanupRef.current?.();
    setDraggingAxis(axis);

    const onMove = (ev: PointerEvent) => {
      const delta = (axis === 'x' ? ev.clientX : ev.clientY) - startPos;
      const nextScroll = Math.max(0, Math.min(maxScroll, startScroll + (delta / maxTravel) * maxScroll));
      if (axis === 'x') ta.scrollLeft = nextScroll;
      else ta.scrollTop = nextScroll;
      syncScroll();
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      dragCleanupRef.current = null;
      setDraggingAxis(null);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    dragCleanupRef.current = onUp;
  };

  useLayoutEffect(() => {
    syncScroll();
  }, [value, ghostText, syncScroll]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta) return;

    syncScroll();
    window.addEventListener('resize', syncScroll);

    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(() => {
        syncScroll();
      });
      observer.observe(ta);
    }

    return () => {
      window.removeEventListener('resize', syncScroll);
      observer?.disconnect();
      dragCleanupRef.current?.();
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
        scrollTimerRef.current = null;
      }
    };
  }, [syncScroll]);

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
      syncScroll();
      if (item.insertText.endsWith('.')) {
        refreshAutocomplete(next, nextCursor, true);
      }
    });
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value;
    const nextCursor = e.target.selectionStart;
    onChange(next);
    refreshAutocomplete(next, nextCursor, false);
    syncScroll();
  };

  const handleCursorSync = (e: React.SyntheticEvent<HTMLTextAreaElement>) => {
    const pos = e.currentTarget.selectionStart;
    setCursorPos(pos);
    if (ac && pos !== ac.replaceEnd) {
      setAc(null);
    }
    syncScroll();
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

    // Shift+Alt+F -> format Go code
    if (e.shiftKey && e.altKey && (e.key === 'F' || e.key === 'f')) {
      e.preventDefault();
      handleFormat();
      return;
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
            syncScroll();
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
            syncScroll();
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
              syncScroll();
            });
          } else {
            const next = value.slice(0, start) + e.key + closeChar + value.slice(end);
            onChange(next);
            setCursorPos(start + 1);
            window.requestAnimationFrame(() => {
              ta.selectionStart = ta.selectionEnd = start + 1;
              syncScroll();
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
        syncScroll();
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
        syncScroll();
      });
    }
  };

  const handleFormat = () => {
    const next = formatGoCode(value);
    if (next !== value) {
      onChange(next);
    }
    setAc(null);
    setFormatted(true);
    window.setTimeout(() => setFormatted(false), 1400);
  };

  const handleCopy = () => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const validErrorLine =
    typeof errorLine === 'number' && errorLine >= 1 && errorLine <= lineCount ? errorLine : null;

  const activeSuggestion = ac && ac.items.length > 0 ? ac.items[acIndex] ?? ac.items[0] : null;
  const showHorizontal = overflowFlags.x && (isEditorHovered || isScrolling || draggingAxis === 'x');
  const showVertical = overflowFlags.y && (isEditorHovered || isScrolling || draggingAxis === 'y');

  return (
    <div
      className="flex flex-col flex-1 min-h-0 min-w-0 rounded-xl border overflow-clip"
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
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={handleFormat}
            title="Rapikan indentasi kode (Shift+Alt+F)"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white rounded-md hover:bg-slate-800/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {formatted ? <Check className="w-3.5 h-3.5 text-teal-400" /> : <AlignLeft className="w-3.5 h-3.5" />}
            <span>{formatted ? 'Dirapikan' : 'Format'}</span>
          </button>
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
      <div
        onMouseEnter={() => setIsEditorHovered(true)}
        onMouseLeave={() => setIsEditorHovered(false)}
        className={`relative flex flex-1 min-h-0 overflow-clip ${minHeightClass}`}
      >
        {/* Line Numbers Gutter */}
        <div
          aria-hidden="true"
          className="w-12 overflow-clip border-r bg-black/25 shrink-0 select-none"
          style={{ borderColor: 'var(--gb-code-border)' }}
        >
          <div
            ref={gutterInnerRef}
            className="py-4 pr-3 pl-2 text-right font-mono font-normal text-[13px] leading-6 tracking-normal text-slate-600 tabular-nums will-change-transform"
            style={SHARED_EDITOR_TEXT_STYLE}
          >
            {Array.from({ length: lineCount }, (_, idx) => {
              const isErr = validErrorLine === idx + 1;
              return (
                <div
                  key={idx}
                  data-error-line={isErr ? 'true' : undefined}
                  className={isErr ? '-mx-2 px-2 bg-rose-500/20 text-rose-300 font-semibold' : undefined}
                >
                  {idx + 1}
                </div>
              );
            })}
          </div>
        </div>

        {/* Highlight Layer (+ Inline Ghost Text) + Textarea Layer + Auto-hide Overlay Scrollbars */}
        <div className="relative flex-1 min-w-0 overflow-clip">
          <div
            ref={preClipRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 overflow-hidden"
            style={{ width: '100%', height: '100%' }}
          >
            {validErrorLine !== null && (
              <div
                ref={errorBandRef}
                data-editor-error-band={validErrorLine}
                className="pointer-events-none absolute left-0 right-0 h-6 bg-rose-500/14 border-l-2 border-rose-400 will-change-transform"
                style={{ top: `${16 + (validErrorLine - 1) * 24}px` }}
              />
            )}
            <pre
              ref={preRef}
              className={`block min-w-full min-h-full w-max will-change-transform ${SHARED_EDITOR_TEXT_CLASSES}`}
              style={SHARED_EDITOR_TEXT_STYLE}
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
          </div>

          <textarea
            ref={textareaRef}
            aria-label="Editor kode Go"
            value={value}
            onChange={handleChange}
            onClick={handleCursorSync}
            onKeyUp={handleCursorSync}
            onSelect={syncScroll}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            wrap="off"
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            className={`gb-no-scrollbar relative z-10 w-full h-full resize-none appearance-none bg-transparent text-transparent caret-[#00ADD8] selection:bg-[#00ADD8]/25 overflow-auto focus:outline-none ${SHARED_EDITOR_TEXT_CLASSES}`}
            style={SHARED_EDITOR_TEXT_STYLE}
          />

          {/* Auto-hide Horizontal Overlay Scrollbar */}
          <div
            ref={hTrackRef}
            aria-hidden="true"
            data-scrollbar="horizontal"
            data-visible={showHorizontal ? 'true' : 'false'}
            onPointerDown={(e) => handleScrollbarPointerDown('x', false, e)}
            onWheel={(e) => {
              const ta = textareaRef.current;
              if (!ta) return;
              const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
              if (delta !== 0) {
                ta.scrollLeft += delta;
                syncScroll();
              }
            }}
            style={{ right: overflowFlags.y ? '16px' : '6px' }}
            className={`group/hsb absolute left-[6px] bottom-[3px] h-3 z-20 flex items-center rounded-full transition-opacity duration-200 cursor-pointer ${
              showHorizontal ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div
              ref={hThumbRef}
              data-scrollbar-thumb="horizontal"
              onPointerDown={(e) => handleScrollbarPointerDown('x', true, e)}
              className={`rounded-full transition-[height,background-color] duration-150 cursor-grab active:cursor-grabbing ${
                draggingAxis === 'x'
                  ? 'h-[8px] bg-[#00ADD8]/85'
                  : 'h-[6px] group-hover/hsb:h-[8px] bg-slate-400/50 hover:bg-[#00ADD8]/80'
              }`}
            />
          </div>

          {/* Auto-hide Vertical Overlay Scrollbar */}
          <div
            ref={vTrackRef}
            aria-hidden="true"
            data-scrollbar="vertical"
            data-visible={showVertical ? 'true' : 'false'}
            onPointerDown={(e) => handleScrollbarPointerDown('y', false, e)}
            onWheel={(e) => {
              const ta = textareaRef.current;
              if (!ta) return;
              if (e.deltaY !== 0) {
                ta.scrollTop += e.deltaY;
                syncScroll();
              }
            }}
            style={{ bottom: overflowFlags.x ? '16px' : '6px' }}
            className={`group/vsb absolute top-[6px] right-[3px] w-3 z-20 flex justify-center rounded-full transition-opacity duration-200 cursor-pointer ${
              showVertical ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            <div
              ref={vThumbRef}
              data-scrollbar-thumb="vertical"
              onPointerDown={(e) => handleScrollbarPointerDown('y', true, e)}
              className={`rounded-full transition-[width,background-color] duration-150 cursor-grab active:cursor-grabbing ${
                draggingAxis === 'y'
                  ? 'w-[8px] bg-[#00ADD8]/85'
                  : 'w-[6px] group-hover/vsb:w-[8px] bg-slate-400/50 hover:bg-[#00ADD8]/80'
              }`}
            />
          </div>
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
