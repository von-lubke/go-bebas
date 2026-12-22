import React, { useEffect, useState } from 'react';
import { Play, Terminal, Trash2 } from 'lucide-react';
import { PLAYGROUND_TEMPLATES } from '../data/playgroundTemplates';
import { GoRunResult, runGoCode } from '../engine/interpreter';
import { getGoErrorHint } from '../utils/goDiagnostics';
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

  useEffect(() => {
    if (initialCode) {
      setCode(initialCode);
      setStdin(initialStdin ?? '');
      setActiveTemplateId('custom');
      setResult(runGoCode(initialCode, initialStdin ?? ''));
    }
  }, [initialCode, initialStdin]);

  const handleSelectTemplate = (tplId: string) => {
    const found = PLAYGROUND_TEMPLATES.find((t) => t.id === tplId);
    if (!found) return;
    setActiveTemplateId(found.id);
    setCode(found.code);
    setStdin(found.stdin ?? '');
    setResult(null);
  };

  const handleRun = () => {
    const res = runGoCode(code, stdin);
    setResult(res);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-5">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-sky-700 dark:text-sky-400 mb-1">
            Go Playground · Eksekusi Instan di Browser · Tanpa Batas
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Ruang Eksperimen Bebas
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Coba sintaks Go apapun, uji fungsi, slice, struct, hingga goroutine & channel secara bebas.
          </p>
        </div>

        <button
          type="button"
          onClick={handleRun}
          className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-sky-600 text-white hover:bg-sky-700 transition-colors whitespace-nowrap shrink-0 self-start md:self-auto cursor-pointer"
        >
          <Play className="w-4 h-4" />
          <span>Jalankan Kode</span>
        </button>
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
              className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {tpl.title}
            </button>
          );
        })}
      </div>

      {/* Split Editor & Console */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col min-h-[480px]">
          <GoCodeEditor
            value={code}
            onChange={setCode}
            onReset={() => {
              const found = PLAYGROUND_TEMPLATES.find((t) => t.id === activeTemplateId) || defaultTemplate;
              setCode(found.code);
              setStdin(found.stdin ?? '');
              setResult(null);
            }}
            onShortcutRun={handleRun}
            fileName="playground.go"
            minHeightClass="min-h-[440px]"
          />
        </div>

        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Stdin Box */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <label
                htmlFor="playground-stdin"
                className="text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Input (Stdin) untuk fmt.Scan
              </label>
              {stdin && (
                <button
                  type="button"
                  onClick={() => setStdin('')}
                  className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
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
              className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 p-2.5 font-mono text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:border-sky-500 resize-none"
            />
          </div>

          {/* Output Console */}
          <div className="flex-1 min-h-[300px] rounded-xl border border-slate-800 bg-slate-950 flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-800 bg-slate-900/90">
              <span className="inline-flex items-center gap-2 text-xs font-mono text-slate-300">
                <Terminal className="w-3.5 h-3.5 text-sky-400" />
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

            <div className="flex-1 p-4 font-mono text-[13px] leading-6 overflow-auto whitespace-pre-wrap">
              {!result ? (
                <span className="text-slate-500">
                  Tekan &ldquo;Jalankan Kode&rdquo; atau Ctrl+Enter untuk menjalankan program Go.
                </span>
              ) : result.error ? (
                <div className="space-y-3">
                  <div className="text-rose-400">{result.error}</div>
                  {(() => {
                    const hint = getGoErrorHint(result.error, code);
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
