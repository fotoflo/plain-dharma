import { SITE_ORIGIN } from "@/lib/site";

/** Every draft carries this mark, wherever it is shown. */
export const DRAFT_STATUS = "AI draft, not reviewed";

export type DraftSummary = {
  uid: string;
  title: string;
  subtitle: string;
  paliName: string;
  category: string;
  tags: string[];
};

/** What has really been done to a draft. Empty until somebody has done it. */
export type DraftCredits = { readBy: number; editedBy: string[]; approvedBy: string | null };

export type DraftText = DraftSummary & {
  credits: DraftCredits;
  passages: { heading?: string; en: string }[];
};

const DATA = `${SITE_ORIGIN}/drafts/data`;
const TIMEOUT_MS = 20_000;

const kept = new Map<string, unknown>();

async function getJson<T>(url: string, check: (body: any) => boolean): Promise<T | null> {
  if (kept.has(url)) return kept.get(url) as T;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, { signal: stop.signal });
    if (!res.ok) return null;
    const body = await res.json();
    // Refuse anything that doesn't carry the mark.
    if (body?.status !== DRAFT_STATUS || !check(body)) return null;
    kept.set(url, body);
    return body as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** The list of every draft, without text. Null if it couldn't be had. */
export async function fetchDraftIndex(): Promise<DraftSummary[] | null> {
  const body = await getJson<{ drafts: DraftSummary[] }>(`${DATA}/index.json`, (b) =>
    Array.isArray(b.drafts),
  );
  return body?.drafts ?? null;
}

export const fetchDraft = (uid: string) =>
  getJson<DraftText>(`${DATA}/${encodeURIComponent(uid)}.json`, (b) => Array.isArray(b.passages));

/** "mn21" → "MN 21", "thag1.1" → "Thag 1.1". */
export function draftReference(uid: string): string {
  const m = uid.match(/^([a-z]+)(.*)$/);
  if (!m) return uid;
  const book = ["thag", "thig", "ja"].includes(m[1]) ? m[1][0].toUpperCase() + m[1].slice(1) : m[1].toUpperCase();
  return `${book} ${m[2]}`.trim();
}

export const draftWebUrl = (uid: string) => `${SITE_ORIGIN}/drafts/${encodeURIComponent(uid)}`;
