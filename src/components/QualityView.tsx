import { useMemo } from 'react';
import { ArrowRight } from 'lucide-react';
import type { PortalResource } from '../types/resource';
import { computeLinkAudit } from '../lib/classify';

interface Props {
  items: PortalResource[];
  onInspectFlagged: () => void;
}

export function QualityView({ items, onInspectFlagged }: Props) {
  const audit = useMemo(() => computeLinkAudit(items), [items]);
  const formatMismatch = useMemo(() => items.filter((r) => r.formatMismatch).length, [items]);
  const needsRename = useMemo(() => items.filter((r) => r.rename).length, [items]);
  const missingBatch = useMemo(() => items.filter((r) => !r.batch).length, [items]);
  const setAside = useMemo(() => items.filter((r) => r.aside).length, [items]);
  const liveCloud = useMemo(() => items.filter((r) => r.source === 'cloud').length, [items]);

  const metrics = [
    { label: 'Total catalog items', value: audit.total.toLocaleString(), note: `${liveCloud} live-managed in cloud` },
    { label: 'Unique Drive / doc IDs', value: audit.unique.toLocaleString(), note: `${audit.missingId} without extracted ID` },
    { label: 'Download IDs verified', value: audit.matched.toLocaleString(), note: `of ${audit.driveFiles.toLocaleString()} Drive files` },
    { label: 'Format label mismatches', value: formatMismatch.toLocaleString(), note: 'File extension differs from raw tag' },
    { label: 'Generic filenames', value: needsRename.toLocaleString(), note: 'e.g. IMG-, Screenshot, WhatsApp' },
    { label: 'Set-aside books/system', value: setAside.toLocaleString(), note: `${missingBatch.toLocaleString()} missing batch tag` },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Data quality report
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          Automatic audit of the catalog and Drive link integrity without altering original records.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-[#0f1729]"
          >
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              {m.label}
            </div>
            <div className="mt-1.5 font-display text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
              {m.value}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {m.note}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#0f1729]">
        <div>
          <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
            Source link audit
          </h3>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {audit.files.toLocaleString()} files ({audit.native.toLocaleString()} Docs/Slides/Forms) · {audit.folders.toLocaleString()} folders · {audit.mismatched} mismatched download IDs
          </p>
        </div>
        {formatMismatch > 0 && (
          <button
            type="button"
            onClick={onInspectFlagged}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            Inspect format mismatches
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}
