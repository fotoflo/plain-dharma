"use client";

import { getTalkHeader, talkWebPath, type TalkSlug } from "@plain-dharma/content/talk";

import { Sheet } from "@/components/Sheet";
import { aboutPassage, shorten } from "@/lib/ask";
import { showWords } from "@/lib/words";

import { AskPanel } from "./AskPanel";
import { useOpenPassage } from "./useOpenPassage";

const QUESTIONS = ["What does this mean?", "How can I use this in daily life?"];

/** Questions about the words a reader selected. Nothing is sent until they ask. */
export function PassageSheet({
  about,
  onClose,
}: {
  about: { quote: string; slug: TalkSlug } | null;
  onClose: () => void;
}) {
  const open = useOpenPassage();
  return (
    <Sheet open={about !== null} onClose={onClose} label="Ask about this passage" closeLabel="Close">
      {about && (
        <AskPanel
          title="Ask about this passage"
          lead={`“${shorten(about.quote, 300)}”`}
          questions={QUESTIONS}
          phrase={(q) => aboutPassage(q, about.quote, getTalkHeader("en", about.slug).title)}
          onPassage={(p) => {
            onClose();
            const main = document.querySelector<HTMLElement>("main");
            // Already on that talk's page: stay, and show the words.
            if (p.talk && window.location.pathname === talkWebPath(p.talk) && main) {
              // Once the sheet has closed and given the page its scrolling back.
              setTimeout(() => showWords(p.quote, main), 50);
            } else open(p);
          }}
        />
      )}
    </Sheet>
  );
}
