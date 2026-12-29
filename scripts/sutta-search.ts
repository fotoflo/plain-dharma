/* eslint-disable @typescript-eslint/no-explicit-any -- rows and JSON from outside */
/**
 * Build and try out the sutta search index (RAG) used by the sutta-search Edge Function.
 *
 *   node scripts/sutta-search.ts setup            # once: installs the tools in the cache folder
 *   node scripts/sutta-search.ts build [--drafts] # passages + embeddings → ~/.cache/plain-dharma-search
 *   node scripts/sutta-search.ts ask "question" … # runs the real migration and search in a local Postgres
 *
 *   node scripts/sutta-search.ts embed-pali; node scripts/sutta-search.ts test   # English, Pāli and both, compared
 *
 * Readers search the live copy: `node --env-file=<main checkout>/.env.local scripts/sutta-search.ts upload`
 *
 * Every passage carries its Pāli beside the English, for matching Pāli words (with or
 * without accents) and for the answer to rest on. Every sutta is covered: the published talks in our words, the rest in Bhikkhu Sujato's
 * English. `--drafts` swaps in our AI drafts where they exist; nobody has reviewed those.
 * Embeddings are gte-small, the model built into Supabase's Edge Runtime, run locally.
 * Nothing here touches the live database. Needs `draft-suttas.ts fetch` first.
 */
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createRequire } from "node:module";
import { fold, withMeanings } from "../supabase/functions/_shared/sutta-words.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = join(ROOT, "packages/content");
const CACHE = join(homedir(), ".cache/plain-dharma-search");
const BILARA = process.env.BILARA ?? join(homedir(), ".cache/plain-dharma-drafts/bilara-data");
const EN = join(BILARA, "translation/en/sujato/sutta");
const PALI = join(BILARA, "root/pli/ms/sutta");
const PASSAGES = join(CACHE, "passages.jsonl");
/** gte-small reads 512 tokens, about 2,000 characters; shorter passages match more sharply. */
const TARGET = 900;

type Unit = { from: string | null; to: string | null; heading?: string; text: string };
type Row = {
  id: string; uid: string; title: string; slug: string | null; from_id: string | null; to_id: string | null;
  heading: string | null; source: "published" | "draft" | "sujato"; body: string; pali: string; category: string | null; tags: string[];
};

const readJson = (p: string) => JSON.parse(readFileSync(p, "utf8"));
const tool = (name: string) => import(pathToFileURL(createRequire(join(CACHE, "package.json")).resolve(name)).href);

function setup() {
  mkdirSync(CACHE, { recursive: true });
  if (!existsSync(join(CACHE, "package.json"))) writeFileSync(join(CACHE, "package.json"), '{"private":true,"type":"module"}\n');
  execFileSync("npm", ["i", "@huggingface/transformers@4.3.2", "@electric-sql/pglite", "@electric-sql/pglite-pgvector"],
    { cwd: CACHE, stdio: "inherit" });
}

const files = (dir: string, end: string) =>
  existsSync(dir) ? (readdirSync(dir, { recursive: true }) as string[]).filter((f) => f.endsWith(end)).map((f) => join(dir, f)) : [];

/** Joins neighbours up to TARGET characters, never across a heading or, once long enough, a verse group or short sutta. */
function chunk(units: Unit[], order: (id: string) => number): Unit[] {
  const out: Unit[] = [];
  const text = (id: string | null) => id?.split(":")[0];
  for (const u of units) {
    const last = out.at(-1);
    const fits = last && last.text.length + u.text.length <= TARGET && last.heading === u.heading &&
      (!last.from || !u.from || text(last.from) === text(u.from) || last.text.length < 200);
    if (fits) {
      last.text += "\n\n" + u.text;
      last.from ??= u.from;
      // Our talks don't always follow the source's order, so keep the later end.
      if (u.to && (!last.to || order(u.to) > order(last.to))) last.to = u.to;
      if (u.from && order(u.from) < order(last.from!)) last.from = u.from;
    } else out.push({ ...u });
  }
  return out;
}

