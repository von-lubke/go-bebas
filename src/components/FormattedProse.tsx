import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';
import { HIGHLIGHT_CLASS, highlightGoCode } from '../utils/goHighlight';

export function GoCodeBlock({
  code,
  caption,
  compact = false,
}: {
  code: string;
  caption?: string;
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const tokens = highlightGoCode(code);

  const handleCopy = () => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="rounded-lg border border-slate-800 bg-slate-950 overflow-hidden my-3">
      <div className="flex items-center justify-between px-3.5 py-2 border-b border-slate-800/80 bg-slate-900/70">
        <span className="text-xs font-mono text-slate-400 truncate">
          {caption || 'Contoh Go'}
        </span>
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
            className="font-mono text-[0.88em] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-sky-700 dark:text-sky-300 border border-slate-200/80 dark:border-slate-700/80"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
        return (
          <strong key={idx} className="font-semibold text-slate-900 dark:text-white">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  return (
    <div className="space-y-2 text-[15px] leading-relaxed text-slate-700 dark:text-slate-300">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1" />;
        if (trimmed.startsWith('- ')) {
          return (
            <div key={i} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2 w-1.5 h-1.5 rounded-full bg-sky-500 shrink-0" aria-hidden="true" />
              <span>{renderInline(trimmed.slice(2))}</span>
            </div>
          );
        }
        return <p key={i}>{renderInline(line)}</p>;
      })}
    </div>
  );
}
