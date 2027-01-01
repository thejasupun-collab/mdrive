import { useMemo, useState } from 'react';
import { Folder, FolderOpen, Search } from 'lucide-react';
import type { PortalResource } from '../types/resource';
import { nat } from '../lib/classify';

interface Props {
  items: PortalResource[];
  onOpenFolder: (folderPath: string) => void;
}

export function FoldersView({ items, onOpenFolder }: Props) {
  const [filterText, setFilterText] = useState('');

  const folders = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of items) {
      if (!r.path) continue;
      const parts = r.path.split('/').filter(Boolean);
      const dirParts = parts.length > 1 ? parts.slice(0, -1) : parts;
      let acc = '';
      for (const seg of dirParts) {
        acc = acc ? `${acc}/${seg}` : seg;
        counts.set(acc, (counts.get(acc) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([path, count]) => ({ path, count, depth: path.split('/').length - 1 }))
      .sort((a, b) => nat(a.path, b.path));
  }, [items]);

  const visible = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return folders.slice(0, 200);
    return folders.filter((f) => f.path.toLowerCase().includes(q)).slice(0, 200);
  }, [folders, filterText]);

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Drive folder browser
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Jump directly into original Drive folder paths captured in the inventory.
        </p>
      </div>

      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={filterText}
          onChange={(e) => setFilterText(e.target.value)}
          placeholder="Filter folders (e.g. Thorax, 42nd, OSPE)..."
          className="w-full min-h-[44px] rounded-2xl border border-slate-200 bg-white pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-800 dark:bg-[#0f1729] dark:text-slate-100"
        />
      </div>

      <div className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
        Showing {visible.length} of {folders.length.toLocaleString()} folders
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white divide-y divide-slate-100 dark:border-slate-800 dark:bg-[#0f1729] dark:divide-slate-800/70">
        {visible.map((f) => {
          const leaf = f.path.split('/').pop() ?? f.path;
          const parent = f.path.includes('/')
            ? f.path.slice(0, f.path.lastIndexOf('/'))
            : '';
          return (
            <button
              key={f.path}
              type="button"
              onClick={() => onOpenFolder(f.path)}
              className="flex w-full min-h-[52px] items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/40"
            >
              <div className="flex min-w-0 items-center gap-3">
                {f.depth === 0 ? (
                  <FolderOpen className="h-5 w-5 shrink-0 text-teal-600 dark:text-teal-400" />
                ) : (
                  <Folder className="h-4 w-4 shrink-0 text-slate-400" />
                )}
                <div className="min-w-0">
                  <div className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {leaf}
                  </div>
                  {parent && (
                    <div className="truncate text-xs text-slate-400 dark:text-slate-500">
                      {parent}
                    </div>
                  )}
                </div>
              </div>
              <span className="shrink-0 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                {f.count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
