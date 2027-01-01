export type SubjectCode = 'Gross' | 'Histo' | 'Embryo' | 'Physiology' | 'Biochemistry';

export type ResourceKind =
  | 'Kuppi / Video'
  | 'Past Paper'
  | 'Notes'
  | 'Spot'
  | 'Other'
  | 'Tute'
  | 'OSPE'
  | 'Folder';

export type ViewId =
  | 'home'
  | 'explore'
  | 'topics'
  | 'folders'
  | 'exam'
  | 'saved'
  | 'recent'
  | 'quality'
  | 'admin';

export type RawResourceTuple = [
  string, // 0: name
  string, // 1: subject
  string, // 2: kind
  string, // 3: batch
  number, // 4: term
  string, // 5: topic
  string, // 6: viewUrl
  string, // 7: downloadUrl
  string, // 8: meta
  string, // 9: rawFormat
  string, // 10: asideReason
  string, // 11: subTopic
];

export interface PortalResource {
  id: string;
  key: string;
  name: string;
  subject: SubjectCode;
  kind: ResourceKind;
  rawKind: string;
  rawFormat: string;
  batch: string;
  term: number;
  topic: string;
  sub: string;
  view: string;
  download: string;
  meta: string;
  format: string;
  formatMismatch: boolean;
  path: string;
  aside: boolean;
  asideReason: string;
  answer: boolean;
  size: string;
  date: string;
  rename: boolean;
  isKey: 0 | 1;
  sortKey: string;
  source: 'bundled' | 'cloud';
  overrideDocId?: string;
}

export interface CloudResourceDoc {
  id: string;
  name: string;
  subject: SubjectCode;
  kind: ResourceKind;
  batch: string;
  term: number;
  topic: string;
  subTopic: string;
  viewUrl: string;
  downloadUrl: string;
  meta: string;
  format: string;
  asideReason: string;
  status: 'active' | 'archived';
  isOverride: boolean;
  authorUid: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FilterState {
  subject: string;
  kind: string;
  format: string;
  batch: string;
  term: string;
  answer: boolean;
  aside: boolean;
  flagged: boolean;
  q: string;
  folder: string;
}

export interface LinkAuditSummary {
  total: number;
  unique: number;
  missingId: number;
  files: number;
  folders: number;
  matched: number;
  mismatched: number;
  native: number;
  driveFiles: number;
}

// Validation limits synced verbatim with firebase-blueprint.json & firestore.rules
export const RESOURCE_LIMITS = {
  NAME_MAX: 220,
  BATCH_MAX: 40,
  TOPIC_MAX: 120,
  SUBTOPIC_MAX: 120,
  URL_MAX: 500,
  META_MAX: 300,
  FORMAT_MAX: 40,
  ASIDE_MAX: 160,
  ID_MAX: 128,
} as const;

export const ALLOWED_SUBJECTS: readonly SubjectCode[] = [
  'Gross',
  'Histo',
  'Embryo',
  'Physiology',
  'Biochemistry',
] as const;

export const ALLOWED_KINDS: readonly ResourceKind[] = [
  'Kuppi / Video',
  'Past Paper',
  'Notes',
  'Spot',
  'Other',
  'Tute',
  'OSPE',
  'Folder',
] as const;

export const URL_PATTERN = /^https?:\/\/.+/;
export const OPTIONAL_URL_PATTERN = /^(|https?:\/\/.+)$/;
export const DOC_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
