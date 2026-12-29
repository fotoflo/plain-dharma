// The rules, with no Deno or network in them, so scripts/check-narration-server.ts
// can run them in Node.

import { isUid } from "./sutta-text.ts";

export const MB = 1_000_000;
/** Stop taking recordings here, so the site's own files always have room. */
export const FULL_AT = 950 * MB;
export const MAX_FILE = 50 * 1024 * 1024;
export const MAX_FILES = 60;
export const MAX_TAKES = 400;
export const MAX_TOTAL = 200 * MB;
export const PER_EMAIL_PER_DAY = 5;
export const RELEASES = ["2026-12-25"];
/** Our own talks: `SUTTAS` and `MORE_SUTTAS` in packages/content. `pnpm check-narration` compares them. */
export const TALKS = [
  "first-talk", "not-self", "fire-sermon", "loving-kindness", "mindfulness", "how-to-decide",
  "naked-kassapa", "kaccana", "two-kinds-of-thought", "prince-abhaya", "advice-to-rahula", "trades",
  "eight-excuses", "stop-bad-thoughts",
];

export type FileRow = { name: string; durationMs: number; bytes: number };
export type TakeRow = {
  paragraphId: string;
  hash: string;
  file: string;
  startMs: number;
  endMs: number;
};
export type Submission = {
  locale: string;
  slug: string;
  name: string;
  email: string;
  phone: string | null;
  credit: string;
  release: string;
  appVersion: string;
  files: FileRow[];
  takes: TakeRow[];
  bytes: number;
};

const isNum = (v: unknown, max: number): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= max;
/** One line of plain text: these end up in email subjects and headers. */
const line = (v: unknown, max: number): string =>
  typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max) : "";

/** A clean submission, or null if any part of it isn't one. */
export function parseSubmission(raw: unknown): Submission | null {
  if (!raw || typeof raw !== "object") return null;
  const b = raw as Record<string, unknown>;
  const c = (b.contact ?? {}) as Record<string, unknown>;
  const name = line(c.name, 200);
  const email = line(c.email, 254).toLowerCase();
  if (!name || !/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/.test(email)) return null;
  if (b.locale !== "en" && b.locale !== "zh") return null;
  if (typeof b.slug !== "string" || !(TALKS.includes(b.slug) || isUid(b.slug))) return null;
  if (typeof b.release !== "string" || !RELEASES.includes(b.release)) return null;
  if (!Array.isArray(b.files) || !Array.isArray(b.takes)) return null;
  if (!b.files.length || b.files.length > MAX_FILES) return null;
  if (!b.takes.length || b.takes.length > MAX_TAKES) return null;

  const files: FileRow[] = [];
  for (const f of b.files as Record<string, unknown>[]) {
    // The name becomes a storage path, so nothing but a plain file name.
    if (typeof f?.name !== "string" || !/^[a-z0-9]{6,40}\.m4a$/.test(f.name)) return null;
    if (!isNum(f.bytes, MAX_FILE) || f.bytes === 0 || !isNum(f.durationMs, 3_600_000)) return null;
    files.push({ name: f.name, bytes: Math.round(f.bytes), durationMs: Math.round(f.durationMs) });
  }
  const names = new Set(files.map((f) => f.name));
  if (names.size !== files.length) return null;

  const takes: TakeRow[] = [];
  for (const t of b.takes as Record<string, unknown>[]) {
    if (typeof t?.file !== "string" || !names.has(t.file)) return null;
    if (!isNum(t.startMs, 3_600_000) || !isNum(t.endMs, 3_600_000) || t.endMs <= t.startMs) return null;
    const paragraphId = line(t.paragraphId, 200);
    if (!paragraphId || typeof t.hash !== "string" || !/^[0-9a-f]{8}$/.test(t.hash)) return null;
    takes.push({ paragraphId, hash: t.hash, file: t.file, startMs: t.startMs, endMs: t.endMs });
  }
  const bytes = files.reduce((n, f) => n + f.bytes, 0);
  if (bytes > MAX_TOTAL) return null;
  return {
    locale: b.locale,
    slug: b.slug,
    name,
    email,
    phone: line(c.phone, 40) || null,
    credit: line(c.credit, 200) || name,
    release: b.release,
    appVersion: line(b.appVersion, 20),
    files,
    takes,
    bytes,
  };
}

/** Expected files that aren't in storage at the right size. */
export function missingFiles(files: FileRow[], stored: { name: string; size: number }[]): FileRow[] {
  const have = new Map(stored.map((s) => [s.name, s.size]));
  return files.filter((f) => have.get(f.name) !== f.bytes);
}

export const ALERT_AT = 900 * MB;
export const ALERT_STEP = 25 * MB;

/** 0 below 900 MB, then one more for every 25 MB. */
export function alertLevel(total: number): number {
  return total < ALERT_AT ? 0 : 1 + Math.floor((total - ALERT_AT) / ALERT_STEP);
}

/** The first run always writes, which proves the alert works. */
export function shouldAlert(level: number, last: number): boolean {
  return last < 0 || level > last;
}
