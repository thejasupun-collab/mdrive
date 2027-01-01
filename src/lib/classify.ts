import type {
  CloudResourceDoc,
  LinkAuditSummary,
  PortalResource,
  RawResourceTuple,
  ResourceKind,
  SubjectCode,
} from '../types/resource';
import { ALLOWED_KINDS, ALLOWED_SUBJECTS } from '../types/resource';

export const SUBJECTS: ReadonlyArray<{ code: SubjectCode; label: string; short: string; accent: string }> = [
  { code: 'Gross', label: 'Gross Anatomy', short: 'Gross', accent: '#0d9488' },
  { code: 'Histo', label: 'Histology', short: 'Histo', accent: '#7c3aed' },
  { code: 'Embryo', label: 'Embryology', short: 'Embryo', accent: '#e11d48' },
  { code: 'Physiology', label: 'Physiology', short: 'Physio', accent: '#2563eb' },
  { code: 'Biochemistry', label: 'Biochemistry', short: 'Biochem', accent: '#d97706' },
];

export const TERMS = [
  'Mixed / no term',
  '1st term',
  '2nd term',
  '3rd term',
  '4th term',
  '5th term',
] as const;

export const KINDS_ORDER: readonly ResourceKind[] = [
  'Kuppi / Video',
  'Notes',
  'Tute',
  'Past Paper',
  'OSPE',
  'Spot',
  'Folder',
  'Other',
];

const TOPIC_ORDER = Array.from(new Set([
  'General anatomy and bones', 'Upper limb', 'Thorax', 'Abdomen', 'Lower limb',
  'Pelvis and perineum', 'Head, neck and eye', 'Neuroanatomy',
  'General histology', 'CVS, GIT and respiratory histology',
  'Renal, blood and lymphoid histology', 'Endocrine, reproductive and eye histology',
  'Neuro histology', 'General embryology and limbs', 'CVS, GIT and respiratory embryology',
  'Urogenital embryology', 'Genetics', 'Head and neck embryology', 'CNS embryology',
  'Body fluids and membranes', 'Nerve, muscle and ANS', 'CVS', 'Respiratory', 'GIT',
  'Blood', 'Immune', 'Renal', 'Endocrine and diabetes', 'Reproductive', 'Neurophysiology',
  'Biomolecules and enzymes', 'Metabolism, digestion and nutrition',
  'Haem, iron, bilirubin, liver and lipids', 'Hormones, diabetes and molecular',
  'Neurochemistry', 'General embryology', 'Body cavities & diaphragm', 'Limbs',
  'Skin', 'Blood & lymphoid', 'Urinary', 'Genital system', 'Urogenital (urinary + genital)',
  'Male reproductive', 'Female reproductive', 'Endocrine', 'Head & neck',
  'Nervous system', 'CNS', 'Combined systems', 'Whole subject (mixed)',
  'Past papers', 'Model & revision papers', 'Classified questions', 'OSPE', 'Spots',
  'Viva', 'Tutorials & revision', 'Textbooks & atlases', 'Guides & timetables',
  'Unsorted (rename needed)',
]));

export const SYS_ORDER = [
  'General histology', 'General embryology', 'Limbs', 'Body cavities & diaphragm',
  'CVS', 'Respiratory', 'GIT', 'Skin', 'Blood & lymphoid', 'Urinary',
  'Genital system', 'Urogenital (urinary + genital)', 'Male reproductive',
  'Female reproductive', 'Endocrine', 'Head & neck', 'Nervous system', 'CNS',
  'Genetics', 'Combined systems', 'Whole subject (mixed)', 'Spots',
];

const TERM_OF: Record<string, number> = {
  'General anatomy and bones': 1,
  'Upper limb': 1,
  'Biomolecules and enzymes': 1,
  'Body fluids and membranes': 1,
  'Nerve, muscle and ANS': 1,
  'Thorax': 2,
  'Abdomen': 2,
  'CVS': 2,
  'Lower limb': 3,
  'Pelvis and perineum': 3,
  'Head, neck and eye': 4,
  'Neuroanatomy': 5,
};

