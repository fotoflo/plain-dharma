import type { Metadata } from "next";

import type { Locale } from "@/content";
import { getStrings } from "@plain-dharma/content/strings";
import { talksAbout, topicFromSlug, topicLabel, topicSlug } from "@plain-dharma/content/topics";

import { altLanguages, ogBase } from "./og-meta";

/** The ones that need an article inside a sentence. */
const IN_A_SENTENCE: Record<string, string> = {
  "eightfold path": "the Eightfold Path",
  body: "the body",
  breath: "the breath",
};

export function topicMetadata(locale: Locale, topic: string): Metadata {
  const s = getStrings(locale).app;
  const slug = topicSlug(topic);
  const label = locale === "en" ? (IN_A_SENTENCE[topic] ?? topic) : topicLabel(locale, topic);
  // A tag reads as part of the sentence ("The Buddha on anger"). A category is a name.
  const isTag = locale === "zh" || topic === topic.toLowerCase();
  const title = isTag ? s.topicTitle.replace("{topic}", label) : topicLabel(locale, topic);
  const description = s.topicDescription.replace("{topic}", isTag ? label : label.toLowerCase());
  const alternates = altLanguages(`/topics/${slug}`, {
    current: locale,
    zh: topicFromSlug("zh", slug) !== undefined,
  });
  return {
    title,
    description,
    alternates,
    // One card is no page to land on from a search.
    ...(talksAbout(topic, locale).length < 2 ? { robots: { index: false } } : {}),
    openGraph: { ...ogBase(locale), type: "website", url: alternates.canonical, title, description },
    twitter: { card: "summary_large_image", title, description },
  };
}
