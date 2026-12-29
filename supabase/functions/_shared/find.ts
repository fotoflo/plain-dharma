import { admin } from "./server.ts";
import { mix, type Passage, searches, type Turn } from "./answer.ts";
import { withMeanings } from "./sutta-words.ts";

// gte-small comes with the Edge Runtime, so searching needs no key and costs nothing per call.
const model = new Supabase.ai.Session("gte-small");

async function search(question: string): Promise<Passage[]> {
  const embedding = await model.run(withMeanings(question), { mean_pool: true, normalize: true });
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

/** The question in a request, or "" if there isn't one, and the turns before it. */
export async function questionIn(req: Request): Promise<{ question: string; earlier: Turn[]; reader: string; engine: string; pass: string; gentle: boolean }> {
  const raw = await req.json().catch(() => null);
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const earlier = (Array.isArray(raw?.earlier) ? raw.earlier : []).slice(-20)
    .map((t: Partial<Turn> | null) => ({ question: text(t?.question, 500), answer: text(t?.answer, 1500) }))
    .filter((t: Turn) => t.question);
  return { question: text(raw?.question, 500), earlier, reader: text(raw?.reader, 100), engine: text(raw?.engine, 20), pass: text(raw?.pass, 20_000), gentle: raw?.gentle === true };
}
