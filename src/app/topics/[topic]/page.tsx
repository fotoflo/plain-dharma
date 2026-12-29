import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { topicMetadata } from "@/lib/topic-page";
import { TopicView } from "@/views/TopicView";
import { topicFromSlug, topicSlug, topicsIn } from "@plain-dharma/content/topics";

type Props = { params: Promise<{ topic: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return topicsIn("en").map((topic) => ({ topic: topicSlug(topic) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const topic = topicFromSlug("en", (await params).topic);
  return topic ? topicMetadata("en", topic) : {};
}

export default async function TopicPage({ params }: Props) {
  const topic = topicFromSlug("en", (await params).topic);
  if (!topic) notFound();
  return <TopicView locale="en" topic={topic} />;
}
