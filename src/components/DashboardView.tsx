import { ArrowRight, BookOpen, FileCheck2, FolderOpen, Microscope, PlayCircle } from 'lucide-react';
import type { PortalResource, SubjectCode, ViewId } from '../types/resource';
import { SUBJECTS, cleanName, safeHttpUrl, subjectLabel } from '../lib/classify';
import { ResourceRow } from './ResourceRow';

interface Props {
  resources: PortalResource[];
  recentUrls: string[];
  savedSet: Set<string>;
  doneSet: Set<string>;
  isAdmin: boolean;
  onJumpSubject: (subject: SubjectCode) => void;
  onJumpKind: (kind: string, answerOnly?: boolean) => void;
  onSelectView: (v: ViewId) => void;
  onOpen: (item: PortalResource) => void;
  onToggleSave: (url: string) => void;
  onToggleDone: (url: string) => void;
  onEdit?: (item: PortalResource) => void;
}

export function DashboardView({
  resources,
  recentUrls,
  savedSet,
  doneSet,
  isAdmin,
  onJumpSubject,
  onJumpKind,
  onSelectView,
  onOpen,
  onToggleSave,
  onToggleDone,
  onEdit,
}: Props) {
  const activeResources = resources.filter((r) => !r.aside);
  const pastPapers = activeResources.filter((r) => r.kind === 'Past Paper').length;
  const videos = activeResources.filter((r) => r.kind === 'Kuppi / Video').length;
  const ospeAndSpots = activeResources.filter((r) => r.kind === 'OSPE' || r.kind === 'Spot').length;
  const cloudUpdates = activeResources.filter((r) => r.source === 'cloud').length;
  const totalDone = activeResources.filter((r) => doneSet.has(r.view)).length;

  const recentItems = recentUrls
    .map((url) => resources.find((r) => r.view === url))
    .filter((x): x is PortalResource => !!x)
    .slice(0, 6);

  const quickActions = [
    {
      title: 'Past Papers',
      subtitle: `${pastPapers.toLocaleString()} papers & reviews`,
      icon: FileCheck2,
      action: () => onJumpKind('Past Paper'),
    },
    {
      title: 'OSPE & Spots',
      subtitle: `${ospeAndSpots.toLocaleString()} practical stations`,
      icon: Microscope,
      action: () => onSelectView('exam'),
    },
    {
      title: 'Kuppi & Videos',
      subtitle: `${videos.toLocaleString()} recorded sessions`,
      icon: PlayCircle,
      action: () => onJumpKind('Kuppi / Video'),
    },
    {
      title: 'Drive Folders',
      subtitle: 'Browse original folder tree',
      icon: FolderOpen,
      action: () => onSelectView('folders'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Compact Hero Summary Band */}
      <section className="rounded-3xl bg-gradient-to-br from-teal-700 via-teal-800 to-slate-900 p-5 text-white shadow-sm sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-teal-200/90">
              2nd MBBS Study Library · mdrive.live
            </p>
            <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight sm:text-3xl">
              Study smarter. Find faster.
            </h2>
            <p className="mt-1.5 max-w-xl text-sm text-teal-100/85">
              Search in English or Sinhala across {activeResources.length.toLocaleString()} organized Drive notes, videos, spots, and past papers.
            </p>
          </div>
          <div className="flex items-center gap-6 border-t border-white/15 pt-4 sm:border-t-0 sm:pt-0">
            <div>
              <div className="font-display text-2xl font-bold tabular-nums">
                {activeResources.length.toLocaleString()}
              </div>
              <div className="text-xs text-teal-200/80">Resources</div>
            </div>
            <div>
              <div className="font-display text-2xl font-bold tabular-nums">
                {totalDone.toLocaleString()}
              </div>
              <div className="text-xs text-teal-200/80">Completed</div>
            </div>
            {cloudUpdates > 0 && (
              <div>
                <div className="font-display text-2xl font-bold tabular-nums">
                  {cloudUpdates}
                </div>
                <div className="text-xs text-teal-200/80">Live added</div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Subjects Grid with completion progress */}
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Subjects
          </h3>
          <button
            type="button"
            onClick={() => onSelectView('topics')}
            className="inline-flex min-h-[36px] items-center gap-1 text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
          >
            Browse syllabus
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {SUBJECTS.map((s) => {
            const subItems = activeResources.filter((r) => r.subject === s.code);
            const subDone = subItems.filter((r) => doneSet.has(r.view)).length;
            const pct = subItems.length ? Math.round((subDone / subItems.length) * 100) : 0;
            const notesCount = subItems.filter((r) => r.kind === 'Notes' || r.kind === 'Tute').length;
            const examCount = subItems.filter((r) =>
              ['Past Paper', 'OSPE', 'Spot'].includes(r.kind),
            ).length;

            return (
              <button
                key={s.code}
                type="button"
                onClick={() => onJumpSubject(s.code)}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition hover:border-teal-300 hover:shadow-sm active:scale-[0.99] dark:border-slate-800 dark:bg-[#0f1729] dark:hover:border-teal-700"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span
                      className="flex h-9 w-9 items-center justify-center rounded-xl text-white font-display text-xs font-bold"
                      style={{ backgroundColor: s.accent }}
                    >
                      {s.short.slice(0, 2).toUpperCase()}
                    </span>
                    <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 tabular-nums">
                      {subItems.length}
                    </span>
                  </div>
                  <div className="mt-3 font-display text-sm font-bold text-slate-900 dark:text-white group-hover:text-teal-700 dark:group-hover:text-teal-400">
                    {s.label}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {notesCount} notes · {examCount} exams
                  </div>
                </div>
                <div className="mt-4">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: s.accent }}
                    />
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                    <span>{subDone} done</span>
                    <span>{pct}%</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Quick Access */}
      <section>
        <h3 className="mb-3 font-display text-base font-bold text-slate-900 dark:text-white">
          Quick access
        </h3>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.title}
                type="button"
                onClick={qa.action}
                className="flex min-h-[76px] flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-4 text-left transition hover:border-slate-300 active:scale-[0.99] dark:border-slate-800 dark:bg-[#0f1729] dark:hover:border-slate-700"
              >
                <Icon className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                <div className="mt-3">
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    {qa.title}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {qa.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recently opened */}
      <section className="rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0f1729] overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Recently opened
          </h3>
          {recentItems.length > 0 && (
            <button
              type="button"
              onClick={() => onSelectView('recent')}
              className="text-xs font-semibold text-teal-700 hover:underline dark:text-teal-400"
            >
              View all
            </button>
          )}
        </div>
        {recentItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
            <BookOpen className="h-8 w-8 text-slate-300 dark:text-slate-600" />
            <p className="mt-2.5 text-sm font-medium text-slate-600 dark:text-slate-300">
              No resources opened yet
            </p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Open any note, video, or paper and it will appear here for quick access.
            </p>
          </div>
        ) : (
          <div>
            {recentItems.map((item) => (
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
      </section>

      {/* Recently added live updates if any */}
      {cloudUpdates > 0 && (
        <section className="rounded-2xl border border-teal-200/70 bg-white dark:border-teal-900/50 dark:bg-[#0f1729] overflow-hidden">
          <div className="border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Latest admin updates
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Newly added or updated links synced live across all devices
            </p>
          </div>
          {activeResources
            .filter((r) => r.source === 'cloud')
            .slice(0, 5)
            .map((r) => {
              const safeHref = safeHttpUrl(r.view);
              return (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 last:border-b-0 dark:border-slate-800/70"
                >
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {cleanName(r.name)}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {subjectLabel(r.subject)} · {r.topic} · {r.kind}
                    </div>
                  </div>
                  {safeHref && (
                    <a
                      href={safeHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onOpen(r)}
                      className="shrink-0 rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white hover:bg-teal-700"
                    >
                      Open
                    </a>
                  )}
                </div>
              );
            })}
        </section>
      )}
    </div>
  );
}
