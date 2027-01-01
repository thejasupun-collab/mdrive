import { useCallback, useEffect, useMemo, useState } from 'react';
import { Menu, Search, X } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  limit,
  onSnapshot,
  query,
  where,
} from 'firebase/firestore';
import type {
  CloudResourceDoc,
  FilterState,
  PortalResource,
  RawResourceTuple,
  SubjectCode,
  ViewId,
} from './types/resource';
import {
  buildBundledResource,
  buildSearchQuery,
  buildVocab,
  mergeCatalog,
  nat,
  orderResources,
  scoreResource,
} from './lib/classify';
import {
  auth,
  db,
  handleFirestoreError,
  isAuthorizedAdmin,
  OperationType,
  testConnection,
} from './lib/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PWAInstallButton } from './components/PWAInstallButton';
import { Sidebar } from './components/Sidebar';
import { MobileBottomNav } from './components/MobileBottomNav';
import { DashboardView } from './components/DashboardView';
import { ExplorerView } from './components/ExplorerView';
import { TopicsView } from './components/TopicsView';
import { FoldersView } from './components/FoldersView';
import { ExamView } from './components/ExamView';
import { QualityView } from './components/QualityView';
import { AdminPanel } from './components/AdminPanel';

const EMPTY_FILTERS: FilterState = {
  subject: '',
  kind: '',
  format: '',
  batch: '',
  term: '',
  answer: false,
  aside: false,
  flagged: false,
  q: '',
  folder: '',
};

const VALID_VIEWS = new Set<ViewId>([
  'home',
  'explore',
  'topics',
  'folders',
  'exam',
  'saved',
  'recent',
  'quality',
  'admin',
]);

