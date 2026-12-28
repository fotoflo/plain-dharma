/* eslint-disable @typescript-eslint/no-explicit-any -- rows and JSON from outside */
/**
 * Draft plain-English translations of the suttas with Claude Code (headless), from
 * the Pāli, with Bhikkhu Sujato's English as a check, then check each against the Pāli.
 *
 * Runs on the signed-in Claude subscription and stops on the account's own weekly
 * figure, read from `claude -p /usage`. Every output is an AI draft nobody has reviewed.
 *
 *   node scripts/draft-suttas.ts fetch                      # get/refresh the source texts
 *   node scripts/draft-suttas.ts usage                      # print the plan figures
 *   node scripts/draft-suttas.ts run --stop-at 26 --until 2027-01-01T11:00:00+07:00 [--limit 10]
 *   node scripts/draft-suttas.ts tag --stop-at 26 --until …  # tag finished drafts and published talks that have none
 *   node scripts/draft-suttas.ts align --stop-at 26 --until … # line up published talks with the Pāli, for search
 *   node scripts/draft-suttas.ts show iti1 mn63 …           # side-by-side markdown
 *
 * Needs Node 24+ and no packages. Finished suttas are skipped, and finished parts of a
 * long one are kept in the work folder, so it can be stopped and started at any time.
 */
import { spawn, execFileSync } from "node:child_process";
import {
  appendFileSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync,
  renameSync, rmSync, writeFileSync, writeSync, closeSync,
} from "node:fs";
import { homedir, tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CONTENT = join(ROOT, "packages/content");
const OUT = process.env.DRAFTS_OUT ?? join(CONTENT, "drafts");
const CACHE = process.env.DRAFTS_CACHE ?? join(homedir(), ".cache/plain-dharma-drafts");
const BILARA = join(CACHE, "bilara-data");
const WORK = join(CACHE, "work");
const CLAUDE = process.env.CLAUDE_BIN ?? "claude";
const PALI_DIR = "root/pli/ms/sutta";
const EN_DIR = "translation/en/sujato/sutta";
const LABEL = "AI draft, not reviewed";
const MODEL = "claude-opus-5-6";

/** Already published as reviewed talks, so not drafted again. */
const PUBLISHED: Record<string, string> = {
  "sn56.11": "en/first-talk", "sn22.59": "en/not-self", "sn35.28": "en/fire-sermon",
  "snp1.8": "en/loving-kindness", mn10: "en/mindfulness", "an3.65": "en/how-to-decide",
  mn61: "more/en/advice-to-rahula", "an8.80": "more/en/eight-excuses", "sn12.15": "more/en/kaccana",
  "sn12.17": "more/en/naked-kassapa", mn58: "more/en/prince-abhaya", mn20: "more/en/stop-bad-thoughts",
  "an5.177": "more/en/trades", mn19: "more/en/two-kinds-of-thought",
};
/** After order.txt runs out: whole collections, in this order. */
const FALLBACK = ["mn", "dn", "kn/snp", "kn/ud", "kn/iti", "sn", "an", "kn/thig", "kn/thag", "kn/kp", "kn/cp", "kn/ja"];

/** Pāli characters per part of a long sutta. */
const PART_CHARS = 9000;
const USAGE_MAX_AGE_MS = 60_000;
/** Wait, rather than use up the rest of a 5-hour window the owner may need. */
const SESSION_PAUSE_AT = 80;
const CALL_TIMEOUT_MS = 30 * 60_000;

type Seg = { id: string; pali: string; en: string };
type Source = { uid: string; dir: string; header: Seg[]; body: Seg[]; colophon: Seg[] };
type Passage = { from: string; to: string; heading?: string; en: string };
type Draft = { title: string; subtitle: string; passages: Passage[]; open_questions: string[] };
type Correction = { from: string; problem: string; pali: string; en: string };
type Tagging = { category: string; tags: string[] };
type Check = { corrections: Correction[]; open_questions: string[] } & Tagging;
type Spend = { calls: number; api_equivalent_usd: number; output_tokens: number; models: string[] };
type Usage = { week: number; session: number | null; raw: string };

/** Ends the whole run, as opposed to an error that fails one sutta. */
class Stop extends Error {}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const readJson = (p: string) => JSON.parse(readFileSync(p, "utf8"));
function writeAtomic(path: string, text: string) {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, text);
  renameSync(tmp, path);
}
function log(msg: string) {
  const line = `${new Date().toISOString()} ${msg}`;
  console.log(line);
  mkdirSync(CACHE, { recursive: true });
  appendFileSync(join(CACHE, "run.log"), line + "\n");
}

