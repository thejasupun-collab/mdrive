import { Bookmark, Compass, GraduationCap, Home, Layers } from 'lucide-react';
import type { ViewId } from '../types/resource';

interface Props {
  view: ViewId;
  onSelectView: (v: ViewId) => void;
  savedCount: number;
}

export function MobileBottomNav({ view, onSelectView, savedCount }: Props) {
  const tabs: ReadonlyArray<{ id: ViewId; label: string; icon: typeof Home; count?: number }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'topics', label: 'Topics', icon: Layers },
    { id: 'exam', label: 'Exam', icon: GraduationCap },
    { id: 'saved', label: 'Saved', icon: Bookmark, count: savedCount },
  ];

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200/90 bg-white/95 backdrop-blur-md pb-safe lg:hidden dark:border-slate-800/90 dark:bg-[#0d1424]/95"
    >
      <div className="grid grid-cols-5 h-[58px] items-center">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = view === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onSelectView(tab.id)}
              className={`relative flex h-full min-h-[44px] flex-col items-center justify-center gap-0.5 transition active:scale-95 ${
                active
                  ? 'text-teal-700 dark:text-teal-400'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon className="h-[20px] w-[20px]" strokeWidth={active ? 2.3 : 1.8} />
                {tab.count ? (
                  <span className="absolute -top-1 -right-2.5 font-mono text-[9px] font-bold leading-none text-teal-600 dark:text-teal-400 tabular-nums">
                    {tab.count > 99 ? '99+' : tab.count}
                  </span>
                ) : null}
              </span>
              <span className={`text-[10px] tracking-tight ${active ? 'font-semibold' : 'font-medium'}`}>
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
