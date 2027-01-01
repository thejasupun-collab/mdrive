import { useMemo, useState } from 'react';
import type { PortalResource } from '../types/resource';
import { SUBJECTS, orderResources } from '../lib/classify';
import { ResourceRow } from './ResourceRow';

interface Props {
  items: PortalResource[];
  savedSet: Set<string>;
  doneSet: Set<string>;
  isAdmin: boolean;
  onOpen: (item: PortalResource) => void;
  onToggleSave: (url: string) => void;
  onToggleDone: (url: string) => void;
  onEdit?: (item: PortalResource) => void;
}

type ExamTab = 'Past Paper' | 'OSPE' | 'Spot' | 'Tute' | 'Answers';

export function ExamView({
  items,
  savedSet,
  doneSet,
  isAdmin,
  onOpen,
  onToggleSave,
  onToggleDone,
  onEdit,
}: Props) {
  const [tab, setTab] = useState<ExamTab>('Past Paper');
  const [subject, setSubject] = useState('');

  const counts = useMemo(() => {
    const scoped = subject ? items.filter((r) => r.subject === subject) : items;
    return {
      'Past Paper': scoped.filter((r) => r.kind === 'Past Paper').length,
      OSPE: scoped.filter((r) => r.kind === 'OSPE').length,
      Spot: scoped.filter((r) => r.kind === 'Spot').length,
      Tute: scoped.filter((r) => r.kind === 'Tute').length,
      Answers: scoped.filter((r) => r.answer).length,
    };
  }, [items, subject]);

  const list = useMemo(() => {
    return items
      .filter((r) => (!subject || r.subject === subject))
      .filter((r) => (tab === 'Answers' ? r.answer : r.kind === tab))
      .sort(orderResources);
  }, [items, subject, tab]);

  const tabs: ReadonlyArray<{ id: ExamTab; label: string }> = [
    { id: 'Past Paper', label: 'Past Papers' },
    { id: 'OSPE', label: 'OSPE' },
    { id: 'Spot', label: 'Spots' },
    { id: 'Tute', label: 'Tutes' },
    { id: 'Answers', label: 'Answer Keys' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Exam centre
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Past papers, OSPEs, spotters, tutorials, and marking keys in one focused workspace.
          </p>
        </div>

        <select
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 outline-none focus:border-teal-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
          aria-label="Filter exam resources by subject"
        >
          <option value="">All subjects</option>
          {SUBJECTS.map((s) => (
            <option key={s.code} value={s.code}>
              {s.label}
            </option>
          ))}
        </select>
      </div>

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 rounded-xl border px-3.5 text-xs font-semibold transition ${
                active
                  ? 'border-teal-600 bg-teal-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0f1729] dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <span>{t.label}</span>
              <span className={`font-mono text-[11px] tabular-nums ${active ? 'text-teal-100' : 'text-slate-400'}`}>
                {counts[t.id]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0f1729]">
        {list.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-slate-500 dark:text-slate-400">
            No items found for this subject and exam category.
          </div>
        ) : (
          list.slice(0, 150).map((item) => (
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
          ))
        )}
        {list.length > 150 && (
          <div className="border-t border-slate-100 px-4 py-3 text-center text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Showing first 150 of {list.length} items. Narrow by subject or search in Resource Explorer.
          </div>
        )}
      </div>
    </div>
  );
}