// ---------------------------------------------------------------- source texts

function fetchSource() {
  const git = (...a: string[]) => execFileSync("git", ["-C", BILARA, ...a], { stdio: "inherit" });
  if (!existsSync(join(BILARA, ".git"))) {
    mkdirSync(CACHE, { recursive: true });
    execFileSync("git", [
      "clone", "--quiet", "--depth", "1", "--branch", "published", "--filter=blob:none", "--sparse",
      "https://github.com/suttacentral/bilara-data.git", BILARA,
    ], { stdio: "inherit" });
    git("sparse-checkout", "set", PALI_DIR, EN_DIR);
  } else {
    git("pull", "--quiet", "--ff-only");
  }
  console.log(`${index().size} suttas with Pāli and Sujato's English, bilara-data ${sourceCommit()}`);
}

const sourceCommit = () =>
  execFileSync("git", ["-C", BILARA, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();

let indexCache: Map<string, string> | undefined;
/** uid → folder, for every sutta that has both texts. */
function index(): Map<string, string> {
  if (indexCache) return indexCache;
  const found = new Map<string, string>();
  const suffix = "_translation-en-sujato.json";
  for (const f of readdirSync(join(BILARA, EN_DIR), { recursive: true }) as string[]) {
    if (!f.endsWith(suffix)) continue;
    const dir = dirname(f);
    const uid = f.slice(dir.length + 1, -suffix.length);
    if (existsSync(join(BILARA, PALI_DIR, dir, `${uid}_root-pli-ms.json`))) found.set(uid, dir);
  }
  return (indexCache = found);
}

function load(uid: string): Source {
  const dir = index().get(uid);
  if (!dir) throw new Error(`no source for ${uid}`);
  const pali: Record<string, string> = readJson(join(BILARA, PALI_DIR, dir, `${uid}_root-pli-ms.json`));
  const en: Record<string, string> = readJson(join(BILARA, EN_DIR, dir, `${uid}_translation-en-sujato.json`));
  const segs = Object.keys(pali)
    .map((id) => ({ id, pali: pali[id].trim(), en: (en[id] ?? "").trim() }))
    .filter((s) => s.pali || s.en);
  const isHeader = (s: Seg) => /:0(\.|$)/.test(s.id);
  const header = segs.filter(isHeader);
  const body = segs.filter((s) => !isHeader(s));
  // Closing title lines ("Paṭhamaṁ.") are the editors', and Sujato leaves them out.
  const colophon: Seg[] = [];
  while (body.length > 1 && !body.at(-1)!.en && body.at(-1)!.pali.length < 60) colophon.unshift(body.pop()!);
  return { uid, dir, header, body, colophon };
}

function parts(body: Seg[]): Seg[][] {
  const total = body.reduce((n, s) => n + s.pali.length, 0);
  const target = total / Math.max(1, Math.ceil(total / PART_CHARS));
  const para = (s: Seg) => s.id.replace(/\.\d+$/, "");
  const out: Seg[][] = [[]];
  let size = 0;
  body.forEach((s, i) => {
    const newPara = i > 0 && para(s) !== para(body[i - 1]);
    if (size >= target * 0.95 && (newPara || size > target * 1.4)) {
      out.push([]);
      size = 0;
    }
    out.at(-1)!.push(s);
    size += s.pali.length;
  });
  return out;
}

function queue(): string[] {
  const have = index();
  const listed = readFileSync(join(ROOT, "scripts/drafts/order.txt"), "utf8")
    .split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
  const bad = listed.filter((u) => !have.has(u));
  if (bad.length) throw new Error(`order.txt names suttas with no source: ${bad.join(", ")}`);
  const byNumber = new Intl.Collator("en", { numeric: true }).compare;
  const rest = FALLBACK.flatMap((c) =>
    [...have].filter(([, d]) => d === c || d.startsWith(c + "/")).map(([u]) => u).sort(byNumber));
  return [...new Set([...listed, ...rest])].filter((u) => !(u in PUBLISHED));
}

const outPath = (uid: string) => join(OUT, index().get(uid)!, `${uid}.json`);

// ---------------------------------------------------------------- Claude Code

/** API keys and cloud settings would bill somewhere other than the subscription. */
function childEnv() {
  const env = { ...process.env };
  for (const k of Object.keys(env)) {
    if (/^(ANTHROPIC_|CLAUDE_CODE_USE_|CLAUDECODE$|CLAUDE_CODE_ENTRYPOINT$)/.test(k)) delete env[k];
  }
  return env;
}

const children = new Set<ReturnType<typeof spawn>>();

function claude(args: string[], stdin: string, timeout: number): Promise<any> {
  return new Promise((resolve, reject) => {
    const child = spawn(CLAUDE, ["-p", "--output-format", "json", "--no-session-persistence", ...args], {
      cwd: tmpdir(), env: childEnv(), stdio: ["pipe", "pipe", "pipe"],
    });
    children.add(child);
    let out = "", err = "";
    const timer = setTimeout(() => child.kill(), timeout);
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.stdin.on("error", () => {});
    child.on("error", (e) => reject(new Stop(`cannot start ${CLAUDE}: ${e.message}`)));
    child.on("close", (code) => {
      clearTimeout(timer);
      children.delete(child);
      try {
        resolve(JSON.parse(out));
      } catch {
        reject(new Error(`claude exited ${code} without JSON: ${(err || out).slice(0, 300)}`));
      }
    });
    child.stdin.end(stdin);
  });
}

let usageAt = 0;
let usagePromise: Promise<Usage> | undefined;

async function readUsage(): Promise<Usage> {
  let raw = "";
  for (let i = 0; i < 4; i++) {
    if (i) await sleep(15_000);
    try {
      raw = String((await claude(["/usage"], "", 60_000)).result ?? "");
    } catch (e) {
      if (e instanceof Stop) throw e;
      raw = String(e);
    }
    const week = raw.match(/Current week \(all models\)\D*?(\d+(?:\.\d+)?)%/);
    const session = raw.match(/Current session\D*?(\d+(?:\.\d+)?)%/);
    if (week) return { week: Number(week[1]), session: session ? Number(session[1]) : null, raw };
  }
  throw new Stop(`cannot read the weekly usage figure, so not spending any more. /usage said: ${raw.slice(0, 200)}`);
}

function usage(maxAge = USAGE_MAX_AGE_MS): Promise<Usage> {
  if (!usagePromise || Date.now() - usageAt > maxAge) {
    usageAt = Date.now();
    usagePromise = readUsage();
  }
  return usagePromise;
}

type Limits = { stopAt: number; until: number };
let highestWeek = 0;

/** Called before every model call. Throws Stop at the ceiling, the deadline, or a weekly reset. */
async function gate(l: Limits) {
  for (;;) {
    if (Date.now() >= l.until) throw new Stop("reached the --until time");
    const u = await usage();
    if (u.week >= l.stopAt) throw new Stop(`weekly usage is ${u.week}%, the limit for this run is ${l.stopAt}%`);
    if (u.week < highestWeek - 2) throw new Stop(`weekly usage fell from ${highestWeek}% to ${u.week}%: the week has reset`);
    highestWeek = Math.max(highestWeek, u.week);
    if (u.session === null || u.session < SESSION_PAUSE_AT) return;
    log(`5-hour window at ${u.session}%, waiting 10 minutes`);
    await sleep(10 * 60_000);
  }
}

async function ask<T>(l: Limits, prompt: string, schema: object, effort: string, spend: Spend): Promise<T> {
  let last = "";
  for (let i = 0; i < 5; i++) {
    if (i) await sleep(60_000 * i);
    await gate(l);
    let r: any;
    try {
      r = await claude([
        "--model", MODEL, "--effort", effort, "--tools", "", "--safe-mode", "--strict-mcp-config",
        "--system-prompt-file", systemPromptFile(), "--json-schema", JSON.stringify(schema),
      ], prompt, CALL_TIMEOUT_MS);
    } catch (e) {
      if (e instanceof Stop) throw e;
      last = String(e);
      continue;
    }
    spend.calls++;
    spend.api_equivalent_usd += r.total_cost_usd ?? 0;
    spend.output_tokens += r.usage?.output_tokens ?? 0;
    for (const m of Object.keys(r.modelUsage ?? {})) if (!spend.models.includes(m)) spend.models.push(m);
    if (!r.is_error && r.structured_output) return r.structured_output as T;
    last = String(r.result ?? r.subtype).slice(0, 300);
    if (/authenticat|log ?in|credit balance/i.test(last)) throw new Stop(`Claude Code is not signed in: ${last}`);
    usageAt = 0; // a limit error should be seen by the next gate, not a cached figure
    log(`call failed, will retry: ${last}`);
  }
  throw new Error(last);
}

let systemFile: string | undefined;
function systemPromptFile(): string {
  if (systemFile) return systemFile;
  const talk = (p: string) => readFileSync(join(CONTENT, p), "utf8").replace(/\s*\{\/\*.*?\*\/\}\s*/g, " ").trim();
  const list = (dir: string) =>
    readdirSync(join(CONTENT, dir)).filter((f) => f.endsWith(".mdx")).sort().map((f) => `${dir}/${f}`);
  const talks = [...list("more/en"), ...list("en")].map((p) => `<talk>\n${talk(p)}\n</talk>`);
  const text = [
    readFileSync(join(ROOT, "scripts/drafts/style.md"), "utf8"),
    "# Our published talks",
    "Match the voice of these. The first eight are the closest models: they follow the Pāli more tightly. " +
      "Some of the last six add or drop things, which you must not do.",
    ...talks,
  ].join("\n\n");
  systemFile = join(CACHE, "system-prompt.md");
  writeAtomic(systemFile, text);
  return systemFile;
}

// ---------------------------------------------------------------- the two passes

const str = { type: "string" };
const strings = { type: "array", items: str };
const obj = (properties: Record<string, object>, optional: string[] = []) => ({
  type: "object", properties, additionalProperties: false,
  required: Object.keys(properties).filter((k) => !optional.includes(k)),
});
const DRAFT_SCHEMA = obj({
  title: str, subtitle: str,
  passages: { type: "array", items: obj({ from: str, to: str, heading: str, en: str }, ["heading"]) },
  open_questions: strings,
});
const TAGS: { categories: Record<string, string>; tags: string[] } = readJson(join(ROOT, "scripts/drafts/tags.json"));
const TAGGING = {
  category: { type: "string", enum: Object.keys(TAGS.categories) },
  tags: { type: "array", items: { type: "string", enum: TAGS.tags }, minItems: 1, maxItems: 5 },
};
const TAG_RULES =
  "Give one `category` and two to five `tags` (one is fine if only one fits), only from the fixed lists. Tag what a " +
  "reader would come to it for, not every word that turns up. Most fitting first. Categories:\n" +
  Object.entries(TAGS.categories).map(([k, v]) => `- ${k}: ${v}`).join("\n") + `\nTags: ${TAGS.tags.join(", ")}`;

/** One tagging for a sutta checked in several parts: the commonest answers, earliest first on a tie. */
function mergeTags(all: Tagging[]): Tagging {
  const top = (xs: string[], n: number) => {
    const count = new Map<string, number>();
    for (const x of xs) count.set(x, (count.get(x) ?? 0) + 1);
    return [...count].sort((a, b) => b[1] - a[1]).slice(0, n).map(([x]) => x);
  };
  return { category: top(all.map((t) => t.category), 1)[0], tags: top(all.flatMap((t) => t.tags), 5) };
}

const CHECK_SCHEMA = obj({
  ...TAGGING,
  corrections: { type: "array", items: obj({ from: str, problem: str, pali: str, en: str }) },
  open_questions: strings,
});

const table = (segs: Seg[]) =>
  segs.map((s) => `[${s.id}]\nPāli: ${s.pali || "(none)"}\nSujato: ${s.en || "(left out)"}`).join("\n");

/** Returns what is wrong with the line-up, or null. */
function misaligned(passages: Passage[], segs: Seg[]): string | null {
  const at = new Map(segs.map((s, i) => [s.id, i]));
  let next = 0;
  for (const p of passages) {
    const a = at.get(p.from), b = at.get(p.to);
    if (a === undefined || b === undefined) return `unknown segment id in ${p.from} – ${p.to}`;
    if (a !== next) return `a passage starts at ${p.from}, but the next segment is ${segs[next]?.id ?? "past the end"}`;
    if (b < a) return `${p.from} – ${p.to} runs backwards`;
    if (!p.en.trim()) return `the passage at ${p.from} has no text`;
    next = b + 1;
  }
  return next === segs.length ? null : `nothing covers ${segs[next].id} to ${segs.at(-1)!.id}`;
}

async function translatePart(l: Limits, src: Source, all: Seg[][], n: number, before: Draft[], spend: Spend) {
  const segs = all[n];
  const base = [
    `Translate ${src.uid} for Plain Dharma.`,
    `Its title lines:\n${table(src.header)}`,
    all.length > 1 &&
      `It is long, so it comes in ${all.length} parts. This is part ${n + 1}. ` +
      (n === 0 ? "Give the title and subtitle for the whole talk." : "Repeat the title and subtitle given below."),
    before.length > 0 &&
      `Title: ${before[0].title}\nSubtitle: ${before[0].subtitle}\nHeadings so far: ` +
      `${before.flatMap((d) => d.passages.map((p) => p.heading)).filter(Boolean).join(" / ") || "none"}\n` +
      `How the part before this one ended, to carry on from (do not repeat it):\n<previous>\n` +
      `${before.at(-1)!.passages.slice(-6).map((p) => p.en).join("\n\n")}\n</previous>`,
    `The segments to translate:\n<segments>\n${table(segs)}\n</segments>`,
  ].filter(Boolean).join("\n\n");
  let fix = "";
  for (let i = 0; i < 3; i++) {
    const d = await ask<Draft>(l, base + fix, DRAFT_SCHEMA, "medium", spend);
    if (src.header.some((s) => s.id === d.passages[0]?.from)) d.passages[0].from = segs[0].id;
    const wrong = misaligned(d.passages, segs);
    if (!wrong) return d;
    log(`${src.uid} part ${n + 1}: ${wrong}, asking again`);
    fix = `\n\nAn earlier try was lined up wrongly: ${wrong}. Cover every segment once, in order.`;
  }
  throw new Error(`part ${n + 1} could not be lined up with the Pāli`);
}

async function checkPart(l: Limits, src: Source, segs: Seg[], d: Draft, spend: Spend): Promise<Check> {
  const prompt = [
    `Check this draft of ${src.uid} against the Pāli, segment by segment. Someone else wrote it; assume it has mistakes.`,
    "Look for: wrong meaning; anything left out that is not plain repetition; list items missing, merged or out of " +
      "order; anything added that the Pāli does not say; wrong speaker; softened or modernised doctrine; words placed in " +
      "the wrong passage; a shortened repetition that hides a real difference; Sujato's wording copied; stiff or " +
      "scholarly English. Trust the Pāli over Sujato.",
    "Return a correction only where something needs to change. `from` is the passage's `from` id, `problem` says in one " +
      "sentence what was wrong, `pali` quotes the words that show it, and `en` is the whole corrected passage, ready to " +
      "replace the old one. Return no corrections if there is nothing to fix. Use `open_questions` for points a human who " +
      "reads Pāli should decide.",
    TAG_RULES,
    `<segments>\n${table(segs)}\n</segments>`,
    `<draft>\n${JSON.stringify({ title: d.title, subtitle: d.subtitle, passages: d.passages }, null, 1)}\n</draft>`,
  ].join("\n\n");
  const starts = new Set(d.passages.map((p) => p.from));
  for (let i = 0; i < 3; i++) {
    const c = await ask<Check>(l, prompt, CHECK_SCHEMA, "high", spend);
    if (c.corrections.every((x) => starts.has(x.from) && x.en.trim())) return c;
    log(`${src.uid}: the check named a passage that does not exist, asking again`);
  }
  throw new Error("the check could not be matched to the draft");
}

/** A file of several short texts ("dhp1-20") is named by its chapter, not by the last text's title. */
function paliName(src: Source): string {
  const texts = new Set(src.header.map((s) => s.id.split(":")[0]));
  const first = src.header.filter((s) => s.id.startsWith([...texts][0] + ":"));
  return (texts.size > 1 ? first[2] ?? first.at(-1) : first.at(-1))?.pali ?? "";
}

async function draftSutta(uid: string, l: Limits) {
  const src = load(uid);
  const all = parts(src.body);
  const workFile = join(WORK, `${uid}.json`);
  type Work = { drafts: Draft[]; checks: Check[]; spend: Spend; commit: string };
  const commit = sourceCommit();
  let w: Work = { drafts: [], checks: [], spend: { calls: 0, api_equivalent_usd: 0, output_tokens: 0, models: [] }, commit };
  if (existsSync(workFile)) {
    const saved: Work = readJson(workFile);
    if (saved.commit === commit) w = saved;
  }
  const save = () => writeAtomic(workFile, JSON.stringify(w));

  for (let n = w.drafts.length; n < all.length; n++) {
    w.drafts.push(await translatePart(l, src, all, n, w.drafts, w.spend));
    save();
  }
  for (let n = w.checks.length; n < all.length; n++) {
    w.checks.push(await checkPart(l, src, all[n], w.drafts[n], w.spend));
    save();
  }

  const at = new Map(src.body.map((s, i) => [s.id, i]));
  const fixes = new Map(w.checks.flatMap((c) => c.corrections).map((c) => [c.from, c]));
  const passages = w.drafts.flatMap((d) => d.passages).map((p) => {
    const span = src.body.slice(at.get(p.from)!, at.get(p.to)! + 1);
    return {
      from: p.from, to: p.to, ...(p.heading?.trim() ? { heading: p.heading.trim() } : {}),
      en: (fixes.get(p.from)?.en ?? p.en).trim(),
      pali: span.map((s) => s.pali).filter(Boolean).join(" "),
      sujato: span.map((s) => s.en).filter(Boolean).join(" "),
    };
  });
  const doc = {
    uid,
    status: LABEL,
    title: w.drafts[0].title,
    subtitle: w.drafts[0].subtitle,
    pali_name: paliName(src),
    ...mergeTags(w.checks),
    source: {
      repo: "suttacentral/bilara-data", commit,
      pali: "Mahāsaṅgīti Tipiṭaka (CC0)", sujato: "Bhikkhu Sujato's English (CC0)",
    },
    drafted: {
      at: new Date().toISOString(), models: w.spend.models, calls: w.spend.calls,
      api_equivalent_usd: Number(w.spend.api_equivalent_usd.toFixed(4)), output_tokens: w.spend.output_tokens,
    },
    passages,
    left_out: src.colophon.map((s) => ({ id: s.id, pali: s.pali })),
    check: {
      corrections: w.checks.flatMap((c, n) => c.corrections.map((x) => ({
        from: x.from, problem: x.problem, pali: x.pali,
        before: w.drafts[n].passages.find((p) => p.from === x.from)!.en,
      }))),
      open_questions: [...w.drafts, ...w.checks].flatMap((d) => d.open_questions),
    },
  };
  writeAtomic(outPath(uid), JSON.stringify(doc, null, 2) + "\n");
  rmSync(workFile, { force: true });
  return doc;
}

// ---------------------------------------------------------------- commands

function lock() {
  mkdirSync(CACHE, { recursive: true });
  const path = join(CACHE, "run.lock");
  if (existsSync(path)) {
    const pid = Number(readFileSync(path, "utf8"));
    let alive = true;
    try { process.kill(pid, 0); } catch { alive = false; }
    if (alive) throw new Stop(`another run is going (pid ${pid})`);
    rmSync(path);
  }
  const fd = openSync(path, "wx");
  writeSync(fd, String(process.pid));
  closeSync(fd);
  process.on("exit", () => rmSync(path, { force: true }));
}

function limitsFrom(flags: Record<string, string>): Limits {
  const stopAt = Number(flags["stop-at"]), until = Date.parse(flags.until ?? "");
  if (!(stopAt > 0 && stopAt <= 100)) throw new Stop("--stop-at <weekly percent> is required");
  if (!(until > Date.now())) throw new Stop("--until <time of the weekly reset, with its offset> is required and must be ahead");
  return { stopAt, until };
}

async function run(flags: Record<string, string>) {
  const l = limitsFrom(flags), { stopAt } = l;
  lock();
  for (const sig of ["SIGINT", "SIGTERM"] as const) {
    process.on(sig, () => {
      for (const c of children) c.kill();
      process.exit(130);
    });
  }
  const todo = queue().filter((u) => !existsSync(outPath(u))).slice(0, Number(flags.limit ?? Infinity));
  const start = await usage(0);
  log(`start: weekly ${start.week}%, stopping at ${stopAt}%, ${todo.length} suttas to go`);

  let stopped = "", done = 0, usd = 0, failsInARow = 0;
  const worker = async () => {
    while (!stopped && todo.length) {
      const uid = todo.shift()!;
      try {
        const d = await draftSutta(uid, l);
        done++;
        failsInARow = 0;
        usd += d.drafted.api_equivalent_usd;
        const u = await usage();
        log(`done ${uid} "${d.title}": ${d.passages.length} passages, ${d.check.corrections.length} corrected, ` +
          `$${d.drafted.api_equivalent_usd.toFixed(2)} at API prices; weekly ${u.week}%`);
      } catch (e) {
        if (e instanceof Stop) {
          stopped ||= e.message;
        } else {
          log(`FAILED ${uid}: ${(e as Error).message}`);
          if (++failsInARow >= 5) stopped ||= "five suttas in a row failed";
        }
      }
    }
  };
  await Promise.all(Array.from({ length: Number(flags.workers ?? 3) }, worker));
  const end = await usage(0).catch(() => null);
  log(`stopped: ${stopped || "nothing left in this batch"}. ${done} finished, $${usd.toFixed(2)} at API prices, ` +
    `weekly ${start.week}% → ${end ? end.week + "%" : "unreadable"}`);
}

/** Tags what the checking pass did not: drafts made before tags existed, and the published talks. */
async function tag(flags: Record<string, string>) {
  const l = limitsFrom(flags);
  lock();
  const publishedPath = join(CONTENT, "sutta-tags.json");
  const published = existsSync(publishedPath) ? readJson(publishedPath) : { status: "AI tags, not reviewed", talks: {} };
  const drafts = queue().filter((u) => existsSync(outPath(u)) && !readJson(outPath(u)).category);
  const talks = Object.keys(PUBLISHED).filter((u) => !published.talks[u]);
  const text = (u: string) => {
    if (u in PUBLISHED) return readFileSync(join(CONTENT, PUBLISHED[u] + ".mdx"), "utf8");
    const d = readJson(outPath(u));
    return [d.title, d.subtitle, ...d.passages.map((p: Passage) => p.en)].join("\n\n");
  };
  const todo = [...drafts, ...talks];
  const spend: Spend = { calls: 0, api_equivalent_usd: 0, output_tokens: 0, models: [] };
  for (let i = 0; i < todo.length; i += 8) {
    const some = todo.slice(i, i + 8);
    const item = obj({ uid: { type: "string", enum: some }, ...TAGGING });
    const { suttas } = await ask<{ suttas: ({ uid: string } & Tagging)[] }>(l,
      `Tag each of these ${some.length} talks. ${TAG_RULES}\n\n` +
        some.map((u) => `<talk uid="${u}">\n${text(u)}\n</talk>`).join("\n\n"),
      obj({ suttas: { type: "array", items: item } }), "low", spend);
    for (const { uid, category, tags } of suttas) {
      if (uid in PUBLISHED) {
        published.talks[uid] = { slug: PUBLISHED[uid].split("/").at(-1), category, tags };
        writeAtomic(publishedPath, JSON.stringify(published, null, 2) + "\n");
      } else {
        const { passages, left_out, check, ...head } = readJson(outPath(uid));
        const doc = { ...head, pali_name: paliName(load(uid)), category, tags, passages, left_out, check };
        writeAtomic(outPath(uid), JSON.stringify(doc, null, 2) + "\n");
      }
      log(`tagged ${uid}: ${category} / ${tags.join(", ")}`);
    }
  }
  log(`tagging finished, $${spend.api_equivalent_usd.toFixed(2)} at API prices`);
}

/** Published talks that packages/content/align doesn't cover. Only ids come from the model; the words stay ours. */
async function align(flags: Record<string, string>) {
  const l = limitsFrom(flags);
  const spend: Spend = { calls: 0, api_equivalent_usd: 0, output_tokens: 0, models: [] };
  const one = async ([uid, path]: [string, string]) => {
    const slug = path.split("/").at(-1)!;
    const out = join(CONTENT, "search-align", `${slug}.json`);
    if (existsSync(join(CONTENT, "align", `${slug}.json`)) || existsSync(out)) return;
    const src = load(uid), at = new Map(src.body.map((s, i) => [s.id, i]));
    let heading: string | undefined;
    const blocks: { heading?: string; en: string }[] = [];
    const raw = readFileSync(join(CONTENT, path + ".mdx"), "utf8");
    for (const b of raw.replace(/^---[\s\S]*?\n---\n/, "").replace(/\{\/\*.*?\*\/\}\s*/g, "").split(/\n\s*\n/).map((x) => x.trim())) {
      if (b.startsWith("## ")) heading = b.slice(3);
      else if (b && b !== "---") blocks.push({ heading, en: b });
    }
    const id = { type: ["string", "null"] };
    const schema = obj({ blocks: { type: "array", items: obj({ n: { type: "integer" }, from: id, to: id }) } });
    type Answer = { blocks: { n: number; from: string | null; to: string | null }[] };
    const prompt = `Line up our retelling of ${uid} with its source. For every numbered block give the first and last ` +
      "segment id of the Pāli it retells. Several blocks may share segments. Give null for both only if a block has no " +
      "source at all, such as an editor's note.\n\n" +
      `<segments>\n${table(src.body)}\n</segments>\n\n<blocks>\n${blocks.map((b, n) => `[${n}] ${b.en}`).join("\n\n")}\n</blocks>`;
    for (let i = 0; i < 3; i++) {
      const { blocks: got } = await ask<Answer>(l, prompt, schema, "medium", spend);
      const ok = got.length === blocks.length && got.every((g, n) => g.n === n &&
        (g.from === null ? g.to === null : g.to !== null && at.has(g.from) && at.has(g.to) && at.get(g.from)! <= at.get(g.to)!));
      if (!ok) continue;
      writeAtomic(out, JSON.stringify(blocks.map((b, n) => ({ from: got[n].from, to: got[n].to, ...b })), null, 2) + "\n");
      log(`aligned ${slug}: ${blocks.length} blocks, ${got.filter((g) => !g.from).length} with no source`);
      return;
    }
    log(`FAILED to align ${slug}`);
  };
  const todo = Object.entries(PUBLISHED);
  await Promise.all([0, 1, 2].map(async () => { while (todo.length) await one(todo.shift()!); }));
  log(`aligning finished, $${spend.api_equivalent_usd.toFixed(2)} at API prices`);
}

function show(uids: string[]) {
  for (const uid of uids) {
    const d = readJson(outPath(uid));
    console.log(`# ${d.title}\n\n**${d.status}** · ${d.uid} · ${d.pali_name}\n\n*${d.subtitle}*\n`);
    for (const p of d.passages) {
      if (p.heading) console.log(`## ${p.heading}\n`);
      console.log(`${p.en}\n\n<details><summary>${p.from} – ${p.to}</summary>\n\n${p.pali}\n\n${p.sujato}\n\n</details>\n`);
    }
  }
}

const [cmd, ...rest] = process.argv.slice(2);
const flags: Record<string, string> = {}, args: string[] = [];
for (let i = 0; i < rest.length; i++) rest[i].startsWith("--") ? (flags[rest[i].slice(2)] = rest[++i]) : args.push(rest[i]);
try {
  if (cmd === "fetch") fetchSource();
  else if (cmd === "usage") console.log((await usage(0)).raw);
  else if (cmd === "run") await run(flags);
  else if (cmd === "tag") await tag(flags);
  else if (cmd === "align") await align(flags);
  else if (cmd === "show") show(args);
  else console.log("commands: fetch | usage | run --stop-at N --until TIME [--limit N] [--workers N] | tag|align --stop-at N --until TIME | show UID…");
} catch (e) {
  console.error(e instanceof Stop ? e.message : e);
  process.exitCode = 1;
}
