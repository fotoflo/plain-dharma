// The Pāli root of the "More suttas", shared by the website and the app. Kept
// apart from more.ts so a page that only needs titles doesn't load the texts.
import type { MoreSuttaSlug } from "./more";
import nakedKassapaPali from "./more/pali/naked-kassapa.json";
import kaccanaPali from "./more/pali/kaccana.json";
import twoKindsPali from "./more/pali/two-kinds-of-thought.json";
import princeAbhayaPali from "./more/pali/prince-abhaya.json";
import adviceToRahulaPali from "./more/pali/advice-to-rahula.json";
import tradesPali from "./more/pali/trades.json";
import eightExcusesPali from "./more/pali/eight-excuses.json";
import stopBadThoughtsPali from "./more/pali/stop-bad-thoughts.json";

const PALI: Record<MoreSuttaSlug, Record<string, string>> = {
  "naked-kassapa": nakedKassapaPali,
  kaccana: kaccanaPali,
  "two-kinds-of-thought": twoKindsPali,
  "prince-abhaya": princeAbhayaPali,
  "advice-to-rahula": adviceToRahulaPali,
  trades: tradesPali,
  "eight-excuses": eightExcusesPali,
  "stop-bad-thoughts": stopBadThoughtsPali,
};

/** Pāli root grouped into paragraphs; segment ids look like "sn12.17:3.1". */
export function getMorePali(slug: MoreSuttaSlug): string[] {
  const groups = new Map<string, string[]>();
  for (const [id, text] of Object.entries(PALI[slug])) {
    const key = id.split(":")[1].split(".")[0];
    if (key === "0") continue;
    groups.set(key, [...(groups.get(key) ?? []), text.trim()]);
  }
  return [...groups.values()].map((segments) => segments.join(" "));
}

/** Every Pāli segment of a talk, keyed by SuttaCentral id ("mn20:3.1"), in order. */
export function getMorePaliSegments(slug: MoreSuttaSlug): Record<string, string> {
  return PALI[slug];
}
