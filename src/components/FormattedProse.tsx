import React, { useState } from 'react';
import { Check, Copy, Play, Terminal, X } from 'lucide-react';
import { GoRunResult, runGoCode } from '../engine/interpreter';
import { HIGHLIGHT_CLASS, highlightGoCode } from '../utils/goHighlight';

export function GoCodeBlock({
  code,
  caption,
  compact = false,
  runnable,
}: {
  code: string;
  caption?: string;
  compact?: boolean;
  runnable?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [runResult, setRunResult] = useState<GoRunResult | null>(null);
  const tokens = highlightGoCode(code);

  const canRun =
    runnable ??
    (/\bpackage\s+main\b/.test(code) &&
      /\bfunc\s+main\s*\(/.test(code) &&
      !/\bfmt\.Scan(?:ln|f)?\s*\(/.test(code));

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleRunExample = () => {
    setRunResult(runGoCode(code));
  };

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950 overflow-hidden my-3">
      <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-slate-800/80 bg-slate-900/70">
        <span className="text-xs font-mono text-slate-400 truncate">
          {caption || 'Contoh Go'}
        </span>
        <div className="flex items-center gap-3 shrink-0">
          {canRun && (
            <button
              type="button"
              onClick={handleRunExample}
              aria-label="Jalankan contoh kode"
              className="inline-flex items-center gap-1 text-xs font-medium text-sky-400 hover:text-sky-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3 h-3 fill-current" />
              <span>Jalankan</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            aria-label="Salin contoh kode"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Disalin' : 'Salin'}</span>
          </button>
        </div>
      </div>
      <pre
        className={`font-mono overflow-x-auto leading-6 ${
          compact ? 'p-3 text-xs' : 'p-4 text-[13px]'
        }`}
      >
        <code>
          {tokens.map((tok, i) => (
            <span key={i} className={HIGHLIGHT_CLASS[tok.kind]}>
              {tok.text}
            </span>
          ))}
        </code>
      </pre>
      {runResult && (
        <div className="border-t border-slate-800/90 bg-black/55 px-3.5 py-2.5 text-xs font-mono">
          <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mb-1.5">
            <span className="inline-flex items-center gap-1.5">
              <Terminal className="w-3 h-3 text-sky-400" />
              <span>Output Contoh ({runResult.executionMs} ms)</span>
            </span>
            <button
              type="button"
              onClick={() => setRunResult(null)}
              aria-label="Tutup output contoh"
              className="text-slate-500 hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {runResult.error ? (
            <div className="text-rose-400 whitespace-pre-wrap break-words">{runResult.error}</div>
          ) : (
            <pre className="m-0 text-emerald-300 whitespace-pre-wrap break-words leading-5">
              {runResult.stdout || '(selesai tanpa output)'}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Safely renders inline `code`, **bold**, and paragraph/list line breaks without raw HTML injection.
 */
export function FormattedProse({ text }: { text: string }) {
  const lines = text.split('\n');

  const renderInline = (line: string) => {
    // Split on `code` and **bold**
    const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
        return (
          <code
            key={idx}
            className="font-mono text-[0.88em] px-1.5 py-0.5 rounded gb-subtle gb-accent border gb-border"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
        return (
          <strong key={idx} className="font-semibold gb-ink">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-2 text-[15px] leading-relaxed gb-secondary">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('- ')) {
          return (
            <div key={i} className="flex items-start gap-2.5 pl-1">
              <span
                className="mt-2 w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: 'var(--gb-accent)' }}
                aria-hidden="true"
              />
              <span>{renderInline(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}
