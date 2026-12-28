"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";

import { LineIcon } from "@/components/icons";
import { LinkedText } from "@/components/LinkedText";
import { askSuttas, type Answer, type Passage, type Trouble } from "@/lib/ask";
import { cardSeen, noCardToday, noteReply, soundsHard, useCards } from "@/lib/donation-card";

import { DonateCard } from "./DonateCard";

type Exchange = {
  /** As the reader sees it. */
  question: string;
  /** Null while the answer is on its way. */
  reply: Answer | Trouble | null;
};

/** Answered, and nothing in the reader's words sounds like a hard time. */
const isCalm = ({ question, reply }: Exchange) =>
  reply !== null && "answer" in reply && reply.answered && !soundsHard(question);

/** The Ask page's conversation, for coming back from a passage. Gone when the tab reloads. */
let kept: Exchange[] = [];

const ROW =
  "flex w-full items-center gap-3 border-b border-divider py-4 text-left font-serif text-lg leading-snug text-ink no-underline transition-colors hover:text-accent hover:no-underline";

/**
 * Ask a question, get a short answer with the passages it rests on, and carry on from
 * there. The conversation is kept only while this is open or, on its own page, while the
 * tab is.
 *
 * `ph-no-capture` keeps the questions and answers out of the site's analytics, as the
 * privacy page says. Anything that shows them has to stay inside it.
 */
