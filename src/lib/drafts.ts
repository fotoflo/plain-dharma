// The AI sutta drafts (packages/content/drafts), read at build time. Server-only: it uses fs.
// Every draft is "AI draft, not reviewed": no person has checked it. See that folder's README.
import fs from "node:fs";
import path from "node:path";
import { topicSlug } from "@plain-dharma/content/topics";
import creditsFile from "@plain-dharma/content/draft-credits.json";

export const DRAFT_STATUS = "AI draft, not reviewed";

const ROOT = path.join(process.cwd(), "packages/content/drafts");

export type DraftPassage = {
  heading?: string;
  en: string;
  pali: string;
  sujato: string;
};

export type DraftSummary = {
  uid: string;
  title: string;
  subtitle: string;
  paliName: string;
  category: string;
  tags: string[];
};

export type DraftCredits = {
  /** How many people read it through. */
  readBy: number;
  /** People who changed its wording. */
  editedBy: string[];
  /** One person who checked every passage against the Pāli. */
  approvedBy: string | null;
};

export type Draft = DraftSummary & { passages: DraftPassage[]; credits: DraftCredits };

let files: Map<string, string> | undefined;
let summaries: DraftSummary[] | undefined;

function walk(dir: string, into: Map<string, string>) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, into);
    else if (entry.name.endsWith(".json")) into.set(entry.name.slice(0, -5), full);
  }
}

/** uid → file. The uid is the file's name, in SuttaCentral's layout. */
function fileMap() {
  if (!files) {
    files = new Map();
    walk(ROOT, files);
  }
  return files;
}

/** What has really been done to a draft. Empty until somebody has done it. */
export function getCredits(uid: string): DraftCredits {
  const c = (creditsFile.credits as Record<string, Partial<DraftCredits>>)[uid] ?? {};
  return {
    readBy: Math.max(0, Math.floor(c.readBy ?? 0)),
    editedBy: (c.editedBy ?? []).filter((n) => n.trim()),
    approvedBy: c.approvedBy?.trim() || null,
  };
}

const read = (file: string): Draft & { status: string } => {
  const raw = JSON.parse(fs.readFileSync(file, "utf8"));
  return {
    uid: raw.uid,
    status: raw.status,
    title: raw.title,
    subtitle: raw.subtitle,
    paliName: raw.pali_name,
    category: raw.category,
    tags: raw.tags,
    passages: raw.passages,
    credits: getCredits(raw.uid),
  };
};

export function draftUids(): string[] {
  return [...fileMap().keys()];
}

export function getDraft(uid: string): Draft | undefined {
  const file = fileMap().get(uid);
  if (!file) return undefined;
  const { status, ...draft } = read(file);
  // The mark is not optional: refuse to show anything that doesn't carry it.
  if (status !== DRAFT_STATUS) return undefined;
  return draft;
}

/** All drafts without their text, in reading order. */
export function getDraftSummaries(): DraftSummary[] {
  if (!summaries) {
    summaries = draftUids()
      .map((uid) => {
        const { uid: id, title, subtitle, paliName, category, tags } = getDraft(uid)!;
        return { uid: id, title, subtitle, paliName, category, tags };
      })
      .sort((a, b) => naturalCompare(a.uid, b.uid));
  }
  return summaries;
}

function naturalCompare(a: string, b: string) {
  return a.localeCompare(b, "en", { numeric: true });
}

export function draftCategories(): { category: string; slug: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const d of getDraftSummaries()) counts.set(d.category, (counts.get(d.category) ?? 0) + 1);
  return [...counts]
    .map(([category, count]) => ({ category, slug: topicSlug(category), count }))
    .sort((a, b) => b.count - a.count);
}

/** "mn21" → "MN 21", "an1.1-10" → "AN 1.1-10", "thag1.1" → "Thag 1.1". */
export function draftReference(uid: string): string {
  const m = uid.match(/^([a-z]+)(.*)$/);
  if (!m) return uid;
  const book = ["thag", "thig", "ja"].includes(m[1]) ? m[1][0].toUpperCase() + m[1].slice(1) : m[1].toUpperCase();
  return `${book} ${m[2]}`.trim();
}
