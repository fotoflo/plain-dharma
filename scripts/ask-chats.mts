/**
 * Prints the kept Ask conversations, newest day first. Needs the project's secret key, so
 * only its owner can run it. They hold what readers typed: don't share or save the output.
 *
 *   node --env-file=.env.local scripts/ask-chats.mts            all of them (14 days at most)
 *   node --env-file=.env.local scripts/ask-chats.mts --missed   only those with a question left unanswered
 */
type Row = { day: string; chat: string; turn: number; question: string; answer: string; answered: boolean; suttas: string[] };

const URL_ = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL!;
const KEY = process.env.SUPABASE_SECRET_KEY!;

const rows: Row[] = [];
for (;;) {
  const res = await fetch(`${URL_}/rest/v1/ask_chats?select=*&order=day.desc,chat,turn,id&limit=1000&offset=${rows.length}`, { headers: { apikey: KEY } });
  if (!res.ok) throw new Error(`ask_chats ${res.status}`);
  const page: Row[] = await res.json();
  rows.push(...page);
  if (page.length < 1000) break;
}
const chats = Map.groupBy(rows, (r) => `${r.day} ${r.chat}`);
let shown = 0;
for (const turns of chats.values()) {
  if (process.argv.includes("--missed") && turns.every((t) => t.answered)) continue;
  shown++;
  console.log(`\n── ${turns[0].day}`);
  for (const t of turns) {
    console.log(`\n${t.turn}. ${t.question}\n   ${t.answered ? "" : "[not answered] "}${t.answer}${t.suttas.length ? `\n   ${t.suttas.join(", ")}` : ""}`);
  }
}
console.log(`\n${shown} conversations, ${rows.length} questions kept in all.`);
