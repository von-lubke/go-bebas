import React, { useMemo, useState } from 'react';
import { ArrowUpRight, BookMarked, Check, Copy, Search } from 'lucide-react';
import { CHEATSHEET_ENTRIES } from '../data/playgroundTemplates';
import { HIGHLIGHT_CLASS, highlightGoCode } from '../utils/goHighlight';

interface CheatsheetViewProps {
  onOpenInPlayground: (code: string) => void;
}

export function CheatsheetView({ onOpenInPlayground }: CheatsheetViewProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(CHEATSHEET_ENTRIES.map((e) => e.category)));
    return ['Semua', ...unique];
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CHEATSHEET_ENTRIES.filter((entry) => {
      if (selectedCategory !== 'Semua' && entry.category !== selectedCategory) return false;
      if (q) {
        return `${entry.title} ${entry.description} ${entry.category} ${entry.code}`
          .toLowerCase()
          .includes(q);
      }
      return true;
    });
  }, [query, selectedCategory]);

  const handleCopy = (id: string, code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="pb-5 border-b gb-border flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider font-semibold gb-accent mb-1">
            <BookMarked className="w-3.5 h-3.5" />
            <span>Referensi Cepat · Sintaks Inti Go</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold gb-ink">
            Contekan Sintaks Go (Cheatsheet)
          </h1>
          <p className="text-sm gb-secondary mt-1">
            Ringkasan pola Go yang paling sering dipakai. Klik &ldquo;Coba di Playground&rdquo; untuk langsung menjalankannya.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 gb-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="cheatsheet-search" className="sr-only">
            Cari referensi Go
          </label>
          <input
            id="cheatsheet-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari sintaks (mis. map, defer)..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border gb-border gb-surface gb-ink placeholder:text-[var(--gb-ink-muted)] focus:outline-none focus:border-[var(--gb-accent)] transition-colors"
          />
        </div>
      </div>

      {/* Category Filter Strip */}
      <div className="flex items-center gap-1.5 flex-wrap">
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'gb-accent-bg font-semibold'
                  : 'gb-surface border gb-border gb-secondary hover:bg-[var(--gb-subtle)]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Un-cardified Documentation Index (Single surface per entry, no nested card borders) */}
      {filtered.length === 0 ? (
        <div className="py-12 border-y gb-border text-center">
          <p className="text-sm gb-muted">
            Tidak ada referensi yang cocok dengan pencarian &ldquo;{query}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((entry) => {
            const tokens = highlightGoCode(entry.code);
            const isCopied = copiedId === entry.id;
            return (
              <article
                key={entry.id}
                className="rounded-xl border gb-border overflow-hidden flex flex-col gb-surface"
              >
                <div className="px-5 py-4 border-b gb-border space-y-1.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-[11px] uppercase tracking-wider font-semibold gb-accent">
                      {entry.category}
                    </span>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(entry.id, entry.code)}
                        className="inline-flex items-center gap-1 text-xs font-medium gb-muted hover:text-[var(--gb-ink)] transition-colors cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="w-3.5 h-3.5" style={{ color: 'var(--gb-emerald)' }} />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{isCopied ? 'Disalin' : 'Salin'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenInPlayground(entry.code)}
                        className="inline-flex items-center gap-1 text-xs font-semibold gb-accent hover:underline transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>Coba di Playground</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h2 className="text-base font-display font-bold gb-ink">
                    {entry.title}
                  </h2>
                  <p className="text-xs sm:text-sm gb-secondary leading-relaxed">
                    {entry.description}
                  </p>
                </div>

                <pre
                  className="flex-1 p-4 font-mono text-xs leading-6 overflow-x-auto m-0"
                  style={{ backgroundColor: 'var(--gb-code-bg)' }}
                >
                  {tokens.map((tok, idx) => (
                    <span key={idx} className={HIGHLIGHT_CLASS[tok.kind]}>
                      {tok.text}
                    </span>
                  ))}
                </pre>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
