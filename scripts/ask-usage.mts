/**
 * What the Ask answers used, in @aimhuge/token-terminal, on this computer only.
 *
 *   node --env-file=.env.local scripts/ask-usage.mts      then open http://localhost:8017
 *
 * The package is read from ~/dev/components (TOKEN_TERMINAL to change). Released in v0.12.0 there.
 */
import { createServer } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";

import tailwind from "@tailwindcss/postcss";
import { build } from "esbuild";
import postcss from "postcss";

type Row = { id: string; asked_at: string; engine: string; model: string; status: string; tokens_in: number | null; tokens_out: number | null };

const URL_ = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.SUPABASE_SECRET_KEY!;
const PORT = Number(process.env.PORT ?? 8017);
const PACKAGE = process.env.TOKEN_TERMINAL ?? join(homedir(), "dev/components/packages/token-terminal");
const here = import.meta.dirname;

async function rows(days: number): Promise<Row[]> {
  const since = days ? `&asked_at=gte.${new Date(Date.now() - days * 864e5).toISOString()}` : "";
  const all: Row[] = [];
  for (;;) {
    const res = await fetch(`${URL_}/rest/v1/ask_tokens?select=*${since}&order=asked_at.desc,id&limit=1000&offset=${all.length}`, { headers: { apikey: KEY } });
    if (!res.ok) throw new Error(`ask_tokens ${res.status}`);
    const page: Row[] = await res.json();
    all.push(...page);
    if (page.length < 1000) return all;
  }
}

/** TokenTerminalStats. Costs are left out: the Mac runs on a subscription, and Puku has no price. */
function stats(all: Row[]) {
  const sum = (list: Row[], key: "tokens_in" | "tokens_out") => list.reduce((n, r) => n + (r[key] ?? 0), 0);
  const total = (list: Row[]) => sum(list, "tokens_in") + sum(list, "tokens_out");
  const ranking = (title: string, key: "engine" | "model") => ({
    title,
    items: [...Map.groupBy(all, (r) => r[key])]
      .map(([label, list]) => ({ label, cost: null, tokens: total(list), requests: list.length }))
      .sort((a, b) => b.tokens - a.tokens),
  });
  return {
    totalCostUsd: null,
    totalPromptTokens: sum(all, "tokens_in"),
    totalCompletionTokens: sum(all, "tokens_out"),
    totalTokens: total(all),
    totalRequests: all.length,
    unpricedRequests: all.length,
    unmeteredRequests: all.filter((r) => r.tokens_in === null).length,
    rankings: [ranking("Who answered", "engine"), ranking("Model", "model")],
    recentLogs: all.slice(0, 50).map((r) => ({
      id: r.id, createdAt: r.asked_at, operation: r.engine, model: r.model, status: r.status,
      totalTokens: r.tokens_in === null ? null : r.tokens_in + (r.tokens_out ?? 0), estimatedCostUsd: null,
    })),
  };
}

const page = `import { createRoot } from "react-dom/client"; import { TokenTerminal } from "${PACKAGE}/dist/client/index.js";
createRoot(document.getElementById("root")!).render(<TokenTerminal statsUrl="/stats" subtitle="Ask on Plain Dharma" initialDays={7} showCost={false} />);`;
const js = (await build({
  stdin: { contents: page, loader: "tsx", resolveDir: here },
  bundle: true, write: false, minify: true, format: "esm", jsx: "automatic", nodePaths: [join(here, "../node_modules"), join(here, "../../../../node_modules")],
  define: { "process.env.NODE_ENV": '"production"' },
})).outputFiles[0].text;
const css = (await postcss([tailwind()]).process(
  `@import "tailwindcss" source(none);\n@import "${PACKAGE}/token-terminal.css";\nbody { background: #050508; margin: 0 16px; }`,
  { from: join(here, "ask-usage.css") },
)).css;
const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Ask: tokens used</title><link rel="stylesheet" href="/app.css"><div id="root"></div><script type="module" src="/app.js"></script></html>`;

createServer(async (req, res) => {
  const send = (type: string, body: string, code = 200) => res.writeHead(code, { "Content-Type": type, "Cache-Control": "no-store" }).end(body);
  // Only this computer's own pages: another site can't point its name at this address.
  if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? "")) return send("text/plain", "no", 403);
  const url = new URL(req.url ?? "/", "http://localhost");
  if (url.pathname === "/app.js") return send("text/javascript", js);
  if (url.pathname === "/app.css") return send("text/css", css);
  if (url.pathname === "/") return send("text/html", html);
  if (url.pathname !== "/stats") return send("text/plain", "not found", 404);
  try {
    send("application/json", JSON.stringify(stats(await rows(Number(url.searchParams.get("days")) || 0))));
  } catch (e) {
    console.error((e as Error).message);
    send("application/json", "{}", 502);
  }
}).listen(PORT, "127.0.0.1", () => console.log(`http://localhost:${PORT}`));
