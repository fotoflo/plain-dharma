import { useState } from "react";

import { Sheet } from "@/components/Sheet";
import type { ContentSection } from "@/content/markdown";
import type { TalkSlug } from "@/content/talk";
import { sectionToRuns } from "@/marginalia/sectionRuns";

import { AskPanel } from "./AskPanel";
import { sampleAnswers } from "./sampleAnswers";

export type Passage = {
  sectionId: string;
  /** The whole paragraph, as the page shows it. */
  quote: string;
  /** How far down its section it starts, 0 to 1. */
  fraction: number;
};

/** Finds the paragraph that holds a run of the talk's words. */
export function findPassage(sections: ContentSection[], fragment: string): Passage | null {
  for (const section of sections) {
    const { plainText } = sectionToRuns(section.markdown);
    const at = plainText.indexOf(fragment);
    if (at < 0) continue;
    const before = plainText.lastIndexOf("\n\n", at);
    const start = before < 0 ? 0 : before + 2;
    const end = plainText.indexOf("\n\n", at);
    return {
      sectionId: section.id,
      quote: plainText.slice(start, end < 0 ? undefined : end),
      fraction: start / plainText.length,
    };
  }
  return null;
}

/** Questions about the talk on the page. */
export function AskSheet({
  visible,
  slug,
  onClose,
  onPassage,
}: {
  visible: boolean;
  slug: TalkSlug;
  onClose: () => void;
  /** Close, and show the paragraph with these words. */
  onPassage: (fragment: string) => void;
}) {
  // A new key once it has closed, so it opens on the questions again.
  const [visit, setVisit] = useState(0);
  return (
    <Sheet
      visible={visible}
      label="Ask about this talk"
      onClose={onClose}
      onClosed={() => setVisit((n) => n + 1)}
      scroll
    >
      <AskPanel
        key={visit}
        title="Ask about this talk"
        lead="AI answers from the text and shows you where."
        reading="Reading the talk…"
        samples={sampleAnswers(slug)}
        noAnswer="This talk doesn't say."
        onPassage={(p) => onPassage(p.find)}
        onLeave={onClose}
      />
    </Sheet>
  );
}
