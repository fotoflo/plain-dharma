// Web loaders for the "More suttas" section (see @plain-dharma/content/more).
import type { MDXContent } from "mdx/types";
import type { MoreSuttaSlug } from "@plain-dharma/content/more";

export * from "@plain-dharma/content/more";
export { getMorePali } from "@plain-dharma/content/more-pali";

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

export async function loadMoreSutta(slug: MoreSuttaSlug): Promise<MDXContent> {
  return (await LOADERS[slug]()).default;
}