function readLocalArray(key: string): string[] {
  try {
    const raw = localStorage.getItem(`mbbs_${key}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function readLocalTheme(): 'dark' | 'light' {
  try {
    const raw = localStorage.getItem('mbbs_theme');
    if (raw === 'light' || raw === '"light"') return 'light';
    return 'dark';
  } catch {
    return 'dark';
  }
}

function PortalApp() {
  const [view, setView] = useState<ViewId>(() => {
    const h = window.location.hash.replace(/^#/, '') as ViewId;
    return VALID_VIEWS.has(h) ? h : 'home';
  });
  const [theme, setTheme] = useState<'dark' | 'light'>(readLocalTheme);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [bundled, setBundled] = useState<PortalResource[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState('');

  const [cloudDocs, setCloudDocs] = useState<CloudResourceDoc[]>([]);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [savedUrls, setSavedUrls] = useState<string[]>(() => readLocalArray('saved'));
  const [doneUrls, setDoneUrls] = useState<string[]>(() => readLocalArray('done'));
  const [recentUrls, setRecentUrls] = useState<string[]>(() => readLocalArray('recent'));
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS);
  const [editingItem, setEditingItem] = useState<PortalResource | null>(null);
  const [toast, setToast] = useState<{ msg: string; tone: 'ok' | 'err' } | null>(null);

  const showToast = useCallback((msg: string, tone: 'ok' | 'err' = 'ok') => {
    setToast({ msg, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.msg === msg ? null : curr));
    }, 3200);
  }, []);

  // Apply Tailwind v4 class-based dark mode
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('mbbs_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  // Persist bookmarks, completed, recent locally
  useEffect(() => {
    try { localStorage.setItem('mbbs_saved', JSON.stringify(savedUrls)); } catch { /* ignore */ }
  }, [savedUrls]);
  useEffect(() => {
    try { localStorage.setItem('mbbs_done', JSON.stringify(doneUrls)); } catch { /* ignore */ }
  }, [doneUrls]);
  useEffect(() => {
    try { localStorage.setItem('mbbs_recent', JSON.stringify(recentUrls)); } catch { /* ignore */ }
  }, [recentUrls]);

  // Hash navigation sync
  useEffect(() => {
    const onHash = () => {
      const h = window.location.hash.replace(/^#/, '') as ViewId;
      if (VALID_VIEWS.has(h)) setView(h);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const selectView = useCallback((v: ViewId) => {
    setView(v);
    if (window.location.hash !== `#${v}`) {
      try {
        window.history.pushState(null, '', `#${v}`);
      } catch {
        // ignore history error
      }
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Boot Firestore connection check & auth listener
  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (u) => {
      setAuthUser(u);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load bundled 3,728 resources JSON (cached offline by Workbox!)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch('/data/resources.json');
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const raw = (await res.json()) as RawResourceTuple[];
        if (!active) return;
        const parsed = raw.map((tuple, idx) => buildBundledResource(tuple, idx));
        setBundled(parsed);
        setLoadingCatalog(false);
      } catch (err) {
        if (!active) return;
        setCatalogError(err instanceof Error ? err.message : 'Unable to load catalog.');
        setLoadingCatalog(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Live Firestore listener for public catalog additions/overrides (no login required for students!)
  useEffect(() => {
    if (!authReady) return;
    const path = 'resources';
    const q = query(
      collection(db, path),
      where('status', 'in', ['active', 'archived']),
      limit(500),
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows: CloudResourceDoc[] = snap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: String(data.name ?? ''),
            subject: data.subject ?? 'Gross',
            kind: data.kind ?? 'Other',
            batch: String(data.batch ?? ''),
            term: Number(data.term ?? 0),
            topic: String(data.topic ?? 'Other'),
            subTopic: String(data.subTopic ?? ''),
            viewUrl: String(data.viewUrl ?? ''),
            downloadUrl: String(data.downloadUrl ?? ''),
            meta: String(data.meta ?? ''),
            format: String(data.format ?? ''),
            asideReason: String(data.asideReason ?? ''),
            status: data.status === 'archived' ? 'archived' : 'active',
            isOverride: Boolean(data.isOverride),
            authorUid: String(data.authorUid ?? ''),
            createdAt: data.createdAt,
            updatedAt: data.updatedAt,
          };
        });
        setCloudDocs(rows);
      },
      (err) => {
        handleFirestoreError(err, OperationType.LIST, path);
      },
    );
    return unsub;
  }, [authReady]);

  const isAdmin = isAuthorizedAdmin(authUser);

  // Merge cloud live overrides over base catalog
  const allResources = useMemo(() => mergeCatalog(bundled, cloudDocs), [bundled, cloudDocs]);
  const vocab = useMemo(() => buildVocab(allResources), [allResources]);

  const savedSet = useMemo(() => new Set(savedUrls), [savedUrls]);
  const doneSet = useMemo(() => new Set(doneUrls), [doneUrls]);

  const filteredItems = useMemo(() => {
    let list = allResources.filter(
      (x) =>
        (filters.aside || view === 'saved' || view === 'recent' || !x.aside) &&
        (!filters.subject || x.subject === filters.subject) &&
        (!filters.kind || x.kind === filters.kind) &&
        (!filters.format || x.format === filters.format) &&
        (!filters.batch || x.batch === filters.batch) &&
        (!filters.term || String(x.term) === filters.term) &&
        (!filters.answer || x.answer) &&
        (!filters.flagged || x.formatMismatch),
    );
    if (view === 'saved') {
      list = list.filter((x) => savedSet.has(x.view));
    } else if (view === 'recent') {
      list = list
        .filter((x) => recentUrls.includes(x.view))
        .sort((a, b) => recentUrls.indexOf(a.view) - recentUrls.indexOf(b.view));
    }
    if (filters.folder && view === 'explore') {
      list = list.filter((x) => `${x.path}/`.startsWith(`${filters.folder}/`));
    }
    if (!filters.q.trim()) {
      return view === 'recent' ? list : list.slice().sort(orderResources);
    }
    const tokens = buildSearchQuery(filters.q, vocab);
    if (!tokens.length) return list;
    return list
      .map((x) => ({ x, score: scoreResource(x, tokens) }))
      .filter((entry) => entry.score > 0)
      .sort(
        (a, b) =>
          b.score - a.score || nat(a.x.sortKey, b.x.sortKey) || a.x.isKey - b.x.isKey,
      )
      .map((entry) => entry.x);
  }, [allResources, filters, view, savedSet, recentUrls, vocab]);

  const handleOpenResource = useCallback((item: PortalResource) => {
    setRecentUrls((prev) => [item.view, ...prev.filter((u) => u !== item.view)].slice(0, 40));
  }, []);

  const handleToggleSave = useCallback((url: string) => {
    setSavedUrls((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [url, ...prev],
    );
  }, []);

  const handleToggleDone = useCallback((url: string) => {
    setDoneUrls((prev) =>
      prev.includes(url) ? prev.filter((u) => u !== url) : [url, ...prev],
    );
  }, []);

  const handleEditItem = useCallback(
    (item: PortalResource) => {
      setEditingItem(item);
      selectView('admin');
    },
    [selectView],
  );

  const handleExportBackup = useCallback(() => {
    const payload = JSON.stringify({ saved: savedUrls, done: doneUrls, exportedAt: new Date().toISOString() }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mbbs-portal-backup.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported');
  }, [savedUrls, doneUrls, showToast]);

  const handleImportBackup = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result)) as { saved?: unknown; done?: unknown };
          const s = Array.isArray(parsed.saved)
            ? parsed.saved.filter((x): x is string => typeof x === 'string')
            : [];
          const d = Array.isArray(parsed.done)
            ? parsed.done.filter((x): x is string => typeof x === 'string')
            : [];
          setSavedUrls(Array.from(new Set([...s, ...savedUrls])));
          setDoneUrls(Array.from(new Set([...d, ...doneUrls])));
          showToast(`Restored ${s.length} saved & ${d.length} completed`);
        } catch {
          showToast('Invalid backup JSON file', 'err');
        }
      };
      reader.readAsText(file);
    },
    [savedUrls, doneUrls, showToast],
  );

  const updateFilter = useCallback((patch: Partial<FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
  }, []);

  const handleSearchInput = (val: string) => {
    setFilters((prev) => ({ ...prev, q: val }));
    if (val.trim() && view !== 'explore' && view !== 'saved' && view !== 'recent') {
      selectView('explore');
    }
  };

  const activeCatalogCount = useMemo(
    () => allResources.filter((r) => !r.aside).length,
    [allResources],
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090e1a] dark:text-slate-100">
      <OfflineIndicator />

      <Sidebar
        view={view}
        onSelectView={selectView}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        savedCount={savedUrls.length}
        doneCount={doneUrls.length}
        cloudCount={cloudDocs.filter((d) => d.status === 'active').length}
        isAdmin={isAdmin}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onExportBackup={handleExportBackup}
        onImportBackup={handleImportBackup}
      />

      {/* Main content shell */}
      <div className="lg:pl-64 flex min-h-screen flex-col">
        {/* Compact sticky top app bar (56px mobile height respects <=15% sticky budget) */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/92 backdrop-blur-md pt-safe dark:border-slate-800/80 dark:bg-[#090e1a]/92">
          <div className="mx-auto flex h-14 max-w-7xl items-center gap-2.5 px-3 sm:px-6">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-slate-700 hover:bg-slate-100 lg:hidden dark:text-slate-200 dark:hover:bg-slate-800"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative flex-1 min-w-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={filters.q}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder={`Search ${activeCatalogCount ? activeCatalogCount.toLocaleString() : '2nd MBBS'} notes, papers, Sinhala/English...`}
                className="w-full min-h-[40px] rounded-xl border border-slate-200 bg-slate-100/75 pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-teal-500 focus:bg-white dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-[#0f1729]"
                aria-label="Search resources"
              />
              {filters.q && (
                <button
                  type="button"
                  onClick={() => setFilters((p) => ({ ...p, q: '' }))}
                  className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="hidden sm:block shrink-0">
              <PWAInstallButton compact />
            </div>
          </div>
        </header>

        {/* Scrollable view workspace */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-5 pb-24 sm:px-6 lg:pb-10">
          {loadingCatalog ? (
            <div className="space-y-4">
              <div className="h-32 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/60" />
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-28 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/60"
                  />
                ))}
              </div>
            </div>
          ) : catalogError ? (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-200">
              Failed to load study catalog: {catalogError}
            </div>
          ) : (
            <>
              {view === 'home' && (
                <DashboardView
                  resources={allResources}
                  recentUrls={recentUrls}
                  savedSet={savedSet}
                  doneSet={doneSet}
                  isAdmin={isAdmin}
                  onJumpSubject={(subject: SubjectCode) => {
                    setFilters({ ...EMPTY_FILTERS, subject });
                    selectView('explore');
                  }}
                  onJumpKind={(kind: string, answerOnly?: boolean) => {
                    setFilters({ ...EMPTY_FILTERS, kind, answer: !!answerOnly });
                    selectView('explore');
                  }}
                  onSelectView={selectView}
                  onOpen={handleOpenResource}
                  onToggleSave={handleToggleSave}
                  onToggleDone={handleToggleDone}
                  onEdit={handleEditItem}
                />
              )}

              {view === 'explore' && (
                <ExplorerView
                  title="Resource Explorer"
                  subtitle="Filter by subject, type, format, batch, term, or search in English and Sinhala."
                  items={filteredItems}
                  allResources={allResources}
                  filters={filters}
                  savedSet={savedSet}
                  doneSet={doneSet}
                  isAdmin={isAdmin}
                  onUpdateFilter={updateFilter}
                  onResetFilters={resetFilters}
                  onOpen={handleOpenResource}
                  onToggleSave={handleToggleSave}
                  onToggleDone={handleToggleDone}
                  onEdit={handleEditItem}
                />
              )}

              {view === 'topics' && (
                <TopicsView
                  items={allResources.filter((r) => !r.aside)}
                  savedSet={savedSet}
                  doneSet={doneSet}
                  isAdmin={isAdmin}
                  onOpen={handleOpenResource}
                  onToggleSave={handleToggleSave}
                  onToggleDone={handleToggleDone}
                  onEdit={handleEditItem}
                />
              )}

              {view === 'folders' && (
                <FoldersView
                  items={allResources.filter((r) => !r.aside)}
                  onOpenFolder={(folderPath) => {
                    setFilters({ ...EMPTY_FILTERS, folder: folderPath });
                    selectView('explore');
                  }}
                />
              )}

              {view === 'exam' && (
                <ExamView
                  items={allResources.filter((r) => !r.aside)}
                  savedSet={savedSet}
                  doneSet={doneSet}
                  isAdmin={isAdmin}
                  onOpen={handleOpenResource}
                  onToggleSave={handleToggleSave}
                  onToggleDone={handleToggleDone}
                  onEdit={handleEditItem}
                />
              )}

              {view === 'saved' && (
                <ExplorerView
                  title="Bookmarks"
                  subtitle="Saved locally on this device for quick revision."
                  items={filteredItems}
                  allResources={allResources}
                  filters={filters}
                  savedSet={savedSet}
                  doneSet={doneSet}
                  isAdmin={isAdmin}
                  showFilters={false}
                  onUpdateFilter={updateFilter}
                  onResetFilters={resetFilters}
                  onOpen={handleOpenResource}
                  onToggleSave={handleToggleSave}
                  onToggleDone={handleToggleDone}
                  onEdit={handleEditItem}
                />
              )}

              {view === 'recent' && (
                <ExplorerView
                  title="Recently opened"
                  subtitle="Latest resources opened from this browser."
                  items={filteredItems}
                  allResources={allResources}
                  filters={filters}
                  savedSet={savedSet}
                  doneSet={doneSet}
                  isAdmin={isAdmin}
                  showFilters={false}
                  onUpdateFilter={updateFilter}
                  onResetFilters={resetFilters}
                  onOpen={handleOpenResource}
                  onToggleSave={handleToggleSave}
                  onToggleDone={handleToggleDone}
                  onEdit={handleEditItem}
                />
              )}

              {view === 'quality' && (
                <QualityView
                  items={allResources}
                  onInspectFlagged={() => {
                    setFilters({ ...EMPTY_FILTERS, flagged: true });
                    selectView('explore');
                  }}
                />
              )}

              {view === 'admin' && (
                <AdminPanel
                  user={authUser}
                  isAdmin={isAdmin}
                  cloudDocs={cloudDocs}
                  editingItem={editingItem}
                  onClearEditing={() => setEditingItem(null)}
                  onToast={showToast}
                />
              )}
            </>
          )}
        </main>
      </div>

      <MobileBottomNav
        view={view}
        onSelectView={selectView}
        savedCount={savedUrls.length}
      />

      {/* Lightweight toast notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-lg lg:bottom-6 ${
            toast.tone === 'err'
              ? 'bg-rose-600 text-white'
              : 'bg-slate-900 text-white dark:bg-teal-600'
          }`}
        >
          {toast.msg}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <PortalApp />
    </ErrorBoundary>
  );
}
