import type { ContentSection } from "@/content/markdown";
import { sectionToRuns } from "@/marginalia/sectionRuns";

export type Passage = {
  sectionId: string;
  /** The whole paragraph, as the page shows it. */
  quote: string;
  /** How far down its section it starts, 0 to 1. */
  fraction: number;
};

const LETTER = /\p{L}/u;

/** Only the letters, and where each one was. */
function letters(text: string): { only: string; at: number[] } {
  const at: number[] = [];
  let only = "";
  for (let i = 0; i < text.length; i++) {
    if (!LETTER.test(text[i])) continue;
    only += text[i];
    at.push(i);
  }
  return { only, at };
}

/**
 * Finds the paragraph that holds a run of the talk's words. The page sets curly
 * quotes, dashes and list numbers its own way, so only letters count.
 */
export function findPassage(sections: ContentSection[], words: string): Passage | null {
  const wanted = letters(words).only;
  if (!wanted) return null;
  for (const section of sections) {
    const { plainText } = sectionToRuns(section.markdown);
    const { only, at } = letters(plainText);
    const found = only.indexOf(wanted);
    if (found < 0) continue;
    const before = plainText.lastIndexOf("\n\n", at[found]);
    const start = before < 0 ? 0 : before + 2;
    const end = plainText.indexOf("\n\n", at[found + wanted.length - 1]);
    return {
      sectionId: section.id,
      quote: plainText.slice(start, end < 0 ? undefined : end),
      fraction: start / plainText.length,
    };
  }
  return null;
}