const TOPIC_FIX: ReadonlyArray<[string, RegExp, string]> = [
  ['Biochemistry', /cell biology|proteins?[- ]\d|nucleic acid|transport across/i, 'Biomolecules and enzymes'],
  ['Biochemistry', /gallstone|jaundice|emphysema/i, 'Haem, iron, bilirubin, liver and lipids'],
  ['Biochemistry', /protein biosynthesis/i, 'Hormones, diabetes and molecular'],
  ['Gross', /general arrangement of cns|\bcns\b|\btracts?\b/i, 'Neuroanatomy'],
  ['Gross', /tongue|palate|dural venous/i, 'Head, neck and eye'],
  ['Gross', /urogenital|reproductive/i, 'Pelvis and perineum'],
  ['Gross', /gi anatomy|git for/i, 'Abdomen'],
  ['Gross', /back_?spine|medical terminology/i, 'General anatomy and bones'],
  ['Physiology', /starling|reference range/i, 'Body fluids and membranes'],
  ['Physiology', /excite.?contract/i, 'Nerve, muscle and ANS'],
  ['Physiology', /haemoglobin|hdfn|osmotic fragility|pcv|red cell|bt and ct/i, 'Blood'],
  ['Physiology', /\bcsf\b/i, 'Neurophysiology'],
];

const COLLECTIONS: ReadonlyArray<[string, RegExp]> = [
  ['Textbooks & atlases', /edition|\batlas|ganong|guyton|harper|davidson|oxford|hutchison|harrison|kumar and clark|snell|netter|chaurasia|cunningham|grant.?s|gray.?s|moore|medical e-?books|medical text ?books|\b\d+(st|nd|rd|th) ed\b|kulkarni|last.?s anatomy|anaesthetists/i],
  ['Guides & timetables', /schedule|handbook|timetable|how to (pass|answer)|preface|\bshc\b|statistics/i],
  ['Viva', /viva/i],
  ['Classified questions', /classifi|essay collection|definition book|\bsbr\b/i],
  ['OSPE', /ospe/i],
  ['Spots', /\bspots?\b|spots/i],
  ['Model & revision papers', /mod(el|le) ?pa|model_?paper|modelpaper|model\s?\d|revision (paper|mcq|\d)|(half|full)[-_ ]?paper|marking|answer sheet|grand.?finale|week.*schedule|\bmcq\b|\bseq\b|essay/i],
  ['Past papers', /past ?pap|\bproper\b|paper coll|term pap|\bpp\b|papers?\b|repeat|review|20\d\d ?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)|^(anatomy )?20\d\d/i],
  ['Tutorials & revision', /tutorial|\btute|revis|revison|lecture|kuppi|practical/i],
];

const JUNK = /^(img-|null|screenshot|document from|whatsapp|zoom|template|to do|answer sheet$|mcq( \d)?$|essay$|[0-9a-f]{12,}|\d{6,}|20\d\d-\d\d-\d\d)|🕷/i;

const SERIES = new Set(['Spots', 'OSPE', 'Model & revision papers', 'Viva']);

const SYS: ReadonlyArray<[string, RegExp, number]> = [
  ['CVS', /cardiovascular|circulat|\bcvs\b|vascular|heart/i, 2],
  ['Respiratory', /respirat|respi\b|larynx|- rs$/i, 2],
  ['GIT', /gastro|\bgit?\b|accessory organs|midgut/i, 2],
  ['Skin', /\bskin\b/i, 2],
  ['Urinary', /urinary|urinery|renal/i, 3],
  ['Blood & lymphoid', /immune|lymph|reticulo|leuko|blood|haematology/i, 3],
  ['Endocrine', /endocrine/i, 4],
  ['Male reproductive', /\bmale\b/i, 4],
  ['Female reproductive', /female/i, 4],
  ['Genital system', /genital|reproductive/i, 3],
  ['Nervous system', /\bcns\b|neuro(?!.*muscle)/i, 5],
];

export const SYNONYMS: Record<string, string> = {
  bp: 'brachial plexus',
  cns: 'central nervous system',
  pns: 'peripheral nervous system',
  cvs: 'cardiovascular',
  git: 'gastrointestinal',
  ans: 'autonomic nervous system',
  ospe: 'ospe spotter practical',
  spotter: 'spot',
  mcq: 'multiple choice questions',
  seq: 'structured essay questions',
  gfr: 'glomerular filtration rate',
  ecg: 'electrocardiogram',
  eeg: 'electroencephalogram',
  'ව්‍යුහ විද්‍යාව': 'anatomy',
  'කායික විද්‍යාව': 'physiology',
  'ජෛව රසායන විද්‍යාව': 'biochemistry',
  'පටක විද්‍යාව': 'histology',
  'කලල විද්‍යාව': 'embryology',
  'රුධිරය': 'blood',
  'හෘදය': 'heart',
  'වකුගඩු': 'renal kidney',
  'මොළය': 'brain',
  'පසුගිය ප්‍රශ්න පත්‍ර': 'past paper',
};

