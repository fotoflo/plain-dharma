// Reader narration: the pure half, shared by the app, the Edge Functions' callers
// and scripts/check-narration.ts. No fs, network or React Native in here.
//
// A talk becomes sections (the same ids, in the same order, as the audio
// manifest) and each section becomes paragraphs. A narrator reads straight
// through; the app keeps one file per section and marks where each paragraph
// starts and ends. A take is one of those ranges, so any paragraph can be read
// again without touching its neighbours. See docs/plans/narrators.md.

import { DROPS, PREFACE } from "./drops";
import { getMeta, type Locale, type SuttaSlug } from "./index";
import { getMoreSutta, isMoreSuttaSlug, type MoreSuttaSlug } from "./more";

/**
 * The longest text we take a reading of. The server takes 200 MB in one go, about 100
 * minutes at the app's quality, and this is about 70 to read, so some room is left for
 * stumbles. Four suttas are longer: DN 1, 2, 16 and 33.
 */
const MAX_CHARACTERS = 60_000;

export const canNarrate = (paragraphs: readonly string[]) =>
  paragraphs.reduce((n, p) => n + p.length, 0) <= MAX_CHARACTERS;

/** Changes whenever the release wording on the Send screen changes. */
export const RELEASE_VERSION = "2026-12-25";

export function stripEmphasis(text: string): string {
  return text
    .replace(/\*\*\*(.+?)\*\*\*/g, "$1")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/\*(.+?)\*/g, "$1")
    .replace(/_(.+?)_/g, "$1");
}

/**
 * The audio manifest's id for a `## heading`, in either language. Han characters
 * are kept: dropping them gave every Chinese section the same empty id. The
 * full-width comma is kept too, because the published manifests have it.
 * `pnpm check-narration` holds this to the real manifests.
 */
