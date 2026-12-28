import type { Locale } from "@/content";
import type { TalkSlug } from "@plain-dharma/content/talk";
import { chipsOf } from "@plain-dharma/content/topics";

import { ReadingTracker } from "./ReadingTracker";
import { TimesRead } from "./TimesRead";
import { TopicChips } from "./TopicChips";

/** Straight after a talk's text: how often it has been read, and its topics. */
export function TalkEnd({ locale, slug }: { locale: Locale; slug: TalkSlug }) {
  return (
    <div data-mn-ui className="mt-10 space-y-4">
      <ReadingTracker locale={locale} slug={slug} />
      <TimesRead locale={locale} slug={slug} />
      <TopicChips locale={locale} topics={chipsOf(slug)} />
    </div>
  );
}
