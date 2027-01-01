import { useEffect, useState, type FormEvent } from 'react';
import {
  Archive,
  CheckCircle2,
  ExternalLink,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  deleteDoc,
  doc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import type {
  CloudResourceDoc,
  PortalResource,
  ResourceKind,
  SubjectCode,
} from '../types/resource';
import {
  ALLOWED_KINDS,
  ALLOWED_SUBJECTS,
  DOC_ID_PATTERN,
  OPTIONAL_URL_PATTERN,
  RESOURCE_LIMITS,
  URL_PATTERN,
} from '../types/resource';
import {
  ALL_SUGGESTED_TOPICS,
  buildDriveDownloadUrl,
  inferFormatFromName,
  isFolderUrl,
  safeHttpUrl,
  stableResourceDocId,
  SUBJECTS,
  TERMS,
} from '../lib/classify';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  PRIMARY_ADMIN_EMAIL,
} from '../lib/firebase';

interface Props {
  user: User | null;
  isAdmin: boolean;
  cloudDocs: CloudResourceDoc[];
  editingItem: PortalResource | null;
  onClearEditing: () => void;
  onToast: (msg: string, tone?: 'ok' | 'err') => void;
}

interface FormState {
  docId: string;
  isOverride: boolean;
  existsInCloud: boolean;
  name: string;
  subject: SubjectCode;
  kind: ResourceKind;
  term: number;
  batch: string;
  topic: string;
  subTopic: string;
  viewUrl: string;
  downloadUrl: string;
  format: string;
  meta: string;
  asideReason: string;
  status: 'active' | 'archived';
}

const EMPTY_FORM: FormState = {
  docId: '',
  isOverride: false,
  existsInCloud: false,
  name: '',
  subject: 'Gross',
  kind: 'Notes',
  term: 1,
  batch: '',
  topic: '',
  subTopic: '',
  viewUrl: '',
  downloadUrl: '',
  format: 'PDF',
  meta: '',
  asideReason: '',
  status: 'active',
};

const FORMAT_OPTIONS = ['PDF', 'PPTX', 'DOCX', 'Video', 'Audio', 'Image', 'Folder', 'Other file'];

