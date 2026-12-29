// Answers through Puku, whose API has the form of Anthropic's Messages API.
// Used by `ask` when PUKU_API_KEY is set, and by scripts/try-puku.ts.

import { type About, prompt, SCHEMA, SYSTEM, type Passage, type Turn } from "./answer.ts";
import { type Tokens, tokens } from "./usage.ts";

export type PukuReply = { output?: unknown; failure?: string; model: string; used: Tokens };

// The rules go in the user turn, not in `system`: Puku's gateway has dropped that field
// without an error (September 2026), and these rules cover readers in danger.
const text = (question: string, shown: Passage[], earlier: Turn[], danger: boolean, about?: About) =>
  `<instructions>\n${SYSTEM}\n\nReply with one JSON object and nothing else, in this form:\n${JSON.stringify(SCHEMA)}\n</instructions>\n\n${prompt(question, shown, earlier, danger, about)}`;

/** The object in a reply, with or without a code fence around it. */
function object(reply: string): unknown {
  return JSON.parse(reply.slice(reply.indexOf("{"), reply.lastIndexOf("}") + 1));
}

/** `output` is null when the model declined. `failure` says why there is no usable reply after two tries. */
export async function askPuku(
  { apiKey, baseUrl, model }: { apiKey: string; baseUrl: string; model: string },
  question: string,
  shown: Passage[],
  earlier: Turn[] = [],
  danger = false,
  about?: About,
): Promise<PukuReply> {
  let failure = "";
  const used: Tokens = { in: null, out: null }; // both tries together
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(`${baseUrl.replace(/\/+$/, "")}/v1/messages`, {
        method: "POST",
        headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({
          model,
          max_tokens: 4000,
          output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
          messages: [{ role: "user", content: text(question, shown, earlier, danger, about) }],
        }),
        signal: AbortSignal.timeout(50_000),
      });
      if (!res.ok) {
        failure = `status ${res.status}`;
        if (res.status < 500 && res.status !== 429) break; // asking again won't help
        continue;
      }
      const r = await res.json();
      const t = tokens(r.usage);
      if (t.in !== null) { used.in = (used.in ?? 0) + t.in; used.out = (used.out ?? 0) + (t.out ?? 0); }
      if (r.stop_reason === "refusal") return { output: null, model: String(r.model), used };
      if (r.stop_reason !== "end_turn") { failure = `stopped: ${r.stop_reason}`; continue; }
      const reply = (r.content as { type: string; text?: string }[]).filter((b) => b.type === "text").map((b) => b.text).join("");
      return { output: object(reply), model: String(r.model), used };
    } catch (e) {
      failure = (e as Error).name; // never the message: it can hold part of the reply
    }
  }
  return { failure, model, used };
}
