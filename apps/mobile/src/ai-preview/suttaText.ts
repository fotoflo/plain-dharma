import { SUPABASE_URL } from "@/lib/supabase";

export type SuttaText = {
  uid: string;
  title: string;
  /** Whose words: ours, or Bhikkhu Sujato's. */
  source: "published" | "sujato";
  paragraphs: string[];
};

const TIMEOUT_MS = 20_000;
/** Kept until the app closes, so going back to one is instant. */
const opened = new Map<string, SuttaText>();

/** Our saved copy of any sutta, from the `sutta` function. Null if it couldn't be had. */
export async function fetchSutta(uid: string): Promise<SuttaText | null> {
  const known = opened.get(uid);
  if (known || !SUPABASE_URL) return known ?? null;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${SUPABASE_URL}/functions/v1/sutta`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid }),
      signal: stop.signal,
    });
    const body = await res.json();
    if (!res.ok || !Array.isArray(body?.paragraphs)) return null;
    opened.set(uid, body);
    return body;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Part of one paragraph, as positions in its text. */
export type Span = { paragraph: number; start: number; end: number };

const LETTER = /\p{L}/u;

/**
 * Where these words are: one span, or more if they run on into the next paragraph.
 * Only letters count, because quotes come with plainer punctuation.
 */
export function spansOf(paragraphs: string[], words: string): Span[] {
  const wanted = [...words.toLowerCase()].filter((c) => LETTER.test(c)).join("");
  let all = "";
  const at: { paragraph: number; index: number }[] = [];
  paragraphs.forEach((text, paragraph) => {
    for (let index = 0; index < text.length; index++) {
      if (!LETTER.test(text[index])) continue;
      all += text[index].toLowerCase();
      at.push({ paragraph, index });
    }
  });
  const from = wanted ? all.indexOf(wanted) : -1;
  if (from < 0) return [];
  const spans: Span[] = [];
  for (const { paragraph, index } of at.slice(from, from + wanted.length)) {
    const last = spans.at(-1);
    if (last?.paragraph === paragraph) last.end = index + 1;
    else spans.push({ paragraph, start: index, end: index + 1 });
  }
  return spans;
}
