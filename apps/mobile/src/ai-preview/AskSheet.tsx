import { useRef, useState } from "react";
import type { ScrollView } from "react-native";

import { Sheet } from "@/components/Sheet";
import type { TalkSlug } from "@/content/talk";

import type { Answer } from "./ask";
import { AskPanel } from "./AskPanel";
import { sampleAnswers } from "./sampleAnswers";

/** Stands in for the function, which can't yet answer from one talk only. */
async function sampleReply(slug: TalkSlug, question: string): Promise<Answer> {
  await new Promise((done) => setTimeout(done, 1200));
  const known = sampleAnswers(slug).find(
    (a) => a.question.toLowerCase() === question.toLowerCase(),
  );
  return known ?? { answered: false, answer: "This talk doesn't say.", passages: [] };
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
  const scroller = useRef<ScrollView>(null);
  const [visit, setVisit] = useState(0);
  return (
    <Sheet
      visible={visible}
      label="Ask about this talk"
      onClose={onClose}
      onClosed={() => setVisit((n) => n + 1)}
      scroll={scroller}
    >
      <AskPanel
        key={visit}
        title="Ask about this talk"
        lead="AI answers from the text and shows you where."
        reading="Reading the talk…"
        questions={sampleAnswers(slug).map((a) => a.question)}
        scroller={scroller}
        ask={(question) => sampleReply(slug, question)}
        from="From the talk"
        note="The passages are the talk's own words."
        onPassage={(p) => onPassage(p.find)}
        onLeave={onClose}
      />
    </Sheet>
  );
}