export function AskPanel({
  title,
  lead,
  questions,
  phrase = (q) => q,
  page = false,
  onPassage,
}: {
  title: string;
  lead: ReactNode;
  /** Ones to press. */
  questions: string[];
  /** Turns the reader's words into what is sent. */
  phrase?: (question: string) => string;
  /** On a page of its own, not in a sheet. */
  page?: boolean;
  onPassage: (p: Passage) => void;
}) {
  const [talk, setTalk] = useState<Exchange[]>(() => (page ? kept : []));
  const asking = useRef<AbortController | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const latest = useRef<HTMLDivElement>(null);
  useEffect(() => () => asking.current?.abort(), []);
  // Google Analytics listens on the document for links to other sites and records the
  // address. Which one a reader followed from a reply, like a crisis line, is theirs alone.
  useEffect(() => {
    const panel = top.current;
    const keep = (e: MouseEvent) => {
      if ((e.target as Element).closest('a[target="_blank"]')) e.stopPropagation();
    };
    panel?.addEventListener("click", keep);
    return () => panel?.removeEventListener("click", keep);
  }, []);
  useEffect(() => {
    if (page) kept = talk.filter((t) => t.reply !== null);
  }, [page, talk]);

  const count = talk.length;
  const waiting = talk.at(-1)?.reply === null;
  const cards = useCards();
  const latestReply = talk.at(-1)?.reply;
  const cardAfterAnswer = cards.afterAnswer && count > 0 && talk.every(isCalm);
  const cardAtStop =
    cards.atStop && !!latestReply && "stop" in latestReply && !!latestReply.stop && !talk.some((t) => soundsHard(t.question));
  const settled = useRef(false);
  // To the new question when it's sent, and again when its answer comes, but not on
  // coming back: the browser returns to where the reader was.
  useEffect(() => {
    if (!settled.current) {
      settled.current = true;
      return;
    }
    if (count > 0) latest.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [count, waiting]);

  /** `before` is the conversation this question follows. */
  const send = async (question: string, before: Exchange[]) => {
    asking.current?.abort();
    const mine = new AbortController();
    asking.current = mine;
    if (cardAfterAnswer) cardSeen(); // and they asked on
    if (soundsHard(question)) noCardToday();
    setTalk([...before, { question, reply: null }]);
    const earlier = before.map(({ question: q, reply }) => ({
      question: q,
      answer: reply && "answer" in reply ? reply.answer : "",
    }));
    const reply = await askSuttas(phrase(question), earlier, mine.signal);
    if (mine.signal.aborted) return;
    if ("answer" in reply) noteReply(reply);
    setTalk([...before, { question, reply }]);
  };
  const leave = () => {
    asking.current?.abort();
    setTalk([]);
    top.current?.scrollIntoView({ block: "nearest" });
  };

  const Title = page ? "h1" : "h2";
  return (
    <div ref={top} className="ph-no-capture scroll-mt-24">
      {count > 0 ? (
        <button
          type="button"
          onClick={leave}
          className="flex h-12 items-center gap-2 font-sans text-base text-link hover:text-accent"
        >
          <LineIcon name="back" /> Questions
        </button>
      ) : (
        <>
          <Title className={`font-serif leading-tight text-ink ${page ? "text-4xl sm:text-5xl" : "text-2xl"}`}>
            {title}
          </Title>
          <div className={`mt-3 font-serif leading-relaxed text-ink/80 ${page ? "text-lg" : "text-base"}`}>{lead}</div>
          <div className="mt-4">
            {questions.map((q) => (
              <button key={q} type="button" onClick={() => void send(q, [])} className={ROW}>
                <span className="flex-1">{q}</span>
                <LineIcon name="chevron" className="h-4 w-4 shrink-0 text-link" />
              </button>
            ))}
          </div>
        </>
      )}

      {talk.map(({ question, reply }, i) => {
        const last = i === count - 1;
        return (
          <div
            key={i}
            ref={last ? latest : undefined}
            className={`scroll-mt-12 ${i > 0 ? "mt-6 border-t border-divider pt-5" : ""}`}
          >
            <h2 className="font-serif text-2xl leading-tight text-ink [overflow-wrap:anywhere]">{question}</h2>
            <div aria-live="polite">
              {reply === null ? (
                <p className="flex items-center gap-3 py-8 font-serif text-lg text-ink/80">
                  <span
                    aria-hidden="true"
                    className="h-5 w-5 animate-spin rounded-full border-2 border-accent border-r-transparent motion-reduce:animate-none"
                  />
                  Searching the suttas…
                </p>
              ) : (
                <Reply
                  reply={reply}
                  onRetry={last ? () => void send(question, talk.slice(0, i)) : undefined}
                  onPassage={onPassage}
                />
              )}
            </div>
          </div>
        );
      })}

      {cardAfterAnswer && (
        <DonateCard onKeep={() => top.current?.querySelector<HTMLInputElement>("form input")?.focus()} />
      )}
      {cardAtStop && <DonateCard />}
      <AskField
        placeholder={count > 0 ? "Ask a follow-up" : "Ask your own question"}
        waiting={waiting}
        onAsk={(q) => void send(q, talk)}
      />
      <p className="mt-3 font-sans text-xs leading-relaxed text-ink/70">
        Your question goes to an AI service called Puku. Please leave out names and private details.{" "}
        <Link href="/privacy" className="text-link underline underline-offset-2">
          Privacy
        </Link>
      </p>
    </div>
  );
}

function Reply({
  reply,
  onRetry,
  onPassage,
}: {
  reply: Answer | Trouble;
  onRetry?: () => void;
  onPassage: (p: Passage) => void;
}) {
  if ("trouble" in reply) {
    return (
      <>
        <p className="mt-3 font-serif text-lg leading-relaxed text-ink">
          <LinkedText>{reply.trouble}</LinkedText>
        </p>
        <p className="mt-3 font-serif text-base leading-relaxed text-ink/80">
          <LinkedText>
            If you’re in danger or thinking of hurting yourself, call your local emergency number or a
            crisis line now. findahelpline.com lists them by country.
          </LinkedText>
        </p>
        {reply.retry && onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="mt-4 rounded-full bg-accent-strong px-6 py-2.5 font-sans text-sm font-medium text-white hover:opacity-90"
          >
            Try again
          </button>
        )}
      </>
    );
  }
  return (
    <>
      <p className="mt-3 whitespace-pre-line font-serif text-lg leading-relaxed text-ink">
        <LinkedText>{reply.answer}</LinkedText>
      </p>
      {reply.passages.length > 0 && (
        <div className="mt-5">
          <h3 className="font-sans text-sm text-ink/70">From the suttas</h3>
          {reply.passages.map((p) => (
            <Link
              key={p.quote}
              href={p.path}
              prefetch={false}
              onClick={(e) => {
                // Let a new tab or window open the usual way.
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                e.preventDefault();
                onPassage(p);
              }}
              className={ROW}
            >
              <span className="flex-1">
                “{p.quote}”
                <span className="mt-1 block font-sans text-sm text-link">{p.source}</span>
              </span>
              <LineIcon name="chevron" className="h-4 w-4 shrink-0 text-link" />
            </Link>
          ))}
        </div>
      )}
      {/* Not under a reply without an answer: it may be telling someone to get help. */}
      {reply.answered && (
        <p className="mt-4 font-sans text-sm text-ink/70">
          AI can get this wrong. The quotes are word for word from the translations.
        </p>
      )}
    </>
  );
}

function AskField({
  placeholder,
  waiting,
  onAsk,
}: {
  placeholder: string;
  /** For an answer. The next question can be typed, but not sent. */
  waiting: boolean;
  onAsk: (question: string) => void;
}) {
  const [text, setText] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    if (!q || waiting) return;
    setText("");
    onAsk(q);
  };
  return (
    <form
      onSubmit={submit}
      className="mt-6 flex items-center rounded-full border border-divider bg-sheet pl-5 pr-1.5 focus-within:border-accent"
    >
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        maxLength={300}
        autoComplete="off"
        enterKeyHint="send"
        className="h-14 min-w-0 flex-1 bg-transparent font-serif text-lg text-ink outline-none placeholder:text-ink/60"
      />
      <button
        type="submit"
        disabled={!text.trim() || waiting}
        aria-label="Send"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-strong text-white disabled:opacity-50"
      >
        <LineIcon name="up" />
      </button>
    </form>
  );
}
