"use client";

import { AskPanel } from "./AskPanel";
import { useOpenPassage } from "./useOpenPassage";

const QUESTIONS = [
  "How do I stop being angry?",
  "Which kinds of business should I stay out of?",
  "When is it right to tell someone a hard truth?",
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
