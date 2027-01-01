import {
  Bookmark,
  Check,
  Download,
  ExternalLink,
  FileAudio,
  FileImage,
  FileSpreadsheet,
  FileText,
  Folder,
  Pencil,
  Video,
} from 'lucide-react';
import type { PortalResource } from '../types/resource';
import { cleanName, safeHttpUrl, subjectAccent, subjectLabel, TERMS } from '../lib/classify';

interface Props {
  item: PortalResource;
  saved: boolean;
  done: boolean;
  isAdmin: boolean;
  layout?: 'list' | 'grid';
  onOpen: (item: PortalResource) => void;
  onToggleSave: (url: string) => void;
  onToggleDone: (url: string) => void;
  onEdit?: (item: PortalResource) => void;
}

function formatIcon(item: PortalResource) {
  const f = item.format.toLowerCase();
  if (item.kind === 'Folder' || f === 'folder') return Folder;
  if (f === 'video') return Video;
  if (f === 'audio') return FileAudio;
  if (f === 'image') return FileImage;
  if (f === 'pptx') return FileSpreadsheet;
  return FileText;
}

export function ResourceRow({
  item,
  saved,
  done,
  isAdmin,
  layout = 'list',
  onOpen,
  onToggleSave,
  onToggleDone,
  onEdit,
}: Props) {
  const Icon = formatIcon(item);
  const title = cleanName(item.name);
  const viewHref = safeHttpUrl(item.view);
  const dlHref = safeHttpUrl(item.download);
  const accent = subjectAccent(item.subject);

  const metaParts: string[] = [
    subjectLabel(item.subject),
    item.topic,
    item.kind,
  ];
  if (item.term > 0 && TERMS[item.term]) metaParts.push(TERMS[item.term]);
  if (item.batch) metaParts.push(item.batch);
  if (item.format) metaParts.push(item.format);
  if (item.size) metaParts.push(`${item.size} MB`);
  if (item.date) metaParts.push(item.date);

  if (layout === 'grid') {
    return (
      <article
        className={`flex h-full flex-col justify-between rounded-2xl border bg-white p-4 transition dark:bg-[#0f1729] ${
          done
            ? 'border-teal-200/80 dark:border-teal-900/60'
            : 'border-slate-200/80 hover:border-slate-300 dark:border-slate-800/80 dark:hover:border-slate-700'
        }`}
      >
        <div>
          <div className="flex items-start justify-between gap-2">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${accent}18`, color: accent }}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div className="flex items-center gap-0.5">
              {isAdmin && onEdit && (
                <button
                  type="button"
                  onClick={() => onEdit(item)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-teal-700 dark:hover:bg-slate-800 dark:hover:text-teal-300"
                  aria-label="Edit resource"
                  title="Edit resource"
                >
                  <Pencil className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => onToggleDone(item.view)}
                className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
                  done
                    ? 'bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                }`}
                aria-label={done ? 'Mark as not done' : 'Mark as done'}
              >
                <Check className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onToggleSave(item.view)}
                className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${
                  saved
                    ? 'bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400'
                    : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
                }`}
                aria-label={saved ? 'Remove bookmark' : 'Bookmark resource'}
              >
                <Bookmark className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>

          <h3 className="mt-3 text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100 line-clamp-2">
            {title}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">
            {metaParts.slice(0, 4).join(' · ')}
            {item.source === 'cloud' ? ' · Updated' : ''}
            {item.answer ? ' · Answers' : ''}
          </p>
        </div>

        <div className="mt-4 flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-800/70">
          {viewHref && (
            <a
              href={viewHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onOpen(item)}
              className="flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-teal-600 px-3 text-xs font-semibold text-white transition hover:bg-teal-700"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open
            </a>
          )}
          {dlHref && (
            <a
              href={dlHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onOpen(item)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              aria-label="Download"
              title="Direct download"
            >
              <Download className="h-4 w-4" />
            </a>
          )}
        </div>
      </article>
    );
  }

  return (
    <article
      className={`group flex flex-col gap-2.5 border-b border-slate-100 px-3 py-3.5 transition sm:flex-row sm:items-center sm:justify-between sm:px-4 dark:border-slate-800/80 ${
        done
          ? 'bg-teal-50/40 dark:bg-teal-950/15'
          : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/35'
      }`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <div
          className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
          style={{ backgroundColor: `${accent}16`, color: accent }}
        >
          <Icon className="h-[18px] w-[18px]" />
        </div>
        <div className="min-w-0 flex-1">
          {viewHref ? (
            <a
              href={viewHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onOpen(item)}
              className="block text-sm font-semibold leading-snug text-slate-900 transition hover:text-teal-700 dark:text-slate-100 dark:hover:text-teal-400 break-words"
            >
              {title}
            </a>
          ) : (
            <span className="block text-sm font-semibold leading-snug text-slate-900 dark:text-slate-100 break-words">
              {title}
            </span>
          )}
          <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span>{metaParts.join(' · ')}</span>
            {item.answer && (
              <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                · Answer key
              </span>
            )}
            {item.source === 'cloud' && (
              <span className="font-semibold text-teal-700 dark:text-teal-400">
                · Live update
              </span>
            )}
            {item.aside && (
              <span className="text-amber-700 dark:text-amber-400">
                · Set aside
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-end gap-1 pl-13 sm:pl-2 shrink-0">
        {isAdmin && onEdit && (
          <button
            type="button"
            onClick={() => onEdit(item)}
            className="flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-slate-100 hover:text-teal-700 dark:hover:bg-slate-800 dark:hover:text-teal-300"
            aria-label="Edit resource"
            title="Edit resource"
          >
            <Pencil className="h-4 w-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => onToggleDone(item.view)}
          className={`flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-xl transition ${
            done
              ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/60 dark:text-teal-300'
              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
          }`}
          aria-label={done ? 'Mark as not done' : 'Mark as done'}
          title={done ? 'Completed' : 'Mark as done'}
        >
          <Check className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onToggleSave(item.view)}
          className={`flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-xl transition ${
            saved
              ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/50 dark:text-amber-300'
              : 'text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200'
          }`}
          aria-label={saved ? 'Remove bookmark' : 'Bookmark resource'}
          title={saved ? 'Saved' : 'Bookmark'}
        >
          <Bookmark className="h-4 w-4" fill={saved ? 'currentColor' : 'none'} />
        </button>
        {dlHref && (
          <a
            href={dlHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onOpen(item)}
            className="flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
            aria-label="Download file"
            title="Direct download"
          >
            <Download className="h-4 w-4" />
          </a>
        )}
        {viewHref && (
          <a
            href={viewHref}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onOpen(item)}
            className="inline-flex min-h-[44px] sm:min-h-[36px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white transition hover:bg-teal-700 dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <span>Open</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </article>
  );
}