const MONTHS = ['ja', 'fe', 'mar', 'ap', 'may', 'jun', 'jul', 'au', 'se', 'oc', 'no', 'de'];

export const nat = new Intl.Collator('en', { numeric: true, sensitivity: 'base' }).compare;

export function norm(s: unknown): string {
  return String(s ?? '')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^\p{L}\p{M}\p{N}\u200d]+/gu, ' ')
    .trim();
}

export function subjectLabel(code: string): string {
  return SUBJECTS.find((s) => s.code === code)?.label ?? code;
}

export function subjectAccent(code: string): string {
  return SUBJECTS.find((s) => s.code === code)?.accent ?? '#0d9488';
}

export function canonicalKind(s: string): ResourceKind {
  const n = norm(s);
  if (n === 'kuppi video') return 'Kuppi / Video';
  if (n === 'pastpaper' || n === 'past paper') return 'Past Paper';
  if (n === 'tute') return 'Tute';
  if (n === 'ospe') return 'OSPE';
  if (n === 'spot') return 'Spot';
  if (n === 'notes') return 'Notes';
  if (n === 'folder') return 'Folder';
  if ((ALLOWED_KINDS as readonly string[]).includes(s)) return s as ResourceKind;
  return 'Other';
}

function canonicalSubject(s: string): SubjectCode {
  if ((ALLOWED_SUBJECTS as readonly string[]).includes(s)) return s as SubjectCode;
  return 'Gross';
}

export function bare(s: string): string {
  return String(s)
    .replace(/^(PDF|PPTX|DOCX|FILE|VIDEO|JPG|JPEG|ZIP|PNG)\s+/i, '')
    .replace(/^⏱\s*(\d+h\s*)?(\d+m\s*)?(\d+s\s*)?/, '')
    .replace(/\.(pdf|pptx?|ppsx|docx?|mp4|mkv|jpe?g|png|zip|rar)$/i, '')
    .trim();
}

export function cleanName(s: string): string {
  return String(s || '')
    .replace(/^(PDF|PPTX|DOCX|FILE|VIDEO|JPG|JPEG|ZIP|PNG)\s*/i, '')
    .trim();
}

