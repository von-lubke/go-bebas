import React, { useEffect, useState } from 'react';
import { Check, FileCode2, Play, Share2, Terminal, Trash2 } from 'lucide-react';
import { PLAYGROUND_TEMPLATES } from '../data/playgroundTemplates';
import { GoRunResult, runGoCode } from '../engine/interpreter';
import { getGoErrorHint } from '../utils/goDiagnostics';
import { buildPlaygroundShareUrl } from '../utils/urlState';
import { GoCodeEditor } from './GoCodeEditor';

interface PlaygroundViewProps {
  initialCode?: string;
  initialStdin?: string;
}

export function PlaygroundView({ initialCode, initialStdin }: PlaygroundViewProps) {
  const defaultTemplate = PLAYGROUND_TEMPLATES[0];
  const [activeTemplateId, setActiveTemplateId] = useState<string>(defaultTemplate.id);
  const [code, setCode] = useState<string>(initialCode || defaultTemplate.code);
  const [stdin, setStdin] = useState<string>(initialStdin ?? defaultTemplate.stdin ?? '');
  const [result, setResult] = useState<GoRunResult | null>(null);
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'tooLarge'>('idle');

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      setStdin(initialStdin ?? '');
      setActiveTemplateId('custom');
      const res = runGoCode(initialCode, initialStdin ?? '');
      setResult(res);
      setErrorLine(res.errorMeta?.line ?? null);
    }
  }, [initialCode, initialStdin]);

  const handleSelectTemplate = (tplId: string) => {
    const found = PLAYGROUND_TEMPLATES.find((t) => t.id === tplId);
    if (!found) return;
    setActiveTemplateId(found.id);
    setCode(found.code);
    setStdin(found.stdin ?? '');
    setResult(null);
    setErrorLine(null);
  };

  const handleRun = () => {
    const res = runGoCode(code, stdin);
    setResult(res);
    setErrorLine(res.errorMeta?.line ?? null);
  };

  const handleShareLink = () => {
    if (typeof window === 'undefined') return;
    const { url, tooLarge } = buildPlaygroundShareUrl(window.location.href, code, stdin);
    if (tooLarge || !url) {
      setShareStatus('tooLarge');
      window.setTimeout(() => setShareStatus('idle'), 2600);
      return;
    }
    window.history.replaceState(null, '', url);
    navigator.clipboard?.writeText(url).catch(() => {});
    setShareStatus('copied');
    window.setTimeout(() => setShareStatus('idle'), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9 space-y-6">
      <div className="pb-5 border-b gb-border flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider font-semibold gb-accent mb-1">
            <Terminal className="w-3.5 h-3.5" />
            <span>Go Playground · Eksekusi Instan di Browser</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold gb-ink">
            Ruang Eksperimen Bebas
          </h1>
          <p className="text-sm gb-secondary mt-1">
            Coba sintaks Go apapun, uji fungsi, slice, struct, hingga goroutine & channel secara bebas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={handleShareLink}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg border gb-border gb-surface gb-ink hover:bg-[var(--gb-subtle)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {shareStatus === 'copied' ? (
              <Check className="w-4 h-4" style={{ color: 'var(--gb-emerald)' }} />
            ) : (
              <Share2 className="w-4 h-4 gb-accent" />
            )}
            <span>
              {shareStatus === 'copied'
                ? 'Link Disalin'
                : shareStatus === 'tooLarge'
                  ? 'Kode terlalu panjang'
                  : 'Bagikan Link'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleRun}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg gb-accent-bg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Jalankan Kode</span>
          </button>
        </div>
      </div>

      {/* Template Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {PLAYGROUND_TEMPLATES.map((tpl) => {
          const active = activeTemplateId === tpl.id;
          return (
            <button
              key={tpl.id}
              type="button"
              onClick={() => handleSelectTemplate(tpl.id)}
              style={
                active
                  ? {
                      backgroundColor: 'var(--gb-accent-soft)',
                      color: 'var(--gb-accent)',
                      borderColor: 'var(--gb-accent)',
                    }
                  : undefined
              }
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'font-semibold'
                  : 'gb-border gb-surface gb-secondary hover:bg-[var(--gb-subtle)]'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5 shrink-0" />
              <span>{tpl.title}</span>
            </button>
          );
        })}
      </div>

      {/* Split Editor & Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 min-w-0 flex flex-col min-h-[480px]">
          <GoCodeEditor
            value={code}
            onChange={(next) => {
              setErrorLine(null);
              setCode(next);
            }}
            onReset={() => {
              const found = PLAYGROUND_TEMPLATES.find((t) => t.id === activeTemplateId) || defaultTemplate;
              setCode(found.code);
              setStdin(found.stdin ?? '');
              setResult(null);
              setErrorLine(null);
            }}
            onShortcutRun={handleRun}
            errorLine={errorLine}
            fileName="playground.go"
            minHeightClass="min-h-[440px]"
          />
        </div>

        <div className="lg:col-span-5 min-w-0 flex flex-col gap-4">
          {/* Stdin Box */}
          <div className="rounded-xl border gb-border gb-surface p-4 flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="playground-stdin"
                className="text-xs font-semibold gb-ink"
              >
                Input (Stdin) untuk fmt.Scan
              </label>
              {stdin && (
                <button
                  type="button"
                  onClick={() => setStdin('')}
                  className="text-xs gb-muted hover:text-[var(--gb-ink)] cursor-pointer"
                >
                  Bersihkan
                </button>
              )}
            </div>
            <textarea
              id="playground-stdin"
              rows={3}
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              placeholder="Masukkan input jika program memakai fmt.Scan..."
              className="w-full rounded-lg border gb-border gb-subtle p-2.5 font-mono text-xs gb-ink focus:outline-none focus:border-[var(--gb-accent)] resize-none"
            />
          </div>

          {/* Output Console */}
          <div
            className="flex-1 min-h-[300px] rounded-xl border flex flex-col overflow-hidden"
            style={{ backgroundColor: 'var(--gb-code-bg)', borderColor: 'var(--gb-code-border)' }}
          >
            <div
              className="flex items-center justify-between px-4 py-2 border-b"
              style={{ backgroundColor: 'var(--gb-code-header)', borderColor: 'var(--gb-code-border)' }}
            >
              <span className="inline-flex items-center gap-2 text-xs font-mono text-slate-300">
                <Terminal className="w-3.5 h-3.5" style={{ color: '#00ADD8' }} />
                <span>Output Terminal</span>
              </span>
              <div className="flex items-center gap-3">
                {result && (
                  <span className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {result.executionMs} ms
                  </span>
                )}
                {result && (
                  <button
                    type="button"
                    onClick={() => setResult(null)}
                    aria-label="Hapus output terminal"
                    className="text-slate-400 hover:text-white transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="gb-code-scroll flex-1 p-4 font-mono text-[13px] leading-6 overflow-auto whitespace-pre-wrap break-words">
              {!result ? (
                <span className="text-slate-500">
                  Tekan &ldquo;Jalankan Kode&rdquo; atau Ctrl+Enter untuk menjalankan program Go.
                </span>
              ) : result.error ? (
                <div className="space-y-3">
                  <div className="text-rose-400">{result.error}</div>
                  {(() => {
                    const hint = getGoErrorHint({
                      error: result.error,
                      errorCode: result.errorCode,
                      errorMeta: result.errorMeta,
                    });
                    return (
                      <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 font-sans text-xs text-amber-200 space-y-1.5">
                        <div className="font-semibold text-amber-300">
                          Saran Perbaikan: {hint.title}
                        </div>
                        <p className="text-amber-100/90 leading-relaxed">{hint.suggestion}</p>
                        {hint.example && (
                          <pre className="mt-1.5 p-2 rounded bg-slate-950/80 border border-slate-800 font-mono text-[11px] text-sky-300 overflow-x-auto">
                            {hint.example}
                          </pre>
                        )}
                      </div>
                    );
                  })()}
                </div>
              ) : result.stdout ? (
                <span className="text-emerald-300">{result.stdout}</span>
              ) : (
                <span className="text-slate-500">(Program selesai tanpa mencetak output)</span>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
