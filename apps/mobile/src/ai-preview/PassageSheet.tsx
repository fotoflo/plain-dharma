import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useRef, useState } from "react";

import { Sheet } from "@/components/Sheet";
import { getTalkHeader, type TalkSlug } from "@/content/talk";
import { useZhConvert } from "@/i18n/LocaleContext";

import { askSuttas, type AnswerPassage } from "./ask";
import { AskPanel } from "./AskPanel";
import { useEngine } from "./EngineSwitch";
import { useIsOwner } from "./useIsOwner";

const QUESTIONS = ["What does this mean?", "How can I use this in daily life?"];

/** The `ask` function reads this many characters, and drops the rest. */
const MAX_QUESTION = 500;

const shorten = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…` : text;

/** The reader's question first, so only the passage is ever cut short. */
function aboutPassage(question: string, passage: string, slug: TalkSlug): string {
  const start = `${question}\n\nThis is about a passage in “${getTalkHeader("en", slug).title}”: “`;
  return `${start}${shorten(passage, MAX_QUESTION - start.length - 1)}”`;
}

/** Questions about the words a reader selected. Nothing is sent until they ask. */
export function PassageSheet({
  visible,
  passage,
  slug,
  onClose,
  onPassage,
}: {
  visible: boolean;
  passage: string;
  slug: TalkSlug;
  onClose: () => void;
  /** Close, and show these words on this page. */
  onPassage: (words: string) => void;
}) {
  const router = useRouter();
  const { toDisplay } = useZhConvert();
  const [engine] = useEngine();
  const owner = useIsOwner();
  // A new key once it has closed, so it opens on the questions again.
  const [visit, setVisit] = useState(0);
  const next = useRef<(() => void) | null>(null);

  const open = ({ talk, find, link }: AnswerPassage) => {
    if (talk === slug) return onPassage(find);
    if (talk) next.current = () => router.push({ pathname: "/[slug]", params: { slug: talk, find } });
    else if (link) next.current = () => void WebBrowser.openBrowserAsync(link);
    else return;
    onClose();
  };

  return (
    <Sheet
      visible={visible}
      label="Ask about this passage"
      onClose={onClose}
      onClosed={() => {
        setVisit((n) => n + 1);
        next.current?.();
        next.current = null;
      }}
      scroll
    >
      <AskPanel
        key={visit}
        title="Ask about this passage"
        lead={`“${shorten(toDisplay(passage), 300)}”`}
        reading="Searching the suttas…"
        questions={QUESTIONS}
        ask={(question, signal) =>
          askSuttas(aboutPassage(question, passage, slug), signal, owner ? engine : undefined)
        }
        privacy={
          owner && engine === "claude"
            ? "Your question and this passage go to Claude, an AI made by Anthropic, through your own Mac."
            : "Your question and this passage go to Puku, an AI service."
        }
        from="From the suttas"
        note="The quotes are word for word from the translations."
        onPassage={open}
      />
    </Sheet>
  );
}
