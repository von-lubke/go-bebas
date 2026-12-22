import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, RotateCcw, Sparkles } from 'lucide-react';
import { AutocompleteResult, getGoSuggestions, GoSuggestion, SuggestionKind } from '../utils/goAutocomplete';
import { HIGHLIGHT_CLASS, highlightGoCode } from '../utils/goHighlight';

interface GoCodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  onReset?: () => void;
  onShortcutRun?: () => void;
  fileName?: string;
  minHeightClass?: string;
}

const KIND_BADGE: Record<SuggestionKind, { label: string; cls: string }> = {
  func: { label: 'fn', cls: 'bg-sky-500/20 text-sky-300 border-sky-500/30' },
  pkg: { label: 'pkg', cls: 'bg-violet-500/20 text-violet-300 border-violet-500/30' },
  kw: { label: 'kw', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/30' },
  builtin: { label: 'bi', cls: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30' },
  type: { label: 'type', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' },
  var: { label: 'var', cls: 'bg-slate-500/25 text-slate-300 border-slate-500/40' },
  snippet: { label: 'snip', cls: 'bg-pink-500/20 text-pink-300 border-pink-500/30' },
};

export function GoCodeEditor({
  value,
  onChange,
  onReset,
  onShortcutRun,
  fileName = 'main.go',
  minHeightClass = 'min-h-[300px]',
}: GoCodeEditorProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const [copied, setCopied] = useState(false);

  // Autocomplete popup state
  const [ac, setAc] = useState<AutocompleteResult | null>(null);
  const [acIndex, setAcIndex] = useState(0);
  const [acPos, setAcPos] = useState<{ top: number; left: number }>({ top: 44, left: 20 });

  const tokens = useMemo(() => highlightGoCode(value), [value]);
  const lineCount = useMemo(() => Math.max(12, value.split('\n').length), [value]);

  const computePopupPosition = (code: string, cursorPos: number, ta: HTMLTextAreaElement) => {
    const before = code.slice(0, cursorPos);
    const lines = before.split('\n');
    const row = lines.length - 1;
    const col = lines[lines.length - 1].length;

    const lineHeight = 24;
    const charWidth = 7.8;
    const padding = 16;

    const rawTop = padding + (row + 1) * lineHeight - ta.scrollTop + 4;
    const rawLeft = padding + col * charWidth - ta.scrollLeft;

    const maxLeft = Math.max(12, ta.clientWidth - 310);
    const maxTop = Math.max(36, ta.clientHeight - 210);
    const top = rawTop > maxTop ? Math.max(12, rawTop - 210) : Math.max(24, rawTop);
    const left = Math.min(Math.max(12, rawLeft), maxLeft);
    return { top, left };
  };

  const refreshAutocomplete = (
    nextCode: string,
    cursorPos: number,
    ta: HTMLTextAreaElement,
    manual = false,
  ) => {
    const res = getGoSuggestions(nextCode, cursorPos, manual);
    if (res.items.length > 0) {
      setAc(res);
      setAcIndex(0);
      setAcPos(computePopupPosition(nextCode, cursorPos, ta));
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

    window.requestAnimationFrame(() => {
      ta.focus();
      ta.selectionStart = ta.selectionEnd = nextCursor;
      // If we inserted a package prefix like "fmt.", immediately show its members!
      if (item.insertText.endsWith('.')) {
        refreshAutocomplete(next, nextCursor, ta, true);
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
    if (ac) {
      setAc(null);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value;
    const cursorPos = e.target.selectionStart;
    onChange(next);
    refreshAutocomplete(next, cursorPos, e.target, false);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = e.currentTarget;

    // Ctrl+Space -> manually trigger autocomplete
    if (e.ctrlKey && e.code === 'Space') {
      e.preventDefault();
      refreshAutocomplete(value, ta.selectionStart, ta, true);
      return;
    }

    // Autocomplete keyboard navigation
    if (ac && ac.items.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setAcIndex((prev) => (prev + 1) % ac.items.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setAcIndex((prev) => (prev - 1 + ac.items.length) % ac.items.length);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        setAc(null);
        return;
      }
      if (e.key === 'Tab' || (e.key === 'Enter' && !e.ctrlKey && !e.metaKey)) {
        e.preventDefault();
        applySuggestion(ac.items[acIndex] ?? ac.items[0]);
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

    // Tab -> insert 4 spaces cleanly
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = value.slice(0, start) + '    ' + value.slice(end);
      onChange(next);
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
      const insert = '\n' + baseIndent + extraIndent;
      const next = value.slice(0, start) + insert + value.slice(end);
      onChange(next);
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

  return (
    <div className="flex flex-col flex-1 min-h-0 rounded-xl border border-slate-800 bg-[#0B1120] overflow-hidden">
      {/* Editor Header */}
      <div className="flex items-center justify-between gap-4 px-4 py-2.5 border-b border-slate-800/90 bg-slate-900/90 shrink-0">
        <div className="flex items-center gap-2 text-xs font-mono text-slate-300 min-w-0">
          <span className="font-medium text-sky-400 truncate">{fileName}</span>
          <span className="text-slate-600" aria-hidden="true">·</span>
          <span className="text-slate-400 tabular-nums whitespace-nowrap">
            {value.split('\n').length} baris
          </span>
          <span
            className="hidden lg:inline-flex items-center gap-1 ml-2 px-2 py-0.5 rounded bg-slate-800/80 text-[11px] text-slate-400"
            title="Tekan Ctrl+Space untuk membuka saran kode Go"
          >
            <Sparkles className="w-3 h-3 text-sky-400" />
            <span>Ctrl+Space Saran</span>
          </span>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Disalin' : 'Salin'}</span>
          </button>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-300 hover:text-white rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
          className="w-12 py-4 pr-3 pl-2 text-right font-mono text-[13px] leading-6 text-slate-600 select-none overflow-hidden border-r border-slate-800/70 bg-slate-950/40 shrink-0 tabular-nums"
        >
          {Array.from({ length: lineCount }, (_, idx) => (
            <div key={idx}>{idx + 1}</div>
          ))}
        </div>

        {/* Highlight Layer + Textarea Layer */}
        <div className="relative flex-1 min-w-0 overflow-hidden">
          <pre
            ref={preRef}
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 m-0 p-4 font-mono [font-variant-ligatures:none] text-[13px] leading-6 whitespace-pre overflow-hidden"
          >
            {tokens.map((tok, i) => (
              <span key={i} className={HIGHLIGHT_CLASS[tok.kind]}>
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
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            onBlur={() => window.setTimeout(() => setAc(null), 140)}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            className="relative z-10 w-full h-full resize-none bg-transparent p-4 font-mono [font-variant-ligatures:none] text-[13px] leading-6 text-transparent caret-sky-400 selection:bg-sky-500/30 whitespace-pre overflow-auto focus:outline-none"
          />

          {/* Go IntelliSense Autocomplete Popup */}
          {ac && ac.items.length > 0 && (
            <div
              role="listbox"
              aria-label="Saran kode Go"
              style={{ top: acPos.top, left: acPos.left }}
              className="absolute z-30 w-72 sm:w-80 max-h-56 overflow-y-auto rounded-lg border border-slate-700/90 bg-slate-900/95 backdrop-blur-xs shadow-2xl py-1"
            >
              {ac.items.map((item, idx) => {
                const selected = idx === acIndex;
                const badge = KIND_BADGE[item.kind];
                return (
                  <button
                    key={`${item.kind}-${item.label}`}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      applySuggestion(item);
                    }}
                    onMouseEnter={() => setAcIndex(idx)}
                    className={`w-full text-left px-2.5 py-1.5 flex flex-col gap-0.5 transition-colors cursor-pointer ${
                      selected ? 'bg-sky-600/25 text-white' : 'text-slate-300 hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`px-1.5 py-0.2 text-[10px] font-mono font-semibold rounded border shrink-0 ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <span className="font-mono text-xs font-semibold truncate">
                          {item.label}
                        </span>
                      </div>
                      <span className="font-mono text-[10px] text-slate-400 truncate max-w-[130px]">
                        {item.detail}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate pl-7">
                      {item.doc}
                    </div>
                  </button>
                );
              })}
              <div className="px-2.5 py-1 border-t border-slate-800 flex items-center justify-between text-[10px] text-slate-500 font-mono">
                <span>↑↓ Pilih · Tab/Enter Sisipkan</span>
                <span>Esc Tutup</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
