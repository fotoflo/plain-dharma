"use client";

import { AskPanel } from "./AskPanel";
import { useOpenPassage } from "./useOpenPassage";

const QUESTIONS = [
  "Why does wanting things hurt?",
  "If my body isn't me, what am I?",
  "How do I watch my breath?",
];

/** Questions about all the suttas at once. */
export function AskPage() {
  const open = useOpenPassage();
  return (
    <AskPanel
      page
      title="Ask"
      lead="AI answers from over 4,000 suttas and shows you where."
      questions={QUESTIONS}
      onPassage={open}
    />
  );
}
