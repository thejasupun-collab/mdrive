import { useRef } from 'react';
import {
  Bookmark,
  Clock,
  Compass,
  Download,
  FolderTree,
  GraduationCap,
  Home,
  Layers,
  Moon,
  ShieldCheck,
  ShieldAlert,
  Sun,
  Upload,
  X,
} from 'lucide-react';
import type { ViewId } from '../types/resource';
import { PWAInstallButton } from './PWAInstallButton';

interface Props {
  view: ViewId;
  onSelectView: (v: ViewId) => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  savedCount: number;
  doneCount: number;
  cloudCount: number;
  isAdmin: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => void;
}

interface NavItem {
  id: ViewId;
  label: string;
  icon: typeof Home;
  badge?: number;
}

export function Sidebar({
  view,
  onSelectView,
  theme,
  onToggleTheme,
  savedCount,
  doneCount,
  cloudCount,
  isAdmin,
  mobileOpen,
  onCloseMobile,
  onExportBackup,
  onImportBackup,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);

  const primaryNav: NavItem[] = [
    { id: 'home', label: 'Dashboard', icon: Home },
    { id: 'explore', label: 'Resource Explorer', icon: Compass },
    { id: 'topics', label: 'By Topic', icon: Layers },
    { id: 'folders', label: 'Drive Folders', icon: FolderTree },
    { id: 'exam', label: 'Exam Centre', icon: GraduationCap },
  ];

  const personalNav: NavItem[] = [
    { id: 'saved', label: 'Bookmarks', icon: Bookmark, badge: savedCount || undefined },
    { id: 'recent', label: 'Recently Opened', icon: Clock },
    { id: 'quality', label: 'Data Quality', icon: ShieldAlert },
  ];

  const handleNav = (id: ViewId) => {
    onSelectView(id);
    onCloseMobile();
  };

  const renderContent = (isDrawer: boolean) => (
    <div className="flex h-full flex-col">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 pt-5 pb-4">
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center gap-3 text-left"
        >
          <img
            src="/icon.svg"
            alt="MBBS Portal"
            className="h-9 w-9 rounded-xl shadow-sm"
          />
          <div className="min-w-0">
            <div className="font-display text-sm font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
              2nd MBBS Portal
            </div>
            <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
              mdrive.live
            </div>
          </div>
        </button>
        {isDrawer && (
          <button
            type="button"
            onClick={onCloseMobile}
            className="flex h-11 w-11 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Main links */}
      <nav className="flex-1 overflow-y-auto px-3 pb-4">
        <div className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Workspace
        </div>
        <div className="space-y-0.5">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex w-full min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
                  active
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <Icon className="h-[18px] w-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>

        <div className="mt-5 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Study Space
        </div>
        <div className="space-y-0.5">
          {personalNav.map((item) => {
            const Icon = item.icon;
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`flex w-full min-h-[44px] items-center justify-between gap-2 rounded-xl px-3 text-sm font-medium transition ${
                  active
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-[18px] w-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Local study backup controls */}
        <div className="mt-5 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500">
          Device Backup
        </div>
        <div className="flex items-center gap-1.5 px-1">
          <button
            type="button"
            onClick={onExportBackup}
            className="flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Export bookmarks and completed items"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="flex flex-1 min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            title="Restore backup JSON"
          >
            <Upload className="h-3.5 w-3.5" />
            Restore
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onImportBackup(f);
              e.target.value = '';
            }}
          />
        </div>
        {doneCount > 0 && (
          <p className="mt-2 px-2 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {doneCount} completed · {savedCount} saved
          </p>
        )}
      </nav>

      {/* Bottom utilities + subtle side-menu Admin entry */}
      <div className="border-t border-slate-200/80 p-3 space-y-2 dark:border-slate-800/80">
        <PWAInstallButton />

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex flex-1 min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-xs font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Toggle theme"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
          </button>

          <button
            type="button"
            onClick={() => handleNav('admin')}
            className={`flex flex-1 min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition ${
              view === 'admin'
                ? 'border-teal-600 bg-teal-600 text-white'
                : isAdmin
                  ? 'border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
            }`}
          >
            <ShieldCheck className="h-4 w-4 shrink-0" />
            <span>{isAdmin ? 'Admin' : 'Admin'}</span>
          </button>
        </div>

        {cloudCount > 0 && (
          <p className="text-center text-[11px] text-slate-400 dark:text-slate-500 tabular-nums">
            {cloudCount} live-synced updates
          </p>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-slate-200/80 bg-white dark:border-slate-800/80 dark:bg-[#0d1424]">
        {renderContent(false)}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[84vw] bg-white shadow-2xl dark:bg-[#0d1424]">
            {renderContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
