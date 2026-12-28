// The daily report's words. Plain code, no AI, and no network, so it can be tested on its own.

export type Numbers = {
  asked: number; failed: number; tokens: number; tokens_week: number; engines: Record<string, number>;
  accounts: number; accounts_new: number; events_ever: boolean;
  people: number; people_new: number; people_back: number; people_week: number;
  did: Record<string, number>; did_week: Record<string, number>;
  top: [string, number][]; hour: number | null;
};

const n = (x: number) => Math.round(x).toLocaleString("en-US");
const count = (x: number, one: string, many = `${one}s`) => `${n(x)} ${x === 1 ? one : many}`;

/** Beside a usual day in the week before. Nothing to say without one. */
const usual = (week: number) => (week > 0 ? ` (usual day: ${week / 7 < 1 ? "under 1" : n(week / 7)})` : "");

const DID: [string, string][] = [
  ["finished", "Read to the end"], ["listen", "Listened"], ["highlight", "Highlights"], ["note", "Notes"],
  ["sign_in", "Sign-ins"], ["ask", "Asked in the app"], ["error", "App errors"],
];

export function report(day: string, r: Numbers): string {
  const date = new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const lines = [`*Plain Dharma, ${date}*`, "", "*Ask*"];
  if (r.asked) {
    const who = Object.entries(r.engines).map(([name, x]) => `${name} ${n(x)}`).join(", ");
    lines.push(`• ${count(r.asked, "question")}: ${who}${r.failed ? `. ${n(r.failed)} failed` : ""}`);
  } else lines.push("• No questions");
  lines.push(`• ${count(r.tokens, "token")}${usual(r.tokens_week)}`);

  lines.push("", "*People*");
  if (!r.events_ever) {
    lines.push("• The app isn't sending its numbers yet");
  } else {
    lines.push(`• ${count(r.people, "person", "people")} used the app${usual(r.people_week)}`);
    lines.push(`• ${n(r.people_new)} new, ${n(r.people_back)} also here in the week before`);
  }
  lines.push(`• ${count(r.accounts_new, "new account")}, ${n(r.accounts)} in all`);

  if (r.people) {
    lines.push("", "*What they did*");
    for (const [name, words] of DID) {
      if (r.did[name] || r.did_week[name]) lines.push(`• ${words}: ${n(r.did[name] ?? 0)}${usual(r.did_week[name] ?? 0)}`);
    }
    if (r.top.length) lines.push(`• Opened most: ${r.top.map(([slug, x]) => `${slug} (${count(x, "person", "people")})`).join(", ")}`);
    if (r.hour !== null) lines.push(`• Busiest from ${r.hour}:00 to ${r.hour + 1}:00, Chiang Mai time`);
  }
  return lines.join("\n");
}

/** Yesterday in Chiang Mai, as 2026-12-28. */
export const yesterday = (now = Date.now()) => new Date(now + 7 * 3600e3 - 86400e3).toISOString().slice(0, 10);
