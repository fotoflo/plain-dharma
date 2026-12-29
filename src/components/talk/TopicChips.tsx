import Link from "next/link";

import type { Locale } from "@/content";
import { localizedHref } from "@/lib/locale-href";
import { topicLabel, topicSlug } from "@plain-dharma/content/topics";

/** Categories or tags. Each opens the talks that share it. */
export function TopicChips({ locale, topics }: { locale: Locale; topics: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2.5">
      {topics.map((topic) => (
        <li key={topic}>
          <Link
            href={localizedHref(locale, `topics/${topicSlug(topic)}`)}
            className="flex min-h-11 items-center rounded-full border border-ink/25 px-4 font-serif text-base text-ink no-underline transition-colors hover:border-accent hover:text-accent hover:no-underline"
          >
            {topicLabel(locale, topic)}
          </Link>
        </li>
      ))}
    </ul>
  );
}
