import type { Locale, SuttaSlug } from "@plain-dharma/content";
import { isMoreSuttaSlug, type MoreSuttaSlug } from "@plain-dharma/content/more";
import { sectionIdFromHeading } from "@plain-dharma/content/narration";

import type { TalkSlug } from "./talk";

// Raw Markdown bodies, inlined as strings at build time by
// babel-plugin-inline-import (see babel.config.js). The shared `.mdx` files are
// plain Markdown (no JSX); the YAML frontmatter is stripped at read time.
//
// These use relative paths into packages/content rather than the package's
// `exports` because babel-plugin-inline-import only resolves *relative*
// specifiers, and the transform must run under this app's babel config.
import enFirstTalk from "../../../../packages/content/en/first-talk.mdx";
import enNotSelf from "../../../../packages/content/en/not-self.mdx";
import enFireSermon from "../../../../packages/content/en/fire-sermon.mdx";
import enLovingKindness from "../../../../packages/content/en/loving-kindness.mdx";
import enMindfulness from "../../../../packages/content/en/mindfulness.mdx";
import enHowToDecide from "../../../../packages/content/en/how-to-decide.mdx";
import zhFirstTalk from "../../../../packages/content/zh/first-talk.mdx";
import zhNotSelf from "../../../../packages/content/zh/not-self.mdx";
import zhFireSermon from "../../../../packages/content/zh/fire-sermon.mdx";
import zhLovingKindness from "../../../../packages/content/zh/loving-kindness.mdx";
import zhMindfulness from "../../../../packages/content/zh/mindfulness.mdx";
import zhHowToDecide from "../../../../packages/content/zh/how-to-decide.mdx";
import moreKaccana from "../../../../packages/content/more/en/kaccana.mdx";
import moreTwoKindsOfThought from "../../../../packages/content/more/en/two-kinds-of-thought.mdx";
import moreStopBadThoughts from "../../../../packages/content/more/en/stop-bad-thoughts.mdx";
import morePrinceAbhaya from "../../../../packages/content/more/en/prince-abhaya.mdx";
import moreAdviceToRahula from "../../../../packages/content/more/en/advice-to-rahula.mdx";
import moreTrades from "../../../../packages/content/more/en/trades.mdx";
import moreNakedKassapa from "../../../../packages/content/more/en/naked-kassapa.mdx";
import moreEightExcuses from "../../../../packages/content/more/en/eight-excuses.mdx";

const RAW: Record<Locale, Record<SuttaSlug, string>> = {
  en: {
    "first-talk": enFirstTalk,
    "not-self": enNotSelf,
    "fire-sermon": enFireSermon,
    "loving-kindness": enLovingKindness,
    mindfulness: enMindfulness,
    "how-to-decide": enHowToDecide,
  },
  zh: {
    "first-talk": zhFirstTalk,
    "not-self": zhNotSelf,
    "fire-sermon": zhFireSermon,
    "loving-kindness": zhLovingKindness,
    mindfulness: zhMindfulness,
    "how-to-decide": zhHowToDecide,
  },
};

// The "More suttas" are English only: the same text whatever the app language.
const MORE: Record<MoreSuttaSlug, string> = {
  kaccana: moreKaccana,
  "two-kinds-of-thought": moreTwoKindsOfThought,
  "stop-bad-thoughts": moreStopBadThoughts,
  "prince-abhaya": morePrinceAbhaya,
  "advice-to-rahula": moreAdviceToRahula,
  trades: moreTrades,
  "naked-kassapa": moreNakedKassapa,
  "eight-excuses": moreEightExcuses,
};

/** Strip a leading YAML frontmatter block (`--- ... ---`) if present. */
export function stripFrontmatter(src: string): string {
  const text = src.charCodeAt(0) === 0xfeff ? src.slice(1) : src;
  const match = /^---\r?\n[\s\S]*?\r?\n---\r?\n?/.exec(text);
  return (match ? text.slice(match[0].length) : text).replace(/^\s+/, "");
}

// Remove audio-only pause cues authored in the canonical MDX as MDX comments
// (e.g. the "pause" / "pause:1.5" comment forms). They're invisible on the web,
// and converted to <break> tags for the narration; strip them here so they don't
// render in the app.
export function stripPauseMarkers(src: string): string {
  // Horizontal whitespace around the marker only (not newlines) — so removing a
  // trailing/leading marker doesn't collapse list items / paragraphs.
  return src.replace(/[^\S\r\n]*\{\/\*\s*pause(?::\s*[\d.]+)?\s*\*\/\}[^\S\r\n]*/gi, " ");
}

/** The plain-Markdown body of a sutta for the given locale, frontmatter removed. */
export function getSuttaMarkdown(locale: Locale, slug: TalkSlug): string {
  const raw = isMoreSuttaSlug(slug) ? MORE[slug] : RAW[locale][slug];
  return stripPauseMarkers(stripFrontmatter(raw));
}

/**
 * The section id this app used before December 2026, which dropped every Han
 * character ("四个真相" → "", "1. 看身体" → "1-"). Chinese notes saved by those
 * versions still carry it, so the reader accepts it when looking for a note.
 */
export function legacySectionId(sectionMarkdown: string): string | null {
  const h2 = /^##\s+(.+?)\s*$/m.exec(sectionMarkdown);
  if (!h2 || !/[\u3400-\u9fff]/.test(h2[1])) return null;
  return h2[1]
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/** The heading of one section, or null for the opening, which has none. */
export function sectionTitle(locale: Locale, slug: TalkSlug, id: string): string | null {
  const section = splitSections(getSuttaMarkdown(locale, slug)).find((s) => s.id === id);
  return (section && /^##\s+(.+?)\s*$/m.exec(section.markdown)?.[1]) ?? null;
}

export type ContentSection = { id: string; markdown: string };

/**
 * Split a sutta body into ordered sections aligned with the audio manifest:
 * everything before the first `## ` heading is `opening`; each `## Heading`
 * starts a new section whose id comes from the heading. Lets the reader scroll
 * to the section the audio is on.
 */
export function splitSections(markdown: string): ContentSection[] {
  const out: ContentSection[] = [];
  let current: ContentSection = { id: "opening", markdown: "" };
  for (const line of markdown.split("\n")) {
    const h2 = /^##\s+(.+?)\s*$/.exec(line);
    if (h2) {
      if (current.markdown.trim()) out.push(current);
      current = { id: sectionIdFromHeading(h2[1]), markdown: `${line}\n` };
    } else {
      current.markdown += `${line}\n`;
    }
  }
  if (current.markdown.trim()) out.push(current);
  return out;
}