export function AdminPanel({
  user,
  isAdmin,
  cloudDocs,
  editingItem,
  onClearEditing,
  onToast,
}: Props) {
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [listFilter, setListFilter] = useState<'all' | 'active' | 'archived'>('all');

  useEffect(() => {
    if (editingItem) {
      const existing = cloudDocs.find((d) => d.id === (editingItem.overrideDocId || editingItem.key));
      setForm({
        docId: existing?.id || editingItem.key,
        isOverride: editingItem.source === 'bundled' || !!existing?.isOverride,
        existsInCloud: !!existing,
        name: editingItem.name,
        subject: editingItem.subject,
        kind: editingItem.kind,
        term: editingItem.term || 0,
        batch: editingItem.batch || '',
        topic: editingItem.topic || '',
        subTopic: editingItem.sub || '',
        viewUrl: editingItem.view,
        downloadUrl: editingItem.download || '',
        format: editingItem.format || 'PDF',
        meta: editingItem.meta || '',
        asideReason: editingItem.asideReason || '',
        status: existing?.status || 'active',
      });
      setErrorMsg('');
    }
  }, [editingItem, cloudDocs]);

  const handleSignIn = async () => {
    setErrorMsg('');
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onToast('Signed in successfully');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled.';
      setErrorMsg(msg);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      onToast('Signed out from Admin');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to sign out.');
    }
  };

  const handleViewUrlChange = (val: string) => {
    setForm((prev) => {
      const folder = isFolderUrl(val);
      const autoDl = prev.downloadUrl ? prev.downloadUrl : buildDriveDownloadUrl(val);
      return {
        ...prev,
        viewUrl: val,
        downloadUrl: folder ? '' : autoDl,
        kind: folder ? 'Folder' : prev.kind,
        format: folder ? 'Folder' : prev.format,
      };
    });
  };

  const validateAndNormalize = (f: FormState) => {
    const name = f.name.trim().slice(0, RESOURCE_LIMITS.NAME_MAX);
    const viewUrl = f.viewUrl.trim().slice(0, RESOURCE_LIMITS.URL_MAX);
    const downloadUrl = f.downloadUrl.trim().slice(0, RESOURCE_LIMITS.URL_MAX);
    const batch = f.batch.trim().slice(0, RESOURCE_LIMITS.BATCH_MAX);
    const topic = f.topic.trim().slice(0, RESOURCE_LIMITS.TOPIC_MAX);
    const subTopic = f.subTopic.trim().slice(0, RESOURCE_LIMITS.SUBTOPIC_MAX);
    const format = f.format.trim().slice(0, RESOURCE_LIMITS.FORMAT_MAX);
    const meta = f.meta.trim().slice(0, RESOURCE_LIMITS.META_MAX);
    const asideReason = f.asideReason.trim().slice(0, RESOURCE_LIMITS.ASIDE_MAX);
    const term = Math.min(5, Math.max(0, Math.round(Number(f.term) || 0)));

    if (!name) return { error: 'Please enter a resource title.' };
    if (!URL_PATTERN.test(viewUrl) || !safeHttpUrl(viewUrl)) {
      return { error: 'Please enter a valid https:// or http:// link.' };
    }
    if (downloadUrl && (!OPTIONAL_URL_PATTERN.test(downloadUrl) || !safeHttpUrl(downloadUrl))) {
      return { error: 'Download URL must be empty or start with https:// or http://.' };
    }
    if (!ALLOWED_SUBJECTS.includes(f.subject)) return { error: 'Invalid subject.' };
    if (!ALLOWED_KINDS.includes(f.kind)) return { error: 'Invalid resource type.' };

    const rawId = f.docId || stableResourceDocId(viewUrl);
    const docId = DOC_ID_PATTERN.test(rawId) && rawId.length <= RESOURCE_LIMITS.ID_MAX
      ? rawId
      : stableResourceDocId(viewUrl);

    return {
      docId,
      payload: {
        name,
        subject: f.subject,
        kind: f.kind,
        batch,
        term,
        topic: topic || 'Other',
        subTopic,
        viewUrl,
        downloadUrl,
        meta,
        format: format || inferFormatFromName(name, isFolderUrl(viewUrl) ? 'Folder' : 'PDF'),
        asideReason,
        status: f.status,
        isOverride: f.isOverride,
      },
    };
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !isAdmin) return;
    setErrorMsg('');

    const checked = validateAndNormalize(form);
    if ('error' in checked) {
      setErrorMsg(checked.error || 'Invalid input.');
      return;
    }

    setSaving(true);
    const path = `resources/${checked.docId}`;
    try {
      const ref = doc(db, 'resources', checked.docId);
      if (form.existsInCloud) {
        await updateDoc(ref, {
          ...checked.payload,
          updatedAt: serverTimestamp(),
        });
        onToast('Resource updated live');
      } else {
        await setDoc(ref, {
          ...checked.payload,
          authorUid: user.uid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        onToast(form.isOverride ? 'Catalog override saved live' : 'New link published live');
      }
      setForm(EMPTY_FORM);
      onClearEditing();
    } catch (err) {
      try {
        handleFirestoreError(err, form.existsInCloud ? OperationType.UPDATE : OperationType.CREATE, path);
      } catch (wrapped) {
        setErrorMsg(wrapped instanceof Error ? wrapped.message : 'Failed to save link.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveToggle = async (item: CloudResourceDoc) => {
    if (!user || !isAdmin) return;
    const nextStatus = item.status === 'active' ? 'archived' : 'active';
    const path = `resources/${item.id}`;
    try {
      await updateDoc(doc(db, 'resources', item.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      onToast(nextStatus === 'archived' ? 'Hidden from students' : 'Restored to live catalog');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.UPDATE, path);
      } catch (wrapped) {
        setErrorMsg(wrapped instanceof Error ? wrapped.message : 'Update failed.');
      }
    }
  };

  const handleDelete = async (item: CloudResourceDoc) => {
    if (!user || !isAdmin) return;
    const path = `resources/${item.id}`;
    try {
      await deleteDoc(doc(db, 'resources', item.id));
      if (form.docId === item.id) {
        setForm(EMPTY_FORM);
        onClearEditing();
      }
      onToast('Entry removed');
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.DELETE, path);
      } catch (wrapped) {
        setErrorMsg(wrapped instanceof Error ? wrapped.message : 'Delete failed.');
      }
    }
  };

  const handleBulkAdd = async () => {
    if (!user || !isAdmin) return;
    const lines = bulkText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return;

    setBulkBusy(true);
    setErrorMsg('');
    let added = 0;
    let skipped = 0;

    try {
      for (const line of lines.slice(0, 50)) {
        const parts = line.split('|').map((p) => p.trim());
        if (parts.length < 2) {
          skipped++;
          continue;
        }
        const [title, url] = parts;
        const safeUrl = safeHttpUrl(url);
        if (!title || !safeUrl) {
          skipped++;
          continue;
        }
        const folder = isFolderUrl(safeUrl);
        const docId = stableResourceDocId(safeUrl);
        const path = `resources/${docId}`;
        try {
          await setDoc(doc(db, 'resources', docId), {
            name: title.slice(0, RESOURCE_LIMITS.NAME_MAX),
            subject: form.subject,
            kind: folder ? 'Folder' : form.kind,
            batch: form.batch.trim().slice(0, RESOURCE_LIMITS.BATCH_MAX),
            term: Math.min(5, Math.max(0, Number(form.term) || 0)),
            topic: form.topic.trim().slice(0, RESOURCE_LIMITS.TOPIC_MAX) || 'Other',
            subTopic: form.subTopic.trim().slice(0, RESOURCE_LIMITS.SUBTOPIC_MAX),
            viewUrl: safeUrl.slice(0, RESOURCE_LIMITS.URL_MAX),
            downloadUrl: folder ? '' : buildDriveDownloadUrl(safeUrl).slice(0, RESOURCE_LIMITS.URL_MAX),
            meta: '',
            format: folder ? 'Folder' : inferFormatFromName(title, form.format || 'PDF'),
            asideReason: '',
            status: 'active',
            isOverride: false,
            authorUid: user.uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          added++;
        } catch (err) {
          skipped++;
          console.error('Bulk row failed:', path, err);
        }
      }
      onToast(`Added ${added} links${skipped ? ` (${skipped} skipped)` : ''}`);
      if (added > 0) {
        setBulkText('');
        setBulkOpen(false);
      }
    } finally {
      setBulkBusy(false);
    }
  };

  const loadCloudDocForEdit = (docItem: CloudResourceDoc) => {
    setForm({
      docId: docItem.id,
      isOverride: docItem.isOverride,
      existsInCloud: true,
      name: docItem.name,
      subject: docItem.subject,
      kind: docItem.kind,
      term: docItem.term,
      batch: docItem.batch,
      topic: docItem.topic,
      subTopic: docItem.subTopic,
      viewUrl: docItem.viewUrl,
      downloadUrl: docItem.downloadUrl,
      format: docItem.format,
      meta: docItem.meta,
      asideReason: docItem.asideReason,
      status: docItem.status,
    });
    setErrorMsg('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Sign-in gate when not authenticated as Admin
  if (!user) {
    return (
      <div className="mx-auto max-w-md py-8">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm sm:p-8 dark:border-slate-800 dark:bg-[#0f1729]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 dark:bg-teal-950/70 dark:text-teal-300">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h2 className="mt-4 font-display text-xl font-bold text-slate-900 dark:text-white">
            Admin sign-in
          </h2>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            Students do not need an account to browse or open links. Sign in with your verified Google account to add or update resources live on <span className="font-semibold text-slate-700 dark:text-slate-200">mdrive.live</span>.
          </p>

          <button
            type="button"
            disabled={authBusy}
            onClick={() => void handleSignIn()}
            className="mt-6 flex w-full min-h-[48px] items-center justify-center gap-2 rounded-2xl bg-teal-600 px-5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            <span>{authBusy ? 'Signing in...' : 'Continue with Google'}</span>
          </button>

          {errorMsg && (
            <p className="mt-4 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              {errorMsg}
            </p>
          )}
          <p className="mt-4 text-[11px] text-slate-400 dark:text-slate-500">
            Protected by Google Sign-In &amp; Firestore rules (no password hardcoded in public source code).
          </p>
        </div>
      </div>
    );
  }

  // Signed in, but not an authorized admin account
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md py-8">
        <div className="rounded-3xl border border-amber-200 bg-white p-6 text-center dark:border-amber-900/60 dark:bg-[#0f1729]">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Admin access required
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Signed in as <span className="font-semibold">{user.email}</span>. Only the authorized admin account ({PRIMARY_ADMIN_EMAIL}) can publish or modify live links.
          </p>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>
    );
  }

  const filteredCloud = cloudDocs.filter((d) =>
    listFilter === 'all' ? true : d.status === listFilter,
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Admin link manager
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Signed in as {user.email} · Changes sync live to all students.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setBulkOpen((v) => !v)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Upload className="h-4 w-4" />
            Bulk paste
          </button>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200">
          <span className="break-words">{errorMsg}</span>
          <button type="button" onClick={() => setErrorMsg('')} aria-label="Dismiss error">
            <X className="h-4 w-4 shrink-0" />
          </button>
        </div>
      )}

      {/* Bulk add box */}
      {bulkOpen && (
        <section className="rounded-2xl border border-teal-200/80 bg-white p-4 sm:p-5 dark:border-teal-900/60 dark:bg-[#0f1729]">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Bulk add links
            </h3>
            <button
              type="button"
              onClick={() => setBulkOpen(false)}
              className="text-slate-400 hover:text-slate-600"
              aria-label="Close bulk add"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            One link per line as <code className="font-mono">Title | https://drive.google.com/...</code> (uses Subject, Type, Term, Batch &amp; Topic selected in the form below). Up to 50 lines per batch.
          </p>
          <textarea
            value={bulkText}
            onChange={(e) => setBulkText(e.target.value)}
            rows={5}
            placeholder={'Thorax Lecture 01.pdf | https://drive.google.com/file/d/...\nThorax OSPE Slides.pptx | https://drive.google.com/file/d/...'}
            className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <div className="mt-3 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBulkOpen(false)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={bulkBusy || !bulkText.trim()}
              onClick={() => void handleBulkAdd()}
              className="min-h-[40px] rounded-xl bg-teal-600 px-4 text-xs font-semibold text-white hover:bg-teal-700 disabled:opacity-50"
            >
              {bulkBusy ? 'Publishing...' : 'Publish all lines'}
            </button>
          </div>
        </section>
      )}

      {/* Add / Edit Resource Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="rounded-2xl border border-slate-200/80 bg-white p-4 sm:p-6 space-y-4 dark:border-slate-800 dark:bg-[#0f1729]"
      >
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {form.existsInCloud
              ? 'Update live resource'
              : form.isOverride
                ? 'Override bundled catalog item'
                : 'Add new resource link'}
          </h3>
          {(form.docId || form.name || form.viewUrl) && (
            <button
              type="button"
              onClick={() => {
                setForm(EMPTY_FORM);
                onClearEditing();
              }}
              className="inline-flex min-h-[34px] items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset form
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Google Drive / Resource URL *
            </label>
            <input
              type="url"
              required
              maxLength={RESOURCE_LIMITS.URL_MAX}
              value={form.viewUrl}
              onChange={(e) => handleViewUrlChange(e.target.value)}
              placeholder="https://drive.google.com/file/d/..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Resource title *
            </label>
            <input
              type="text"
              required
              maxLength={RESOURCE_LIMITS.NAME_MAX}
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              placeholder="e.g. Brachial Plexus Revision Notes.pdf"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Subject
            </label>
            <select
              value={form.subject}
              onChange={(e) => setForm((p) => ({ ...p, subject: e.target.value as SubjectCode }))}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {SUBJECTS.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Type
            </label>
            <select
              value={form.kind}
              onChange={(e) => setForm((p) => ({ ...p, kind: e.target.value as ResourceKind }))}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {ALLOWED_KINDS.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Term
            </label>
            <select
              value={form.term}
              onChange={(e) => setForm((p) => ({ ...p, term: Number(e.target.value) }))}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {TERMS.map((t, i) => (
                <option key={t} value={i}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Format
            </label>
            <select
              value={form.format}
              onChange={(e) => setForm((p) => ({ ...p, format: e.target.value }))}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              {FORMAT_OPTIONS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Topic / system
            </label>
            <input
              type="text"
              list="mbbs-topics-list"
              maxLength={RESOURCE_LIMITS.TOPIC_MAX}
              value={form.topic}
              onChange={(e) => setForm((p) => ({ ...p, topic: e.target.value }))}
              placeholder="e.g. Upper limb, CVS, Past papers"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <datalist id="mbbs-topics-list">
              {ALL_SUGGESTED_TOPICS.map((t) => (
                <option key={t} value={t} />
              ))}
            </datalist>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Batch (optional)
            </label>
            <input
              type="text"
              maxLength={RESOURCE_LIMITS.BATCH_MAX}
              value={form.batch}
              onChange={(e) => setForm((p) => ({ ...p, batch: e.target.value }))}
              placeholder="e.g. 43rd"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Subtopic (optional)
            </label>
            <input
              type="text"
              maxLength={RESOURCE_LIMITS.SUBTOPIC_MAX}
              value={form.subTopic}
              onChange={(e) => setForm((p) => ({ ...p, subTopic: e.target.value }))}
              placeholder="e.g. Heart & pericardium"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Direct download URL (auto-filled for Drive files)
            </label>
            <input
              type="url"
              maxLength={RESOURCE_LIMITS.URL_MAX}
              value={form.downloadUrl}
              onChange={(e) => setForm((p) => ({ ...p, downloadUrl: e.target.value }))}
              placeholder="https://drive.google.com/uc?export=download&id=..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Folder path / notes metadata (optional)
            </label>
            <input
              type="text"
              maxLength={RESOURCE_LIMITS.META_MAX}
              value={form.meta}
              onChange={(e) => setForm((p) => ({ ...p, meta: e.target.value }))}
              placeholder="e.g. 2026-03-10 | 14.2 MB | Gross Anatomy/43rd/Thorax.pdf"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          {form.existsInCloud && (
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Visibility status
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({ ...p, status: e.target.value as 'active' | 'archived' }))
                }
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 px-3 text-sm text-slate-900 outline-none focus:border-teal-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="active">Active (visible to students)</option>
                <option value="archived">Archived (hidden from students)</option>
              </select>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-teal-600 px-5 text-sm font-semibold text-white transition hover:bg-teal-700 disabled:opacity-60"
          >
            {form.existsInCloud ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Plus className="h-4 w-4" />
            )}
            <span>
              {saving
                ? 'Saving...'
                : form.existsInCloud
                  ? 'Save changes'
                  : 'Publish link live'}
            </span>
          </button>
        </div>
      </form>

      {/* Managed Cloud Records List */}
      <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#0f1729]">
        <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
              Live-managed links ({filteredCloud.length})
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Additions, edits, and hidden overrides synced on top of the 3,728-item base catalog.
            </p>
          </div>
          <div className="flex gap-1.5">
            {(['all', 'active', 'archived'] as const).map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setListFilter(f)}
                className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold capitalize transition ${
                  listFilter === f
                    ? 'bg-slate-900 text-white dark:bg-teal-600'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {filteredCloud.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No live-managed entries yet. Add your first link above — students will see it immediately without signing in.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {filteredCloud.map((item) => {
              const safeHref = safeHttpUrl(item.viewUrl);
              return (
                <div
                  key={item.id}
                  className="flex flex-col gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`truncate text-sm font-semibold ${
                          item.status === 'archived'
                            ? 'text-slate-400 line-through'
                            : 'text-slate-900 dark:text-white'
                        }`}
                      >
                        {item.name}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      {item.subject} · {item.topic} · {item.kind}
                      {item.batch ? ` · ${item.batch}` : ''}
                      {item.status === 'archived' ? ' · Hidden' : ''}
                      {item.isOverride ? ' · Override' : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {safeHref && (
                      <a
                        href={safeHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Open link"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => loadCloudDocForEdit(item)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-teal-700 dark:hover:bg-slate-800 dark:hover:text-teal-300"
                      title="Edit"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleArchiveToggle(item)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 hover:text-amber-600 dark:hover:bg-slate-800"
                      title={item.status === 'active' ? 'Hide from students' : 'Restore'}
                    >
                      {item.status === 'active' ? (
                        <Archive className="h-4 w-4" />
                      ) : (
                        <RotateCcw className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                      title="Delete permanently"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
