import { admin } from "./server.ts";
import type { Passage } from "./answer.ts";
import { withMeanings } from "./sutta-words.ts";

// gte-small comes with the Edge Runtime, so searching needs no key and costs nothing per call.
const model = new Supabase.ai.Session("gte-small");

/** The passages that best answer a question, best first, each with its Pāli. */
export async function findPassages(question: string): Promise<Passage[]> {
  const embedding = await model.run(withMeanings(question), { mean_pool: true, normalize: true });
  const { data, error } = await admin().rpc("search_suttas", {
    query_text: question,
    query_embedding: JSON.stringify(embedding),
  });
  if (error) throw error;
  return data;
}

/** The question in a request, or "" if there isn't one. */
export async function questionIn(req: Request): Promise<{ question: string; reader: string; engine: string }> {
  const raw = await req.json().catch(() => null);
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  return { question: text(raw?.question, 500), reader: text(raw?.reader, 100), engine: text(raw?.engine, 20) };
}
