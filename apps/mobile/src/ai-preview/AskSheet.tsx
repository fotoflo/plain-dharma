import { useRouter } from "expo-router";
import { useRef, useState } from "react";
import type { ScrollView } from "react-native";

import { Sheet } from "@/components/Sheet";
import { getTalkHeader, isTalkSlug } from "@/content/talk";
import { useZhConvert } from "@/i18n/LocaleContext";

import { askSuttas, placeOf, type AnswerPassage } from "./ask";
import { AskPanel } from "./AskPanel";
import { useEngine } from "./EngineSwitch";
import { useIsOwner } from "./useIsOwner";

const ABOUT_TALK = ["What is this about?", "How can I use this in daily life?"];
const ABOUT_PASSAGE = ["What does this mean?", "How can I use this in daily life?"];

/** The `ask` function reads this many characters, and drops the rest. */
const MAX_QUESTION = 500;

const shorten = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…` : text;

/** The reader's question first, so only the passage is ever cut short. */
function aboutPassage(question: string, passage: string, id: string): string {
  const where = isTalkSlug(id) ? ` in “${getTalkHeader("en", id).title}”` : "";
  const start = `${question}\n\nThis is about a passage${where}: “`;
  return `${start}${shorten(passage, MAX_QUESTION - start.length - 1)}”`;
}

/**
 * Questions about the talk on the page, answered from that talk only, or about the words
 * a reader selected in it, answered from all the suttas. Nothing is sent until they ask.
 */
export function AskSheet({
  visible,
  id,
  passage,
  onClose,
  onPassage,
}: {
  visible: boolean;
  /** A talk's slug, or a sutta's uid. */
  id: string;
  passage?: string;
  onClose: () => void;
  /** Show these words on this page, once this has closed. */
  onPassage?: (words: string) => void;
}) {
  const router = useRouter();
  const { toDisplay } = useZhConvert();
  const [engine] = useEngine();
  const owner = useIsOwner();
  // A new key once it has closed, so it opens on the questions again.
  const [visit, setVisit] = useState(0);
  const scroller = useRef<ScrollView>(null);
  const next = useRef<(() => void) | null>(null);

  const open = (p: AnswerPassage) => {
    const place = placeOf(p);
    if (onPassage && (p.talk ?? p.uid) === id) next.current = () => onPassage(p.find);
    else if (place) next.current = () => router.push(place);
    else return;
    onClose();
  };
  const title = passage == null ? "Ask about this talk" : "Ask about this passage";

  return (
    <Sheet
      visible={visible}
      label={title}
      onClose={onClose}
      onClosed={() => {
        setVisit((n) => n + 1);
        next.current?.();
        next.current = null;
      }}
      scroll={scroller}
    >
      <AskPanel
        key={visit}
        title={title}
        lead={
          passage == null
            ? "AI answers from this talk and shows you where."
            : `“${shorten(toDisplay(passage), 300)}”`
        }
        reading={passage == null ? "Reading the talk…" : "Searching the suttas…"}
        questions={passage == null ? ABOUT_TALK : ABOUT_PASSAGE}
        ask={(question, earlier, signal) =>
          askSuttas(
            passage == null ? question : aboutPassage(question, passage, id),
            earlier,
            signal,
            owner ? engine : undefined,
            passage == null ? id : undefined,
          )
        }
        scroller={scroller}
        from={passage == null ? "From the talk" : "From the suttas"}
        note="The quotes are word for word from the translations."
        onPassage={open}
      />
    </Sheet>
  );
}