export function getExt(s: string): string {
  const m = String(s || '').match(/\.([a-z0-9]{1,6})(?:$|[?#])/i);
  return m ? m[1].toLowerCase() : '';
}

export function inferFormatFromName(name: string, fallback = ''): string {
  const e = getExt(name);
  if (e === 'pdf') return 'PDF';
  if (e === 'ppt' || e === 'pptx') return 'PPTX';
  if (e === 'doc' || e === 'docx') return 'DOCX';
  if (['mp4', 'mkv', 'mov', 'avi', 'webm', 'mpeg', 'mpg'].includes(e)) return 'Video';
  if (['mp3', 'm4a', 'wav', 'aac', 'ogg'].includes(e)) return 'Audio';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'heic'].includes(e)) return 'Image';
  if (['zip', 'rar', '7z'].includes(e)) return 'Other file';
  return fallback === 'Otherfile' ? 'Other file' : fallback || 'Other file';
}

function expectedFormat(name: string): string {
  const e = getExt(name);
  if (e === 'pdf') return 'PDF';
  if (e === 'ppt' || e === 'pptx') return 'PPTX';
  if (e === 'doc' || e === 'docx') return 'DOCX';
  if (['mp4', 'mkv', 'mov', 'avi', 'webm', 'mpeg', 'mpg'].includes(e)) return 'Video';
  if (['mp3', 'm4a', 'wav', 'aac', 'ogg'].includes(e)) return 'Audio';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp', 'bmp', 'heic'].includes(e)) return 'Image';
  if (['zip', 'rar', '7z'].includes(e)) return 'Other file';
  return '';
}

export function getPath(meta: string): string {
  const a = String(meta || '').split('|');
  const p = a.length > 2 ? a.slice(2).join('|').trim() : '';
  return p.replace(/^[^A-Za-z0-9]+/, '').trim();
}

export function isAnswerText(name: string, meta: string): boolean {
  return /(^|[^a-z])(answers?|answer key|ans sheet|with ans|with answers)([^a-z]|$)/i.test(
    `${name} ${meta}`.replace(/[_-]/g, ' '),
  );
}

/** Strict URL validator — allows only http: and https: URLs. */
export function safeHttpUrl(url: string): string | null {
  const trimmed = String(url || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function extractDriveId(url: string): string | null {
  const s = String(url || '');
  const m =
    s.match(/\/(?:file|presentation|document|spreadsheets|forms)\/d\/([^/?#]+)/) ||
    s.match(/\/drive\/folders\/([^/?#]+)/) ||
    s.match(/[?&]id=([^&#]+)/);
  return m?.[1] ?? null;
}

export function buildDriveDownloadUrl(viewUrl: string): string {
  if (/\/file\/d\/([^/?#]+)/.test(viewUrl)) {
    const id = extractDriveId(viewUrl);
    return id ? `https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}` : '';
  }
  return '';
}

export function isFolderUrl(url: string): boolean {
  return /\/drive\/folders\//.test(String(url || ''));
}

/** Produces a Firestore-safe document ID (matches ^[a-zA-Z0-9_-]+$, <= 128 chars). */
export function stableResourceDocId(viewUrl: string): string {
  const driveId = extractDriveId(viewUrl);
  if (driveId) {
    const cleaned = driveId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96);
    if (cleaned.length >= 6) return `drv_${cleaned}`;
  }
  // FNV-1a 64-bit-ish hash pair fallback for non-Drive URLs
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  const s = String(viewUrl || '').trim();
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `res_${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

function classify(r: PortalResource): void {
  const name = bare(r.name);
  const dirs = r.path ? r.path.split('/').slice(0, -1) : [];
  const nterm = `${name} ${dirs.join(' ')}`.match(/\b([1-5])(st|nd|rd|th) ?term/i);
  let topic = r.topic;
  if ((!topic || topic === 'Other') && /gross anatomy.*\bday\s*\d+/i.test(name)) {
    topic = 'Spots';
  }
  if ((!topic || topic === 'Other') && r.format === 'Video' && /^20\d\d-\d\d-\d\d/.test(name)) {
    topic = 'Unsorted (rename needed)';
  }
  if (!topic || topic === 'Other') {
    const hay = `${name} ${dirs.join(' ')}`;
    const fix = TOPIC_FIX.find((f) => f[0] === r.subject && f[1].test(hay));
    if (fix) {
      topic = fix[2];
    } else {
      const tries = [name, dirs.slice(-1).join(' '), dirs.slice(-2).join(' '), dirs.join(' ')];
      const textbook = /medical (e-?books|text ?books)/i.test(r.path);
      let hit = textbook ? COLLECTIONS[0] : undefined;
      for (const set of [COLLECTIONS.slice(0, 7), COLLECTIONS.slice(7)]) {
        for (const t of tries) {
          if (hit) break;
          hit = set.find((c) => c[1].test(t));
        }
      }
      topic = hit
        ? hit[0]
        : ({
            'Past Paper': 'Past papers',
            OSPE: 'OSPE',
            Spot: 'Spots',
            Tute: 'Tutorials & revision',
          } as Record<string, string>)[r.kind] || 'Unsorted (rename needed)';
    }
  }
  if (topic !== r.topic && TERM_OF[topic]) r.term = TERM_OF[topic];
  r.topic = topic;
  if (topic === 'Spots' && /anatomy.*\bday\s*\d+/i.test(name)) r.term = 0;
  if (!r.term && !(topic === 'Spots' && /\bday\s*\d+/i.test(name))) {
    r.term = nterm ? Number(nterm[1]) : TERM_OF[topic] || 0;
  }
  r.rename = JUNK.test(name);
  let k = name.toLowerCase().replace(/[_.\-–()]+/g, ' ');
  r.isKey = /\b(answers?|review|reviews|marking|explanation)\b/.test(k) ? 1 : 0;
  const day = k.match(/\bday\s*(\d+)/);
  k =
    day && /anatomy|histology/.test(k)
      ? `${/histology/.test(k) ? 'histology' : 'gross anatomy'} day ${day[1]}`
      : k.replace(/\b(answers?|reviews?|marking( scheme)?|explanation|questions?( only)?|with)\b/g, ' ');
  k = k.replace(
    /\b(20\d\d)\s+(january|february|march|april|may|june|july|august|september|october|octomber|november|december)\b/,
    (_, y, mo) => `${y} ${String(MONTHS.findIndex((p) => mo.startsWith(p)) + 1).padStart(2, '0')}`,
  );
  r.sortKey = k.replace(/\s+/g, ' ').trim() || name.toLowerCase();
}

function bySystem(r: PortalResource): void {
  if (r.subject !== 'Histo' && r.subject !== 'Embryo') return;
  const h = r.subject === 'Histo';
  const n = bare(r.name);
  const was = r.topic;
  const sub = r.sub.replace(/^\d+\.\s*/, '');
  const set = (t: string, term?: number, keepSub?: boolean) => {
    r.topic = t;
    if (term !== undefined) r.term = term;
    if (!keepSub) r.sub = '';
  };
  if (/^unsorted|^textbooks/i.test(was)) return;
  if (/langman|developing.?human|junqueira|wheater|medical.?genetics|lecture notes haematology/i.test(n)) {
    set('Textbooks & atlases');
    return;
  }
  if (was === 'Genetics' || /genetic/i.test(n)) {
    set('Genetics', 3);
    return;
  }
  let hit = SYS.filter((s) => s[1].test(n));
  if (hit.some((s) => /reproductive/.test(s[0]))) {
    hit = hit.filter((s) => s[0] !== 'Genital system');
  }
  if (/urogenital/i.test(n)) {
    set('Urogenital (urinary + genital)', 3);
    return;
  }
  if (/3rd to 8th week|general embryo.*(cavit|limb)/i.test(n)) {
    set('General embryology', 1);
    return;
  }
  if (!h) {
    if (/head|neck|pharyn|face|palate|teeth|tongue|\bear\b/i.test(n)) {
      set('Head & neck', 4);
      return;
    }
    if (hit.length < 2 && /diaphragm|body cavit/i.test(n) && !/^body cavities$/i.test(n)) {
      set('Body cavities & diaphragm', 2);
      return;
    }
    if (/body cavit.*respi/i.test(n) || /git and limbs/i.test(n)) {
      set('Combined systems', 2);
      return;
    }
  }
  if (hit.length > 1) {
    set('Combined systems', hit[0][2]);
    return;
  }
  if (!h && /bones and gi/i.test(n)) {
    set('Combined systems', 2);
    return;
  }
  if (h && /bone.*gi|bones and gi/i.test(n)) {
    set('Combined systems', 2);
    return;
  }
  if (hit.length) {
    const s = hit[0];
    let t = s[0];
    if (!h && t === 'Nervous system') t = 'CNS';
    set(t, !h && /reproductive|genital/i.test(t) ? 3 : s[2]);
    return;
  }
  if (!h) {
    if (/heart|fetal circulation|vascular/i.test(sub)) { set('CVS', 2); return; }
    if (/limb/i.test(sub) || /limb/i.test(n)) { set('Limbs', 1); return; }
    if (/CNS/.test(was)) { set('CNS', 5); return; }
    if (/urogenital/i.test(was)) { set('Genital system', 3); return; }
    if (/head and neck/i.test(was)) { set('Head & neck', 4); return; }
    if (was === 'General embryology and limbs') {
      const mixed = /classif|essay/i.test(n);
      set(mixed ? 'Whole subject (mixed)' : 'General embryology', mixed ? 0 : 1, !mixed);
      return;
    }
    set('Whole subject (mixed)', 0);
    return;
  }
  if (was === 'Neuro histology' || sub === 'Nervous tissue') {
    set('General histology', 1, true);
    return;
  }
  if (sub && was === 'General histology') {
    set('General histology', 1, true);
    return;
  }
  if (/epitheli|gland|connective|cartilage|muscle|junction|\bcell\b|microscop|staining|\brer\b|tissue types|tissue identification/i.test(n)) {
    set('General histology', 1);
    return;
  }
  if (/spot|slide|day \d|^histo(logy)? 0?\d( answers)?$|identification|points?\b|^\d\d? 4th/i.test(n) || was === 'Spots') {
    set('Spots', 0);
    return;
  }
  set('Whole subject (mixed)', 0);
}

export function buildBundledResource(x: RawResourceTuple, idx: number): PortalResource {
  const fmt = inferFormatFromName(x[0], x[9] || '');
  const exp = expectedFormat(x[0]);
  const rawFmtNorm = x[9] === 'Otherfile' ? 'Other file' : x[9] || '';
  const r: PortalResource = {
    id: `b_${idx}`,
    key: stableResourceDocId(x[6]),
    name: x[0],
    subject: canonicalSubject(x[1]),
    kind: canonicalKind(x[2]),
    rawKind: x[2] || '',
    rawFormat: x[9] || '',
    batch: x[3] || '',
    term: Number(x[4] || 0),
    topic: x[5] || 'Other',
    sub: x[11] || '',
    view: x[6],
    download: x[7] || '',
    meta: x[8] || '',
    format: fmt,
    formatMismatch: !!exp && exp !== rawFmtNorm,
    path: getPath(x[8]),
    aside: !!x[10],
    asideReason: x[10] || '',
    answer: isAnswerText(x[0], x[8] || ''),
    size: (String(x[8] || '').match(/([0-9.]+)\s*MB/i) || [])[1] || '',
    date: (String(x[8] || '').match(/20\d{2}-\d{2}-\d{2}/) || [])[0] || '',
    rename: false,
    isKey: 0,
    sortKey: '',
    source: 'bundled',
  };
  classify(r);
  bySystem(r);
  return r;
}

export function buildCloudResource(docData: CloudResourceDoc): PortalResource {
  const fmt = docData.format || inferFormatFromName(docData.name, isFolderUrl(docData.viewUrl) ? 'Folder' : '');
  const r: PortalResource = {
    id: `c_${docData.id}`,
    key: docData.id,
    name: docData.name,
    subject: canonicalSubject(docData.subject),
    kind: canonicalKind(docData.kind),
    rawKind: docData.kind,
    rawFormat: fmt,
    batch: docData.batch || '',
    term: Number(docData.term || 0),
    topic: docData.topic || 'Other',
    sub: docData.subTopic || '',
    view: docData.viewUrl,
    download: docData.downloadUrl || buildDriveDownloadUrl(docData.viewUrl),
    meta: docData.meta || '',
    format: fmt,
    formatMismatch: false,
    path: getPath(docData.meta || ''),
    aside: !!docData.asideReason,
    asideReason: docData.asideReason || '',
    answer: isAnswerText(docData.name, docData.meta || ''),
    size: (String(docData.meta || '').match(/([0-9.]+)\s*MB/i) || [])[1] || '',
    date: (String(docData.meta || '').match(/20\d{2}-\d{2}-\d{2}/) || [])[0] || '',
    rename: false,
    isKey: 0,
    sortKey: '',
    source: 'cloud',
    overrideDocId: docData.id,
  };
  classify(r);
  bySystem(r);
  return r;
}

/** Merge live Firestore records over the bundled catalog without writing 3,728 rows to Firestore. */
export function mergeCatalog(bundled: PortalResource[], cloud: CloudResourceDoc[]): PortalResource[] {
  const cloudById = new Map<string, CloudResourceDoc>();
  for (const c of cloud) {
    cloudById.set(c.id, c);
  }
  const merged: PortalResource[] = [];
  const usedCloudIds = new Set<string>();

  for (const b of bundled) {
    const override = cloudById.get(b.key);
    if (override) {
      usedCloudIds.add(override.id);
      if (override.status === 'archived') continue;
      merged.push(buildCloudResource(override));
    } else {
      merged.push(b);
    }
  }

  // Append newly added active cloud resources at the top
  const added: PortalResource[] = [];
  for (const c of cloud) {
    if (!usedCloudIds.has(c.id) && c.status === 'active') {
      added.push(buildCloudResource(c));
    }
  }
  return [...added, ...merged];
}

export function topicRank(t: string): number {
  const i = TOPIC_ORDER.indexOf(t);
  return i < 0 ? 999 : i;
}

export function sysRank(t: string): number {
  const i = SYS_ORDER.indexOf(t);
  return i < 0 ? 99 : i;
}

export function orderResources(a: PortalResource, b: PortalResource): number {
  // Prefer cloud-added newest items only slightly inside same group or natural syllabus order
  return (
    (a.term || 9) - (b.term || 9) ||
    SUBJECTS.findIndex((s) => s.code === a.subject) - SUBJECTS.findIndex((s) => s.code === b.subject) ||
    topicRank(a.topic) - topicRank(b.topic) ||
    nat(a.sub || '~', b.sub || '~') ||
    (SERIES.has(a.topic) ? 0 : KINDS_ORDER.indexOf(a.kind) - KINDS_ORDER.indexOf(b.kind)) ||
    nat(a.sortKey, b.sortKey) ||
    a.isKey - b.isKey ||
    (parseInt(b.batch, 10) || 0) - (parseInt(a.batch, 10) || 0) ||
    nat(a.name, b.name)
  );
}

export function lev(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 1) return 2;
  let p = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) {
      n[j] = Math.min(n[j - 1] + 1, p[j] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    p = n;
  }
  return p[b.length];
}

interface SearchToken {
  w: string;
  alt: string;
  fuzzy: string[];
}

interface IndexedText {
  hay: string;
  name: string;
  topic: string;
}

const indexCache = new WeakMap<PortalResource, IndexedText>();

function getIndex(x: PortalResource): IndexedText {
  let ix = indexCache.get(x);
  if (!ix) {
    const hay = ` ${norm([x.name, x.subject, subjectLabel(x.subject), x.topic, x.sub, x.kind, x.batch, x.path, x.meta, x.format].join(' '))} `;
    ix = {
      hay,
      name: ` ${norm(x.name)} `,
      topic: ` ${norm(x.topic)} `,
    };
    indexCache.set(x, ix);
  }
  return ix;
}

const hasWord = (text: string, w: string) => (w.length > 3 ? text.includes(w) : text.includes(` ${w}`));

export function buildSearchQuery(qRaw: string, vocab: string[]): SearchToken[] {
  let q = norm(qRaw);
  for (const [k, v] of Object.entries(SYNONYMS)) {
    const n = norm(k);
    if (n.includes(' ') || /[^a-z]/.test(n)) {
      q = ` ${q} `.replace(` ${n} `, ` ${v} `).trim();
    }
  }
  return q
    .split(' ')
    .filter(Boolean)
    .map((w) => {
      const alt = SYNONYMS[w] ? norm(SYNONYMS[w]) : '';
      let fuzzy: string[] = [];
      if (w.length > 3 && !alt && !vocab.some((t) => t.includes(w))) {
        fuzzy = vocab.filter((t) => lev(w, t) <= 1).slice(0, 10);
      }
      return { w, alt, fuzzy };
    });
}

export function buildVocab(items: PortalResource[]): string[] {
  const set = new Set<string>();
  for (const x of items) {
    const tokens = getIndex(x).hay.split(' ');
    for (const t of tokens) {
      if (t.length > 3) set.add(t);
    }
  }
  return Array.from(set);
}

export function scoreResource(x: PortalResource, tokens: SearchToken[]): number {
  const ix = getIndex(x);
  let s = 0;
  for (const { w, alt, fuzzy } of tokens) {
    if (hasWord(ix.name, w)) s += 12;
    else if (hasWord(ix.topic, w)) s += 8;
    else if (hasWord(ix.hay, w)) s += 4;
    else if (alt && ix.hay.includes(alt)) s += 3;
    else if (fuzzy.some((t) => ix.hay.includes(` ${t} `))) s += 1.5;
    else return 0;
  }
  return s;
}

export function computeLinkAudit(items: PortalResource[]): LinkAuditSummary {
  const ids = items.map((x) => extractDriveId(x.view));
  const files = items.filter((x) => !x.view.includes('/folders/'));
  const driveFiles = files.filter((x) => /\/file\/d\//.test(x.view));
  const matched = driveFiles.filter((x) => {
    const a = extractDriveId(x.view);
    const b = (x.download.match(/[?&]id=([^&]+)/) || [])[1];
    return !!a && a === b;
  }).length;
  return {
    total: items.length,
    unique: new Set(ids.filter(Boolean)).size,
    missingId: ids.filter((x) => !x).length,
    files: files.length,
    folders: items.length - files.length,
    matched,
    mismatched: driveFiles.length - matched,
    native: files.length - driveFiles.length,
    driveFiles: driveFiles.length,
  };
}

export const ALL_SUGGESTED_TOPICS = TOPIC_ORDER;
