// Web loaders for the "More suttas" section (see @plain-dharma/content/more).
import type { MDXContent } from "mdx/types";
import type { MoreSuttaSlug } from "@plain-dharma/content/more";
import nakedKassapaPali from "@plain-dharma/content/more/pali/naked-kassapa.json";
import seeingClearlyPali from "@plain-dharma/content/more/pali/seeing-clearly.json";

export * from "@plain-dharma/content/more";

const LOADERS: Record<MoreSuttaSlug, () => Promise<{ default: MDXContent }>> = {
  "naked-kassapa": () =>
    import("@plain-dharma/content/more/en/naked-kassapa.mdx"),
  "seeing-clearly": () =>
    import("@plain-dharma/content/more/en/seeing-clearly.mdx"),
};

const PALI: Record<MoreSuttaSlug, Record<string, string>> = {
  "naked-kassapa": nakedKassapaPali,
  "seeing-clearly": seeingClearlyPali,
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
