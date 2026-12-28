/**
 * Asks the `ask` function on Supabase, which finds passages in the suttas and has an AI
 * answer from them. The function and its replies: docs/architecture/ask.md. The app's
 * version is apps/mobile/src/ai-preview/ask.ts.
 *
 * It gets the question, the conversation so far, and a random id for the daily limit that
 * is used for nothing else. No key: the function takes questions from anyone, within its
 * limits.
 */

import { isTalkSlug, talkWebPath, type TalkSlug } from "@plain-dharma/content/talk";

// Not a secret: it is also the address of every illustration and recording.
export const FUNCTIONS = `${
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://ffoiltrarbdbibmymlqm.supabase.co"
}/functions/v1`;

export type Passage = {
  quote: string;
  /** Which sutta, and whose words. */
  source: string;
  /** Where to read it, on this site. */
  path: string;
  talk?: TalkSlug;
};

/** `answered` is false when the suttas don't answer, and when someone needs help instead. */
export type Answer = { answered: boolean; answer: string; passages: Passage[] };

/** No answer came. `retry` if asking again could work, `stop` if the day's questions are used up. */
export type Trouble = { trouble: string; retry: boolean; stop?: boolean };

/** What was asked before, and the answer: "" if none came. */
export type Turn = { question: string; answer: string };

type Cited = {
  uid: string;
  title: string;
  quote: string;
  talk: string | null;
  source: "published" | "sujato" | "draft";
};

// The function gives the AI about a minute, and two tries.
const TIMEOUT_MS = 130_000;
const READER_KEY = "pd-ask-reader";

let reader = "";

function readerId(): string {
  if (reader) return reader;
  try {
    reader = localStorage.getItem(READER_KEY) ?? "";
  } catch {}
  if (!reader) {
    reader = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) => n.toString(36)).join("");
    try {
      localStorage.setItem(READER_KEY, reader);
    } catch {}
  }
  return reader;
}

/** "mn58" → "MN 58", "thag6.12" → "Thag 6.12". */
export const reference = (uid: string) =>
  uid.replace(/^[a-z-]+/, (book) =>
    /^[dmsa]n$/.test(book) ? `${book.toUpperCase()} ` : `${book[0].toUpperCase()}${book.slice(1)} `,
  );

export const suttaPath = (uid: string) => `/sutta?uid=${encodeURIComponent(uid)}`;

function toPassage({ uid, title, quote, talk, source }: Cited): Passage {
  const ours = talk && isTalkSlug(talk) ? talk : undefined;
  const by =
    source === "sujato"
      ? ", translated by Bhikkhu Sujato"
      : source === "draft"
        ? ", AI draft, not reviewed"
        : "";
  return {
    quote,
    source: `${ours ? title : `${title} (${reference(uid)})`}${by}`,
    path: ours ? talkWebPath(ours) : suttaPath(uid),
    talk: ours,
  };
}

const NOT_READY: Trouble = { trouble: "Ask isn’t ready yet. Please come back later.", retry: false };
const FAILED: Trouble = { trouble: "Something went wrong, so there’s no answer.", retry: true };

/** The limits start again at midnight UTC, which is another hour, and maybe today, for the reader. */
function askAgain(): string {
  const now = new Date();
  const reset = new Date(now);
  reset.setUTCHours(24, 0, 0, 0);
  const time = reset.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `You can ask again at ${time} ${reset.getDate() === now.getDate() ? "today" : "tomorrow"}.`;
}

/** Never throws. Stopping it with `signal` gives a Trouble nobody needs to see. */
export async function askSuttas(
  question: string,
  earlier: Turn[],
  signal: AbortSignal,
): Promise<Answer | Trouble> {
  const stop = new AbortController();
  const onAbort = () => stop.abort();
  signal.addEventListener("abort", onAbort);
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    stop.abort();
  }, TIMEOUT_MS);
  try {
    const res = await fetch(`${FUNCTIONS}/ask`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question, earlier, reader: readerId() }),
      signal: stop.signal,
    });
    const body = await res.json().catch(() => null);
    if (res.status === 429 && (body?.limit === "reader" || body?.limit === "everyone")) {
      const what =
        body.limit === "reader" ? "That’s all your questions for today." : "Ask has answered all it can today.";
      return { trouble: `${what} ${askAgain()}`, retry: false, stop: true };
    }
    if (res.status === 429 && typeof body?.error === "string") {
      return { trouble: body.error, retry: false };
    }
    // Supabase sends its own 503 when a function won't start.
    if (res.status === 503 && typeof body?.error === "string") return NOT_READY;
    if (!res.ok || typeof body?.answer !== "string" || !Array.isArray(body.passages)) return FAILED;
    return {
      answered: body.answered === true,
      answer: body.answer,
      passages: (body.passages as Cited[]).map(toPassage),
    };
  } catch {
    return late
      ? { trouble: "That took too long, so there’s no answer.", retry: true }
      : { trouble: "Couldn’t reach Ask. Check your internet connection.", retry: true };
  } finally {
    clearTimeout(timer);
    signal.removeEventListener("abort", onAbort);
  }
}

/** The `ask` function reads this many characters, and drops the rest. */
const MAX_QUESTION = 500;

export const shorten = (text: string, max: number) =>
  text.length > max ? `${text.slice(0, Math.max(0, max - 1)).trimEnd()}…` : text;

/** The reader's question first, so only the passage is ever cut short. */
export function aboutPassage(question: string, passage: string, title: string): string {
  const start = `${question}\n\nThis is about a passage in “${title}”: “`;
  return `${start}${shorten(passage, MAX_QUESTION - start.length - 1)}”`;
}
