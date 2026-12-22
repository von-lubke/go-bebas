import React, { useMemo, useRef, useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import { HIGHLIGHT_CLASS, highlightGoCode } from '../utils/goHighlight';

interface GoCodeEditorProps {
  value: string;
  onChange: (next: string) => void;
  onReset?: () => void;
  onShortcutRun?: () => void;
  fileName?: string;
  minHeightClass?: string;
}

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

  const tokens = useMemo(() => highlightGoCode(value), [value]);
  const lineCount = useMemo(() => Math.max(12, value.split('\n').length), [value]);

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

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const ta = e.currentTarget;

    // Ctrl+Enter / Cmd+Enter -> trigger run/check
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && onShortcutRun) {
      e.preventDefault();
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
            onChange={(e) => onChange(e.target.value)}
            onScroll={syncScroll}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            className="relative z-10 w-full h-full resize-none bg-transparent p-4 font-mono [font-variant-ligatures:none] text-[13px] leading-6 text-transparent caret-sky-400 selection:bg-sky-500/30 whitespace-pre overflow-auto focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