export function sectionIdFromHeading(heading: string): string {
  return stripEmphasis(heading)
    .toLowerCase()
    .replace(/[^a-z0-9一-鿿㐀-䶿，\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export type NarrationParagraph = {
  /** "<section id>/<n>", n counting from 0 within the section; the traditional name is "title/name". */
  id: string;
  text: string;
  /** Fingerprint of `text`: a take made from older wording no longer counts. */
  hash: string;
  heading?: boolean;
};

export type NarrationSection = { id: string; paragraphs: NarrationParagraph[] };

/** FNV-1a, 32 bit. A change detector, not a security measure. */
export function textHash(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

function section(id: string, blocks: { text: string; heading?: boolean }[]): NarrationSection {
  return {
    id,
    paragraphs: blocks.map((b, i) => ({ ...b, id: `${id}/${i}`, hash: textHash(b.text) })),
  };
}

/** Blank-line blocks as plain words to read, without Markdown or rules. */
function blocksOf(markdown: string): { text: string; heading?: boolean }[] {
  return markdown
    .split(/\n\s*\n/)
    .map((b) =>
      stripEmphasis(b.replace(/^\s*---+\s*$/gm, ""))
        .replace(/^>\s?/gm, "")
        .replace(/[^\S\n]+/g, " ")
        .trim(),
    )
    .filter(Boolean)
    .map((text) => {
      const sub = /^#{3,6}\s+(.+)$/.exec(text);
      return sub ? { text: sub[1], heading: true } : { text };
    });
}

/**
 * Everything a narrator reads for one talk. `markdown` is the sutta body with
 * its frontmatter and pause markers already removed (each app loads its own).
 * The extra talks are in English only, and have no closing line.
 */
export function buildNarrationScript(
  locale: Locale,
  slug: SuttaSlug | MoreSuttaSlug,
  markdown: string,
): NarrationSection[] {
  if (isMoreSuttaSlug(slug)) {
    const { title, subtitle, paliName } = getMoreSutta(slug);
    // Each point of a numbered list is a paragraph: some of them are long.
    const body = markdown.replace(/\n(?=\d+\. )/g, "\n\n");
    return bodySections({ title, subtitle, name: paliName }, body);
  }
  const meta = getMeta(locale, slug);
  const name = meta.kicker_override ?? meta.pali_name;
  const [title, ...body] = bodySections({ title: meta.title, subtitle: meta.subtitle, name }, markdown);
  return [
    title,
    ...(slug === "first-talk" ? [section("preface", blocksOf(PREFACE[locale]))] : []),
    ...body,
    section("drop", [{ text: DROPS[locale][slug] }]),
  ];
}

/** About ten minutes of reading. The recorder starts a new file for each section. */
const PART_CHARACTERS = 8_000;

/**
 * The same for a sutta we haven't put in our own words. Its text has no headings, so it
 * is cut by length. Paragraphs count through the whole text, so moving a cut loses no takes.
 */
export function buildTextScript(title: string, paragraphs: readonly string[]): NarrationSection[] {
  const out: NarrationSection[] = [section("title", [{ text: title, heading: true }])];
  let room = 0;
  paragraphs.forEach((text, i) => {
    if (room <= 0) {
      out.push({ id: i === 0 ? "opening" : `part-${out.length}`, paragraphs: [] });
      room = PART_CHARACTERS;
    }
    out[out.length - 1].paragraphs.push({ id: `text/${i}`, text, hash: textHash(text) });
    room -= text.length;
  });
  return out;
}

/** The title and the text, in sections by heading. */
function bodySections(
  meta: { title: string; subtitle: string; name: string },
  markdown: string,
): NarrationSection[] {
  const title = section("title", [{ text: meta.title, heading: true }, { text: meta.subtitle }]);
  // The traditional name, as the pages show it. It was added after people had
  // begun recording, so it has an id of its own and the subtitle keeps title/1.
  title.paragraphs.splice(1, 0, { id: "title/name", text: meta.name, hash: textHash(meta.name) });
  const out: NarrationSection[] = [title];
  const [opening, ...rest] = markdown.split(/^## /m);
  if (opening.trim()) out.push(section("opening", blocksOf(opening)));
  for (const part of rest) {
    const nl = part.indexOf("\n");
    const heading = (nl < 0 ? part : part.slice(0, nl)).trim();
    out.push(
      section(sectionIdFromHeading(heading), [
        { text: stripEmphasis(heading), heading: true },
        ...blocksOf(nl < 0 ? "" : part.slice(nl + 1)),
      ]),
    );
  }
  return out;
}

// ── Takes ────────────────────────────────────────────────────────────────────

export type RecordedFile = { name: string; durationMs: number; bytes: number };

export type Take = {
  id: string;
  paragraphId: string;
  /** Hash of the text that was on screen when this was read. */
  hash: string;
  file: string;
  startMs: number;
  endMs: number;
};

export type NarrationProject = {
  version: 1;
  locale: Locale;
  /** A talk's slug, or the uid of a sutta we haven't put in our own words: "sn7.21". */
  slug: string;
  files: RecordedFile[];
  takes: Take[];
  /** paragraph id → take id */
  chosen: Record<string, string>;
  /** Set on the first Send, so a retry continues the same submission. */
  submission?: { id: string; token: string };
  sentAt?: string;
};

export function emptyProject(locale: Locale, slug: string): NarrationProject {
  return { version: 1, locale, slug, files: [], takes: [], chosen: {} };
}

/** A tap that comes sooner than this is a slip, not a reading. */
export const MIN_TAKE_MS = 300;

export type Mark = { paragraph: NarrationParagraph; startMs: number; endMs: number };

/**
 * Add one finished file and its takes; each new take becomes the chosen one.
 * Any change after sending starts a new submission, so what Alex already has
 * is never altered under him.
 */
export function addRecording(
  project: NarrationProject,
  file: RecordedFile,
  marks: Mark[],
): NarrationProject {
  // Going back while recording reads a paragraph twice in one file, so the
  // second reading needs an id of its own. The last one read is chosen.
  const readings = new Map<string, number>();
  const idFor = (paragraphId: string) => {
    const n = (readings.get(paragraphId) ?? 0) + 1;
    readings.set(paragraphId, n);
    return `${file.name}#${paragraphId}${n > 1 ? `#${n}` : ""}`;
  };
  const takes = marks
    .filter((m) => m.endMs - m.startMs >= MIN_TAKE_MS)
    .map((m) => ({
      id: idFor(m.paragraph.id),
      paragraphId: m.paragraph.id,
      hash: m.paragraph.hash,
      file: file.name,
      startMs: Math.round(m.startMs),
      endMs: Math.round(m.endMs),
    }));
  if (takes.length === 0) return project;
  return {
    ...project,
    files: [...project.files, file],
    takes: [...project.takes, ...takes],
    chosen: {
      ...project.chosen,
      ...Object.fromEntries(takes.map((t) => [t.paragraphId, t.id])),
    },
    submission: undefined,
    sentAt: undefined,
  };
}

export function chooseTake(project: NarrationProject, take: Take): NarrationProject {
  if (project.chosen[take.paragraphId] === take.id) return project;
  return {
    ...project,
    chosen: { ...project.chosen, [take.paragraphId]: take.id },
    submission: undefined,
    sentAt: undefined,
  };
}

/** Takes of a paragraph as it reads today, oldest first. */
export function takesFor(project: NarrationProject, p: NarrationParagraph): Take[] {
  return project.takes.filter((t) => t.paragraphId === p.id && t.hash === p.hash);
}

export function chosenTake(project: NarrationProject, p: NarrationParagraph): Take | undefined {
  const takes = takesFor(project, p);
  return takes.find((t) => t.id === project.chosen[p.id]) ?? takes[takes.length - 1];
}

export function allParagraphs(script: NarrationSection[]): NarrationParagraph[] {
  return script.flatMap((s) => s.paragraphs);
}

export function progress(project: NarrationProject, script: NarrationSection[]) {
  const all = allParagraphs(script);
  const next = all.findIndex((p) => !chosenTake(project, p));
  return {
    total: all.length,
    done: all.filter((p) => chosenTake(project, p)).length,
    /** Index of the first paragraph still to read, or -1 when finished. */
    next,
  };
}

/**
 * What "Carry on reading" goes through: every paragraph up to the first gap,
 * so the narrator can go back into them, then whatever is still unread.
 * `from` is where recording starts.
 */
export function readingOrder<T extends { paragraph: NarrationParagraph }>(
  project: NarrationProject,
  lines: T[],
): { lines: T[]; from: number } {
  const gap = lines.findIndex((l) => !chosenTake(project, l.paragraph));
  if (gap < 0) return { lines, from: 0 };
  const unread = lines.slice(gap).filter((l) => !chosenTake(project, l.paragraph));
  return { lines: [...lines.slice(0, gap), ...unread], from: gap };
}

/** What gets sent: the chosen takes in reading order, and only their files. */
export function submissionOf(project: NarrationProject, script: NarrationSection[]) {
  const takes = allParagraphs(script).flatMap((p) => chosenTake(project, p) ?? []);
  const used = new Set(takes.map((t) => t.file));
  return { takes, files: project.files.filter((f) => used.has(f.name)) };
}
