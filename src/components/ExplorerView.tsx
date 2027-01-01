import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, FolderTree, LayoutGrid, List, RotateCcw, SearchX, SlidersHorizontal } from 'lucide-react';
import type { FilterState, PortalResource } from '../types/resource';
import {
  SUBJECTS,
  TERMS,
  orderResources,
  sysRank,
} from '../lib/classify';
import { ResourceRow } from './ResourceRow';

interface Props {
  title: string;
  subtitle: string;
  items: PortalResource[];
  allResources: PortalResource[];
  filters: FilterState;
  savedSet: Set<string>;
  doneSet: Set<string>;
  isAdmin: boolean;
  showFilters?: boolean;
  onUpdateFilter: (patch: Partial<FilterState>) => void;
  onResetFilters: () => void;
  onOpen: (item: PortalResource) => void;
  onToggleSave: (url: string) => void;
  onToggleDone: (url: string) => void;
  onEdit?: (item: PortalResource) => void;
}

const PAGE_SIZE = 60;

export function ExplorerView({
  title,
  subtitle,
  items,
  allResources,
  filters,
  savedSet,
  doneSet,
  isAdmin,
  showFilters = true,
  onUpdateFilter,
  onResetFilters,
  onOpen,
  onToggleSave,
  onToggleDone,
  onEdit,
}: Props) {
  const [mode, setMode] = useState<'list' | 'grid'>('list');
  const [page, setPage] = useState(1);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const uniqueKinds = useMemo(
    () => Array.from(new Set(allResources.map((r) => r.kind).filter(Boolean))).sort(),
    [allResources],
  );
  const uniqueFormats = useMemo(
    () => Array.from(new Set(allResources.map((r) => r.format).filter(Boolean))).sort(),
    [allResources],
  );
  const uniqueBatches = useMemo(
    () => Array.from(new Set(allResources.map((r) => r.batch).filter(Boolean))).sort(),
    [allResources],
  );

  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const activeFilterCount = [
    filters.subject,
    filters.kind,
    filters.format,
    filters.batch,
    filters.term,
    filters.answer ? '1' : '',
    filters.aside ? '1' : '',
    filters.flagged ? '1' : '',
    filters.folder,
  ].filter(Boolean).length;

  const isSystemGrouped =
    showFilters &&
    !filters.q &&
    !filters.folder &&
    (filters.subject === 'Histo' || filters.subject === 'Embryo');

  const systemGroups = useMemo(() => {
    if (!isSystemGrouped) return [];
    const map = new Map<string, PortalResource[]>();
    const sorted = items.slice().sort((a, b) => sysRank(a.topic) - sysRank(b.topic) || orderResources(a, b));
    for (const item of sorted) {
      const list = map.get(item.topic) ?? [];
      list.push(item);
      map.set(item.topic, list);
    }
    return Array.from(map.entries());
  }, [isSystemGrouped, items]);

  const setFilter = (patch: Partial<FilterState>) => {
    setPage(1);
    onUpdateFilter(patch);
  };

  return (
    <div className="space-y-4">
      {/* Header + controls */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            {title}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {showFilters && (
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition lg:hidden ${
                filtersOpen || activeFilterCount > 0
                  ? 'border-teal-500 bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                  : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filters{activeFilterCount ? ` (${activeFilterCount})` : ''}</span>
            </button>
          )}

          {!isSystemGrouped && (
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-0.5 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setMode('list')}
                className={`flex h-9 w-10 items-center justify-center rounded-lg transition ${
                  mode === 'list'
                    ? 'bg-slate-900 text-white dark:bg-teal-600'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
                aria-label="List view"
              >
                <List className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setMode('grid')}
                className={`flex h-9 w-10 items-center justify-center rounded-lg transition ${
                  mode === 'grid'
                    ? 'bg-slate-900 text-white dark:bg-teal-600'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filters bar */}
      {showFilters && (
        <div
          className={`rounded-2xl border border-slate-200/80 bg-white p-3.5 dark:border-slate-800 dark:bg-[#0f1729] ${
            filtersOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-5">
            <select
              value={filters.subject}
              onChange={(e) => setFilter({ subject: e.target.value })}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              aria-label="Filter by subject"
            >
              <option value="">All subjects</option>
              {SUBJECTS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.label}
                </option>
              ))}
            </select>

            <select
              value={filters.kind}
              onChange={(e) => setFilter({ kind: e.target.value })}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              aria-label="Filter by type"
            >
              <option value="">All types</option>
              {uniqueKinds.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>

            <select
              value={filters.format}
              onChange={(e) => setFilter({ format: e.target.value })}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              aria-label="Filter by format"
            >
              <option value="">All formats</option>
              {uniqueFormats.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <select
              value={filters.batch}
              onChange={(e) => setFilter({ batch: e.target.value })}
              className="min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              aria-label="Filter by batch"
            >
              <option value="">All batches</option>
              {uniqueBatches.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>

            <select
              value={filters.term}
              onChange={(e) => setFilter({ term: e.target.value })}
              className="col-span-2 sm:col-span-1 min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-800 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              aria-label="Filter by term"
            >
              <option value="">All terms</option>
              {TERMS.map((t, i) => (
                <option key={t} value={String(i)}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100 dark:border-slate-800/70">
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-300">
              <label className="inline-flex min-h-[32px] cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={filters.answer}
                  onChange={(e) => setFilter({ answer: e.target.checked })}
                  className="h-4 w-4 rounded accent-teal-600"
                />
                <span>Answers only</span>
              </label>
              <label className="inline-flex min-h-[32px] cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={filters.aside}
                  onChange={(e) => setFilter({ aside: e.target.checked })}
                  className="h-4 w-4 rounded accent-teal-600"
                />
                <span>Include set-aside books</span>
              </label>
            </div>

            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setPage(1);
                  onResetFilters();
                }}
                className="inline-flex min-h-[32px] items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset filters
              </button>
            )}
          </div>
        </div>
      )}

      {/* Active folder breadcrumb */}
      {filters.folder && (
        <div className="flex items-center justify-between rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2.5 text-xs dark:border-teal-900 dark:bg-teal-950/40">
          <div className="flex items-center gap-2 min-w-0">
            <FolderTree className="h-4 w-4 shrink-0 text-teal-700 dark:text-teal-400" />
            <span className="truncate font-medium text-teal-900 dark:text-teal-200">
              {filters.folder}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setFilter({ folder: '' })}
            className="ml-3 shrink-0 font-semibold text-teal-700 hover:underline dark:text-teal-300"
          >
            Clear
          </button>
        </div>
      )}

      {/* Result summary */}
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 tabular-nums">
        <span>
          {items.length.toLocaleString()} {items.length === 1 ? 'resource' : 'resources'}
          {filters.q ? ` matching "${filters.q}"` : ''}
        </span>
        {!isSystemGrouped && totalPages > 1 && (
          <span>
            Page {safePage} of {totalPages}
          </span>
        )}
      </div>

      {/* Results */}
      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-white px-6 py-14 text-center dark:border-slate-800 dark:bg-[#0f1729]">
          <SearchX className="h-9 w-9 text-slate-300 dark:text-slate-600" />
          <h3 className="mt-3 text-sm font-bold text-slate-800 dark:text-slate-100">
            No matching resources
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-500 dark:text-slate-400">
            Try clearing a filter or searching by a topic name (English or Sinhala keywords work too).
          </p>
          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="mt-4 min-h-[40px] rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-700"
            >
              Reset all filters
            </button>
          )}
        </div>
      ) : isSystemGrouped ? (
        <div className="space-y-3">
          {systemGroups.map(([topic, list]) => {
            const doneCount = list.filter((r) => doneSet.has(r.view)).length;
            return (
              <details
                key={topic}
                open={systemGroups.length <= 4}
                className="group overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0f1729]"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 dark:text-white dark:hover:bg-slate-800/40">
                  <span>{topic}</span>
                  <span className="font-mono text-xs font-normal text-slate-500 dark:text-slate-400 tabular-nums">
                    {doneCount ? `${doneCount} done / ` : ''}
                    {list.length}
                  </span>
                </summary>
                <div className="border-t border-slate-100 dark:border-slate-800">
                  {list.map((item) => (
                    <ResourceRow
                      key={item.id}
                      item={item}
                      saved={savedSet.has(item.view)}
                      done={doneSet.has(item.view)}
                      isAdmin={isAdmin}
                      onOpen={onOpen}
                      onToggleSave={onToggleSave}
                      onToggleDone={onToggleDone}
                      onEdit={onEdit}
                    />
                  ))}
                </div>
              </details>
            );
          })}
        </div>
      ) : mode === 'grid' ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {pageItems.map((item) => (
            <ResourceRow
              key={item.id}
              item={item}
              saved={savedSet.has(item.view)}
              done={doneSet.has(item.view)}
              isAdmin={isAdmin}
              layout="grid"
              onOpen={onOpen}
              onToggleSave={onToggleSave}
              onToggleDone={onToggleDone}
              onEdit={onEdit}
            />
          ))}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0f1729]">
          {pageItems.map((item) => (
            <ResourceRow
              key={item.id}
              item={item}
              saved={savedSet.has(item.view)}
              done={doneSet.has(item.view)}
              isAdmin={isAdmin}
              onOpen={onOpen}
              onToggleSave={onToggleSave}
              onToggleDone={onToggleDone}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}

      {/* Pagination */}
      {!isSystemGrouped && totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setPage((p) => Math.max(1, p - 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <ChevronLeft className="h-4 w-4" />
            Prev
          </button>
          <span className="px-3 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {safePage} / {totalPages}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setPage((p) => Math.min(totalPages, p + 1));
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="inline-flex min-h-[42px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 disabled:opacity-40 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
