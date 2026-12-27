// Web loaders for the "More suttas" section (see @plain-dharma/content/more).
import type { MDXContent } from "mdx/types";
import type { MoreSuttaSlug } from "@plain-dharma/content/more";
import nakedKassapaPali from "@plain-dharma/content/more/pali/naked-kassapa.json";
import kaccanaPali from "@plain-dharma/content/more/pali/kaccana.json";
import twoKindsPali from "@plain-dharma/content/more/pali/two-kinds-of-thought.json";
import princeAbhayaPali from "@plain-dharma/content/more/pali/prince-abhaya.json";
import adviceToRahulaPali from "@plain-dharma/content/more/pali/advice-to-rahula.json";
import tradesPali from "@plain-dharma/content/more/pali/trades.json";
import eightExcusesPali from "@plain-dharma/content/more/pali/eight-excuses.json";
import stopBadThoughtsPali from "@plain-dharma/content/more/pali/stop-bad-thoughts.json";

export * from "@plain-dharma/content/more";

const LOADERS: Record<MoreSuttaSlug, () => Promise<{ default: MDXContent }>> = {
  "naked-kassapa": () =>
    import("@plain-dharma/content/more/en/naked-kassapa.mdx"),
  kaccana: () => import("@plain-dharma/content/more/en/kaccana.mdx"),
  "two-kinds-of-thought": () =>
    import("@plain-dharma/content/more/en/two-kinds-of-thought.mdx"),
  "prince-abhaya": () =>
    import("@plain-dharma/content/more/en/prince-abhaya.mdx"),
  "advice-to-rahula": () =>
    import("@plain-dharma/content/more/en/advice-to-rahula.mdx"),
  trades: () => import("@plain-dharma/content/more/en/trades.mdx"),
  "eight-excuses": () =>
    import("@plain-dharma/content/more/en/eight-excuses.mdx"),
  "stop-bad-thoughts": () =>
    import("@plain-dharma/content/more/en/stop-bad-thoughts.mdx"),
};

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

export async function loadMoreSutta(slug: MoreSuttaSlug): Promise<MDXContent> {
  return (await LOADERS[slug]()).default;
}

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
