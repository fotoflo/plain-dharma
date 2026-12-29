/**
 * Asks the `ask` function on Supabase, which finds passages in the suttas and has
 * Puku or Claude answer from them. The function and its replies: docs/architecture/ask.md.
 *
 * It gets the question, the conversation so far and a random id for the daily limit. The id is only for this: it
 * isn't the analytics id. The owner's sign-in goes too, with their pick of who answers.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Href } from "expo-router";

import { isTalkSlug, type TalkSlug } from "@/content/talk";
import { getSupabase, SUPABASE_URL } from "@/lib/supabase";
import { track } from "@/lib/telemetry";

import type { Engine } from "./EngineSwitch";
import { collect, letGo, newTicket, tellMeLater, waitingNow } from "./waiting";

export type AnswerPassage = {
  quote: string;
  /** Words to find in the talk, to open it there. */
  find: string;
  /** The talk to open, when it's one of ours. */
  talk?: TalkSlug;
  /** Any other sutta, to open in our saved copy: "thag6.12". */
  uid?: string;
  /** Where it's from, and whose words it is. */
  source?: string;
};

export type Answer = {
  /** False when the text doesn't answer, and when someone needs help, not suttas. */
  answered: boolean;
  /** Shown whole and as it came. */
  answer: string;
  passages: AnswerPassage[];
  /** When the talk has no answer: another talk that says more. */
  readNext?: TalkSlug;
};

/** What was asked before, and the answer: "" if none came. */
export type Turn = { question: string; answer: string };

/** No answer came. `retry` if asking again could work. */
export type Trouble = { trouble: string; retry: boolean };

type Cited = {
  uid: string;
  title: string;
  quote: string;
  talk: string | null;
  source: "published" | "sujato" | "draft";
};

// The function gives each model about a minute, and Puku two tries.
const TIMEOUT_MS = 130_000;
const READER_KEY = "pd-ask-reader";

let reader: Promise<string> | undefined;

function readerId(): Promise<string> {
  reader ??= (async () => {
    const saved = await AsyncStorage.getItem(READER_KEY).catch(() => null);
    if (saved) return saved;
    const part = () => Math.random().toString(36).slice(2);
    const fresh = part() + part();
    await AsyncStorage.setItem(READER_KEY, fresh).catch(() => {});
    return fresh;
  })();
  return reader;
}

/** "mn58" → "MN 58", "thag6.12" → "Thag 6.12". */
export const reference = (uid: string) =>
  uid.replace(/^[a-z-]+/, (book) =>
    /^[dmsa]n$/.test(book) ? `${book.toUpperCase()} ` : `${book[0].toUpperCase()}${book.slice(1)} `,
  );

function toPassage(p: Cited): AnswerPassage {
  const by =
    p.source === "sujato"
      ? "translated by Bhikkhu Sujato"
      : p.source === "draft"
        ? "AI draft, not reviewed"
        : null;
  const name = p.talk ? p.title : `${p.title} (${reference(p.uid)})`;
  return {
    quote: `“${p.quote}”`,
    find: p.quote,
    talk: p.talk && isTalkSlug(p.talk) ? p.talk : undefined,
    uid: p.uid,
    source: by ? `${name}, ${by}` : name,
  };
}

/** Where a quote opens: always in the app, at its own words. */
export function placeOf({ talk, uid, find }: AnswerPassage): Href | null {
  if (talk) return { pathname: "/[slug]", params: { slug: talk, find } };
  return uid ? { pathname: "/sutta/[uid]", params: { uid, find } } : null;
}

const NOT_READY: Trouble = { trouble: "Ask isn't ready yet. Please come back later.", retry: false };
const FAILED: Trouble = { trouble: "Something went wrong, so there's no answer.", retry: true };

/** What `ask` sent, for the screen. Null if it isn't an answer. */
function toAnswer(body: unknown): Answer | null {
  const a = body as { answered?: unknown; answer?: unknown; passages?: unknown } | null;
  if (typeof a?.answer !== "string" || !Array.isArray(a.passages)) return null;
  return {
    answered: a.answered === true,
    answer: a.answer,
    passages: (a.passages as Cited[]).map(toPassage),
  };
}

let asking = 0;
/** True while a page is open that will show the answer itself. */
export const isAsking = () => asking > 0;

/** The question a reader left the app on, and its answer, once. Null if there isn't one. */
export async function askedEarlier(): Promise<{ question: string; reply: Answer } | null> {
  const waiting = isAsking() ? null : await waitingNow();
  const reply = waiting && toAnswer(await collect(waiting));
  return reply && { question: waiting.question, reply };
}

/** Never throws. Stopping it with `signal` gives a Trouble nobody needs to see. */
export async function askSuttas(
  question: string,
  earlier: Turn[],
  signal: AbortSignal,
  /** Only for the owner: everyone else gets Puku. */
  engine?: Engine,
  /** A talk's slug or a sutta's uid, to answer from that one only. */
  about?: string,
): Promise<Answer | Trouble> {
  if (!SUPABASE_URL) return NOT_READY;
  track("ask", undefined, engine ?? "puku");
  const ticket = newTicket();
  const at = Date.now();
  if (ticket) void tellMeLater(ticket, question);
  asking++;
  // Once there is a reply. Without one, the answer may still be fetched when they are back online.
  let settled = false;
  const stop = new AbortController();
  const onAbort = () => stop.abort();
  signal.addEventListener("abort", onAbort);
  let late = false;
  const timer = setTimeout(() => {
    late = true;
    stop.abort();
  }, TIMEOUT_MS);
  try {
    const session = engine && (await getSupabase()?.auth.getSession());
    const token = session?.data.session?.access_token;
    const res = await fetch(`${SUPABASE_URL}/functions/v1/ask`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({ question, earlier, reader: await readerId(), engine, about, ticket }),
      signal: stop.signal,
    });
    const body = await res.json().catch(() => null);
    settled = true;
    if (res.status === 429 && typeof body?.error === "string") {
      return { trouble: body.error, retry: false };
    }
    // Supabase sends its own 503 when a function won't start.
    if (res.status === 503 && typeof body?.error === "string") return NOT_READY;
    return (res.ok && toAnswer(body)) || FAILED;
  } catch {
    // The phone hangs up soon after they leave the app. The server may have kept the answer.
    if (ticket && !signal.aborted && (await waitingNow())?.ticket === ticket) {
      const kept = toAnswer(await collect({ ticket, question, at }, signal));
      if (kept) return kept;
    }
    return late
      ? { trouble: "That took too long, so there's no answer.", retry: true }
      : { trouble: "Couldn't reach Ask. Check your internet connection.", retry: true };
  } finally {
    asking--;
    if (ticket && (settled || signal.aborted)) void letGo(ticket);
    clearTimeout(timer);
    signal.removeEventListener("abort", onAbort);
  }
}