function sujato(path: string): { uid: string; title: string; units: Unit[] } {
  const uid = basename(path).replace("_translation-en-sujato.json", "");
  const segs = Object.entries(readJson(path) as Record<string, string>).filter(([, t]) => t.trim());
  const heads = segs.filter(([id]) => /:0(\.|$)/.test(id));
  const units: Unit[] = [];
  let para = "";
  for (const [id, t] of segs) {
    if (/:0(\.|$)/.test(id) || /\.0$/.test(id)) continue;
    const p = id.replace(/\.\d+$/, "").replace(/(dhp\d+):\d+$/, "$1");
    const last = units.at(-1);
    if (last && p === para && last.text.length < TARGET * 1.5) {
      last.text += " " + t.trim();
      last.to = id;
    } else units.push({ from: id, to: id, text: t.trim() });
    para = p;
  }
  // In a file of several short suttas, the last title belongs only to the last of them.
  const texts = new Set(heads.map(([id]) => id.split(":")[0]));
  return { uid, title: (texts.size > 1 ? heads.slice(0, 2).map(([, t]) => t.trim()).join(": ") : heads.at(-1)?.[1].trim()) ?? uid, units };
}

function published(slug: string): { title: string; units: Unit[] } {
  const path = [join(CONTENT, "more/en"), join(CONTENT, "en")].map((d) => join(d, `${slug}.mdx`)).find(existsSync)!;
  const raw = readFileSync(path, "utf8");
  const title = raw.match(/^title: (.+)$/m)![1].replace(/^["']|["']$/g, "");
  const align = ["align", "search-align"].map((d) => join(CONTENT, d, `${slug}.json`)).find(existsSync);
  if (align) {
    const rows: { from: string | null; to?: string | null; heading?: string; en: string }[] = readJson(align);
    return { title, units: rows.map((r) => ({ from: r.from, to: r.to ?? r.from, heading: r.heading, text: r.en })) };
  }
  let heading: string | undefined;
  const units: Unit[] = [];
  for (const block of raw.replace(/^---[\s\S]*?\n---\n/, "").replace(/\{\/\*.*?\*\/\}/g, "").split(/\n\s*\n/)) {
    const b = block.trim();
    if (b.startsWith("## ")) heading = b.slice(3);
    else if (b && b !== "---") units.push({ from: null, to: null, heading, text: b });
  }
  return { title, units };
}

function passages(withDrafts: boolean): Row[] {
  const talks: Record<string, { slug: string; category: string; tags: string[] }> = readJson(join(CONTENT, "sutta-tags.json")).talks;
  const drafts = new Map(files(join(CONTENT, "drafts"), ".json").map((f) => [basename(f, ".json"), readJson(f)]));
  const rows: Row[] = [];
  for (const path of files(EN, ".json").sort()) {
    const s = sujato(path);
    const talk = talks[s.uid], draft = drafts.get(s.uid);
    let { title, units } = s, source: Row["source"] = "sujato";
    if (talk) {
      ({ title, units } = published(talk.slug));
      source = "published";
    } else if (draft && withDrafts) {
      title = draft.title;
      units = draft.passages.map((p: { from: string; to: string; heading?: string; en: string }) => ({ ...p, text: p.en }));
      source = "draft";
    }
    const pali: [string, string][] = Object.entries(readJson(path.replace(EN, PALI).replace("_translation-en-sujato", "_root-pli-ms")));
    const at = new Map(pali.map(([id], i) => [id, i]));
    const chunks = chunk(units, (id) => at.get(id)!);
    const paliOf = (u: Unit, i: number) => {
      if (!u.from) return "";
      // From one passage up to the next, so Pāli that the English skips as repetition isn't lost.
      const next = chunks[i + 1]?.from, ours = source === "published";
      const start = ours || i > 0 ? at.get(u.from)! : 0;
      const end = ours ? at.get(u.to!)! : next ? at.get(next)! - 1 : pali.length - 1;
      return pali.slice(start, end + 1).filter(([id]) => !/:0(\.|$)/.test(id)).map(([, t]) => t.trim()).filter(Boolean).join(" ");
    };
    const seen = new Set<string>();
    chunks.forEach((u, i) => rows.push({
      id: u.from && !seen.has(u.from) && seen.add(u.from) ? u.from : `${s.uid}:#${i + 1}`, pali: paliOf(u, i), uid: s.uid, title, slug: talk?.slug ?? null, from_id: u.from, to_id: u.to,
      heading: u.heading ?? null, source, body: u.text, category: (talk ?? draft)?.category ?? null, tags: (talk ?? draft)?.tags ?? [],
    }));
  }
  const ids = new Set(rows.map((r) => r.id));
  if (ids.size !== rows.length) throw new Error("two passages share an id");
  return rows;
}

// Tags are everyday words ("grief", "money") that the text itself may not use.
const forEmbedding = (r: Row) => [r.title, r.tags.join(", "), r.heading, r.body].filter(Boolean).join("\n").replace(/[*_>#]+/g, "");
const key = (t: string) => createHash("sha1").update(t).digest("hex");

async function embedder() {
  const { pipeline, env } = await tool("@huggingface/transformers");
  env.cacheDir = join(CACHE, "models");
  const run = await pipeline("feature-extraction", "Supabase/gte-small", { dtype: "q8" });
  return async (texts: string[]): Promise<number[][]> => (await run(texts, { pooling: "mean", normalize: true })).tolist();
}

async function build(withDrafts: boolean) {
  const rows = passages(withDrafts);
  // Texts that haven't changed keep their embedding, so a rebuild only does the new ones.
  const known = new Map<string, number[]>();
  if (existsSync(PASSAGES)) {
    for (const l of readFileSync(PASSAGES, "utf8").trimEnd().split("\n")) {
      const { embedding, ...r } = JSON.parse(l);
      known.set(key(forEmbedding(r)), embedding);
    }
  }
  const todo = [...new Set(rows.map(forEmbedding))].filter((t) => !known.has(key(t))).sort((a, b) => a.length - b.length);
  console.log(`${rows.length} passages from ${new Set(rows.map((r) => r.uid)).size} suttas, ${todo.length} to embed`);
  if (todo.length) {
    const embed = await embedder();
    for (let i = 0; i < todo.length; i += 32) {
      const some = todo.slice(i, i + 32);
      (await embed(some)).forEach((e, j) => known.set(key(some[j]), e.map((x) => Number(x.toFixed(5)))));
      if (i % 1600 === 0) console.log(`${i}/${todo.length}`);
    }
  }
  writeFileSync(PASSAGES, rows.map((r) => JSON.stringify({ ...r, embedding: known.get(key(forEmbedding(r))) })).join("\n") + "\n");
  const count = (s: string) => rows.filter((r) => r.source === s).length;
  console.log(`wrote ${PASSAGES}: ${count("published")} published, ${count("draft")} draft, ${count("sujato")} Sujato`);
}

/** Everyday questions, with suttas that answer them well; and Pāli words, which must appear in what is found. */
const TESTS: [string, string[]][] = [
  ["How do I stop being angry at someone?", ["an10.80", "an5.161", "an5.162", "sn7.2", "sn7.3", "sn11.4", "mn21", "an7.64", "thag6.12", "dhp1-20", "dhp221-234"]],
  ["My mother died. How do I deal with grief?", ["an5.48", "an5.49", "an5.50", "sn47.13", "sn47.14", "snp3.8", "mn87", "ud8.8", "thig6.1", "thig6.2"]],
  ["How should I treat my wife?", ["dn31", "an4.53", "an4.54", "an4.55", "an7.63"]],
  ["Is it OK to drink alcohol?", ["dn31", "an5.174", "an5.178", "an5.179", "an8.39", "an8.40", "snp2.14", "ja81"]],
  ["What happens after we die?", ["mn130", "mn135", "mn136", "mn41", "mn12", "dn23", "an3.36", "an10.177", "sn56.105-107", "sn56.102", "sn42.6"]],
  ["How do I start meditating on the breath?", ["mn118", "mn10", "dn22", "mn62", "an10.60", "sn54.1", "sn54.3-4", "sn54.6", "sn54.8", "sn54.10", "sn54.13"]],
  ["How can I tell who is a good friend?", ["dn31", "an7.36", "an7.37", "snp2.3", "an8.54", "an3.133", "an3.135"]],
  ["Should I just believe what my teacher says?", ["an3.65", "an3.66", "mn95", "mn47", "an4.193", "mn76"]],
  ["What should I do with my money?", ["dn31", "an4.61", "an4.62", "an5.41", "an5.227", "an8.54", "an8.55", "an8.75", "an8.76", "sn3.19"]],
  // Added after the word list in sutta-words.ts was written, so they test it fairly.
  ["How can I fall asleep and sleep well?", ["an3.35", "an11.15", "an8.1", "an5.210", "sn10.8", "sn1.71", "sn2.3", "an7.61", "sn11.21"]],
  ["I'm sick and in pain. What did the Buddha say about that?", ["sn36.6", "sn22.1", "sn36.7", "sn36.8", "an10.60", "sn47.10", "sn52.10", "an5.121", "an5.123", "an5.124", "mn143", "sn46.14", "sn46.15", "sn46.16", "an4.157", "sn22.88", "sn22.89", "an6.16", "sn55.54"]],
  ["How do I raise my children well?", ["dn31", "an2.32-41", "an2.31-32", "an4.63", "an3.31", "iti74", "an5.39", "an4.53"]],
  ["Is it wrong to kill animals?", ["mn55", "an4.99", "mn135", "an8.39", "an8.40", "snp2.14", "sn42.8", "mn51", "sn3.9", "snp2.7", "an10.176", "an10.211", "dhp129-145", "an5.178", "an5.174", "an4.261", "an8.42", "an8.43"]],
  ["I can't stop worrying about the future", ["mn131", "mn132", "mn133", "mn134", "sn1.10", "mn2"]],
  // A sample question on the Ask screen: it should find the talks on craving.
  ["Why does wanting things hurt?", ["sn56.11", "mn9", "dn22", "mn141", "sn12.43", "dn15"]],
];
const PALI_TESTS: [string, string][] = [
  ["What does dukkha mean?", "dukkh"], ["anatta", "anatt"], ["What did the Buddha say about mettā?", "mett"],
  ["What is papañca?", "papanc"], ["How does karma work?", "kamm"],
];

async function database() {
  const { PGlite } = await tool("@electric-sql/pglite");
  const { vector } = await tool("@electric-sql/pglite-pgvector");
  const db = new PGlite({ extensions: { vector } });
  await db.exec("create schema extensions; create role anon; create role authenticated; create role service_role bypassrls;");
  await db.exec(readFileSync(join(ROOT, "supabase/migrations/20261228000000_sutta_search.sql"), "utf8"));
  const lines = readFileSync(PASSAGES, "utf8").trimEnd().split("\n");
  for (let i = 0; i < lines.length; i += 1000) {
    await db.query(
      `insert into public.sutta_passages (id, uid, title, slug, from_id, to_id, heading, source, body, pali, category, tags, embedding)
       select r->>'id', r->>'uid', r->>'title', r->>'slug', r->>'from_id', r->>'to_id', r->>'heading', r->>'source', r->>'body', r->>'pali',
              r->>'category', array(select jsonb_array_elements_text(r->'tags')), (r->>'embedding')::extensions.vector
       from jsonb_array_elements($1::jsonb) r`, [`[${lines.slice(i, i + 1000).join(",")}]`]);
  }
  await db.exec("grant usage on schema extensions to service_role, anon; set role anon;");
  for (const sql of ["select 1 from public.sutta_passages", "select public.search_suttas('x', null)"]) {
    const refused = await db.query(sql).then(() => false, (e: Error) => /permission denied/.test(e.message));
    if (!refused) throw new Error(`an anonymous caller could run: ${sql}`);
  }
  await db.exec("set role service_role;");
  return db;
}

/** Puts the built index into the live table: adds and updates rows, then removes any that are no longer in it. */
async function upload() {
  const url = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/sutta_passages`, key = process.env.SUPABASE_SECRET_KEY;
  if (!key) throw new Error("run with node --env-file=<the main checkout's .env.local>");
  const call = async (query: string, init: RequestInit = {}) => {
    const res = await fetch(url + query, { ...init, headers: { apikey: key, "Content-Type": "application/json", ...init.headers } });
    if (!res.ok) throw new Error(`Supabase ${res.status}: ${(await res.text()).slice(0, 300)}`);
    return res;
  };
  const rows: Row[] = readFileSync(PASSAGES, "utf8").trimEnd().split("\n").map((l) => JSON.parse(l));
  for (let i = 0; i < rows.length; i += 400) {
    const batch = rows.slice(i, i + 400).map((r: any) => ({ ...r, embedding: JSON.stringify(r.embedding) }));
    await call("?on_conflict=id", { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(batch) });
  }
  const live: string[] = [];
  for (let from = 0; ; from += 1000) {
    const page = await (await call(`?select=id&order=id&limit=1000&offset=${from}`)).json();
    live.push(...page.map((r: { id: string }) => r.id));
    if (page.length < 1000) break;
  }
  const wanted = new Set(rows.map((r) => r.id)), stale = live.filter((id) => !wanted.has(id));
  for (let i = 0; i < stale.length; i += 100) {
    await call(`?id=in.(${stale.slice(i, i + 100).map((id) => encodeURIComponent(`"${id}"`)).join(",")})`, { method: "DELETE" });
  }
  console.log(`${rows.length} passages uploaded, ${stale.length} old ones removed, ${live.length - stale.length} live`);
}

type Found = Row & { similarity: number };
const search = async (db: any, q: string, e: number[]): Promise<Found[]> =>
  (await db.query("select * from public.search_suttas($1, $2::extensions.vector, 5)", [q, JSON.stringify(e)])).rows;

async function ask(questions: string[]) {
  const [db, embed] = await Promise.all([database(), embedder()]);
  for (const q of questions) {
    console.log(`\n## ${q}`);
    for (const r of await search(db, q, (await embed([withMeanings(q)]))[0])) {
      const cut = (t: string) => t.replace(/\s+/g, " ").slice(0, 150);
      console.log(`- ${r.uid} "${r.title}" ${r.from_id ?? ""} [${r.source}] ${r.similarity.toFixed(2)}\n    ${cut(r.body)}\n    ${cut(r.pali)}`);
    }
  }
}

/** Embeds the Pāli of every passage. Only for `test`, to see how a search on the Pāli alone does. */
async function embedPali() {
  const rows: Row[] = readFileSync(PASSAGES, "utf8").trimEnd().split("\n").map((l) => JSON.parse(l));
  const todo = rows.filter((r) => r.pali).sort((a, b) => a.pali.length - b.pali.length);
  const embed = await embedder(), out: string[] = [];
  for (let i = 0; i < todo.length; i += 32) {
    const some = todo.slice(i, i + 32);
    (await embed(some.map((r) => r.pali.slice(0, 1200)))).forEach((e, j) => out.push(JSON.stringify([some[j].id, some[j].uid, e.map((x) => Number(x.toFixed(4)))])));
  }
  writeFileSync(join(CACHE, "pali-vectors.jsonl"), out.join("\n") + "\n");
}

async function test() {
  const [db, embed] = await Promise.all([database(), embedder()]);
  const paliPath = join(CACHE, "pali-vectors.jsonl");
  const pali: [string, string, number[]][] = existsSync(paliPath)
    ? readFileSync(paliPath, "utf8").trimEnd().split("\n").map((l) => JSON.parse(l)) : [];
  const english = (q: string, e: number[]): Promise<Found[]> =>
    db.transaction(async (tx: any) => { // the same search with no Pāli to match
      await tx.exec("reset role; create or replace function public.pali_query(question text) returns tsquery language sql stable strict as $$ select null::tsquery $$; set role service_role;");
      const r = await search(tx, q, e);
      await tx.rollback();
      return r;
    });
  const paliOnly = (e: number[]) => {
    const seen = new Map<string, number>();
    return pali.map(([id, uid, v]) => ({ id, uid, s: v.reduce((n, x, i) => n + x * e[i], 0) })).sort((a, b) => b.s - a.s)
      .filter((r) => seen.set(r.uid, (seen.get(r.uid) ?? 0) + 1).get(r.uid)! <= 2).slice(0, 5);
  };
  const line = (uids: string[], good: (u: string, i: number) => boolean) => uids.map((u, i) => (good(u, i) ? `*${u}` : u)).join(" ");
  const score = { english: 0, pali: 0, both: 0 };
  for (const [q, want] of TESTS) {
    const [e] = await embed([withMeanings(q)]);
    const got = { english: (await english(q, e)).map((r) => r.uid), pali: paliOnly(e).map((r) => r.uid), both: (await search(db, q, e)).map((r) => r.uid) };
    console.log(`\n${q}`);
    for (const k of ["english", "pali", "both"] as const) {
      if (got[k].some((u) => want.includes(u))) score[k]++;
      console.log(`  ${k.padEnd(8)} ${line(got[k], (u) => want.includes(u))}`);
    }
  }
  console.log(`\nquestions with a good sutta in the top 5, of ${TESTS.length}: ${JSON.stringify(score)}`);
  const text = new Map(readFileSync(PASSAGES, "utf8").trimEnd().split("\n").map((l) => { const r = JSON.parse(l); return [r.id, r.pali]; }));
  for (const [q, word] of PALI_TESTS) {
    const [e] = await embed([withMeanings(q)]);
    const has = (id: string) => fold(text.get(id) ?? "").includes(word);
    const got = { english: await english(q, e), pali: paliOnly(e), both: await search(db, q, e) };
    console.log(`\n${q}   (* = the Pāli has "${word}…")`);
    for (const [k, rows] of Object.entries(got)) console.log(`  ${k.padEnd(8)} ${line(rows.map((r) => r.uid), (_, i) => has(rows[i].id))}`);
  }
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === "setup") setup();
else if (cmd === "build") await build(args.includes("--drafts"));
else if (cmd === "embed-pali") await embedPali();
else if (cmd === "test") await test();
else if (cmd === "upload") await upload();
else if (cmd === "ask" && args.length) await ask(args);
else console.log('commands: setup | build [--drafts] | embed-pali | test | upload | ask "question" …');
