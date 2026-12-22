import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Search } from 'lucide-react';
import { CHEATSHEET_ENTRIES } from '../data/playgroundTemplates';
import { GoCodeBlock } from './FormattedProse';

interface CheatsheetViewProps {
  onOpenInPlayground: (code: string) => void;
}

export function CheatsheetView({ onOpenInPlayground }: CheatsheetViewProps) {
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Semua');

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

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-sky-700 dark:text-sky-400 mb-1">
            Referensi Cepat · Sintaks Inti Go
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Contekan Sintaks Go (Cheatsheet)
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Ringkasan pola Go yang paling sering dipakai. Klik &ldquo;Coba di Playground&rdquo; untuk langsung menjalankannya.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <label htmlFor="cheatsheet-search" className="sr-only">
            Cari referensi Go
          </label>
          <input
            id="cheatsheet-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari sintaks (mis. map, defer)..."
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {/* Category Filter Buttons */}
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
                  ? 'bg-sky-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Entries Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10 text-center">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Tidak ada referensi yang cocok dengan pencarian &ldquo;{query}&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <span className="text-xs font-medium text-sky-700 dark:text-sky-400">
                    {entry.category}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenInPlayground(entry.code)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Coba di Playground</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  {entry.title}
                </h2>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                  {entry.description}
                </p>

                <div className="mt-3">
                  <GoCodeBlock code={entry.code} caption="contoh.go" compact />
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
