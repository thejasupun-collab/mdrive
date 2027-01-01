import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import type { PortalResource } from '../types/resource';
import { SUBJECTS, TERMS, nat, orderResources, subjectLabel, topicRank } from '../lib/classify';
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

export function TopicsView({
  items,
  savedSet,
  doneSet,
  isAdmin,
  onOpen,
  onToggleSave,
  onToggleDone,
  onEdit,
}: Props) {
  const [openKeys, setOpenKeys] = useState<Set<string>>(() => new Set(['t:1']));

  const toggle = (key: string) => {
    setOpenKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const termsTree = useMemo(() => {
    const byTerm = new Map<number, PortalResource[]>();
    for (const r of items) {
      const t = r.term || 0;
      const list = byTerm.get(t) ?? [];
      list.push(r);
      byTerm.set(t, list);
    }
    const order = [1, 2, 3, 4, 5, 0];
    return order
      .filter((t) => byTerm.has(t))
      .map((t) => ({
        term: t,
        label: t === 0 ? 'Mixed / cross-term' : TERMS[t],
        items: (byTerm.get(t) ?? []).slice().sort(orderResources),
      }));
  }, [items]);

  const countDone = (list: PortalResource[]) => list.filter((x) => doneSet.has(x.view)).length;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Explore by topic
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Follow the 2nd MBBS syllabus by term, subject, topic, and subtopic.
        </p>
      </div>

      <div className="space-y-3">
        {termsTree.map(({ term, label, items: tItems }) => {
          const tKey = `t:${term}`;
          const tOpen = openKeys.has(tKey);

          const bySubj = new Map<string, PortalResource[]>();
          for (const r of tItems) {
            const list = bySubj.get(r.subject) ?? [];
            list.push(r);
            bySubj.set(r.subject, list);
          }
          const subjectsSorted = Array.from(bySubj.entries()).sort(
            (a, b) =>
              SUBJECTS.findIndex((s) => s.code === a[0]) -
              SUBJECTS.findIndex((s) => s.code === b[0]),
          );

          return (
            <section
              key={tKey}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0f1729]"
            >
              <button
                type="button"
                onClick={() => toggle(tKey)}
                className="flex w-full min-h-[52px] items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40"
              >
                <span className="flex items-center gap-2.5 font-display text-sm font-bold text-slate-900 dark:text-white">
                  {tOpen ? (
                    <ChevronDown className="h-4 w-4 text-teal-600" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  )}
                  {label}
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {countDone(tItems) ? `${countDone(tItems)} done · ` : ''}
                  {tItems.length}
                </span>
              </button>

              {tOpen && (
                <div className="border-t border-slate-100 divide-y divide-slate-100 dark:border-slate-800 dark:divide-slate-800/70">
                  {subjectsSorted.map(([subj, sItems]) => {
                    const sKey = `${tKey}|s:${subj}`;
                    const sOpen = openKeys.has(sKey);

                    const byTopic = new Map<string, PortalResource[]>();
                    for (const r of sItems) {
                      const list = byTopic.get(r.topic) ?? [];
                      list.push(r);
                      byTopic.set(r.topic, list);
                    }
                    const topicsSorted = Array.from(byTopic.entries()).sort(
                      (a, b) => topicRank(a[0]) - topicRank(b[0]) || nat(a[0], b[0]),
                    );

                    return (
                      <div key={sKey}>
                        <button
                          type="button"
                          onClick={() => toggle(sKey)}
                          className="flex w-full min-h-[46px] items-center justify-between gap-3 pl-7 pr-4 py-2.5 text-left hover:bg-slate-50/80 dark:hover:bg-slate-800/30"
                        >
                          <span className="flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-100">
                            {sOpen ? (
                              <ChevronDown className="h-4 w-4 text-teal-600" />
                            ) : (
                              <ChevronRight className="h-4 w-4 text-slate-400" />
                            )}
                            {subjectLabel(subj)}
                          </span>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                            {countDone(sItems) ? `${countDone(sItems)} / ` : ''}
                            {sItems.length}
                          </span>
                        </button>

                        {sOpen && (
                          <div className="bg-slate-50/50 dark:bg-slate-950/30 divide-y divide-slate-100 dark:divide-slate-800/60">
                            {topicsSorted.map(([topic, topItems]) => {
                              const pKey = `${sKey}|p:${topic}`;
                              const pOpen = openKeys.has(pKey);
                              return (
                                <div key={pKey}>
                                  <button
                                    type="button"
                                    onClick={() => toggle(pKey)}
                                    className="flex w-full min-h-[44px] items-center justify-between gap-3 pl-12 pr-4 py-2 text-left hover:bg-slate-100/70 dark:hover:bg-slate-800/30"
                                  >
                                    <span className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                                      {pOpen ? (
                                        <ChevronDown className="h-3.5 w-3.5 text-teal-600" />
                                      ) : (
                                        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                                      )}
                                      {topic}
                                    </span>
                                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                      {topItems.length}
                                    </span>
                                  </button>
                                  {pOpen && (
                                    <div className="bg-white dark:bg-[#0f1729] border-t border-slate-100 dark:border-slate-800">
                                      {topItems.map((item) => (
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
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
