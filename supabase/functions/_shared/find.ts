import { admin } from "./server.ts";
import { type About, mix, partsOf, type Passage, searches, toShow, type Turn } from "./answer.ts";
import { isUid } from "./sutta-text.ts";
import { withMeanings } from "./sutta-words.ts";
import { ticketIn } from "./waiting.ts";

// gte-small comes with the Edge Runtime, so searching needs no key and costs nothing per call.
const model = new Supabase.ai.Session("gte-small");

const meaning = (question: string): Promise<number[]> =>
  model.run(withMeanings(question), { mean_pool: true, normalize: true });

async function search(question: string): Promise<Passage[]> {
  const embedding = await meaning(question);
  const { data, error } = await admin().rpc("search_suttas", {
    query_text: question,
    query_embedding: JSON.stringify(embedding),
  });
  if (error) throw error;
  return data;
}

/** The passages that best answer a question, best first, each with its Pāli. */
export async function findPassages(question: string, earlier: Turn[] = []): Promise<Passage[]> {
  const [first, second] = await Promise.all(searches(question, earlier).map(search));
  return second ? mix(first, second) : first;
}

/**
 * What to answer from. With `about`, a talk's slug or a sutta's uid, only that sutta's own
 * passages; if we don't have it, the usual search.
 */
export async function passagesFor(
  question: string,
  earlier: Turn[],
  about: string,
): Promise<{ shown: Passage[]; about?: About }> {
  if (about) {
    const { data, error } = await admin().from("sutta_passages")
      .select("id, uid, title, slug, from_id, to_id, heading, source, body, pali, embedding")
      .eq(isUid(about) ? "uid" : "slug", about).in("source", ["sujato", "published"]);
    if (error) throw error;
    if (data.length) {
      const asked = await meaning(searches(question, earlier)[0]);
      const { shown, whole } = partsOf(data.map(({ embedding, ...p }) => {
        // Both are of length 1, so this is how alike they are.
        const its: number[] = JSON.parse(embedding);
        return { ...p, near: its.reduce((sum, n, i) => sum + n * asked[i], 0) };
      }));
      return { shown, about: { uid: data[0].uid, title: data[0].title, whole } };
    }
  }
  return { shown: toShow(await findPassages(question, earlier)) };
}

/** The question in a request, or "" if there isn't one, and the turns before it. */
export async function questionIn(req: Request): Promise<{ question: string; earlier: Turn[]; reader: string; engine: string; about: string; ticket: string | null }> {
  const raw = await req.json().catch(() => null);
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const earlier = (Array.isArray(raw?.earlier) ? raw.earlier : []).slice(-20)
    .map((t: Partial<Turn> | null) => ({ question: text(t?.question, 500), answer: text(t?.answer, 1500) }))
    .filter((t: Turn) => t.question);
  return { question: text(raw?.question, 500), earlier, reader: text(raw?.reader, 100), engine: text(raw?.engine, 20), about: text(raw?.about, 60), ticket: ticketIn(raw?.ticket) };
}
