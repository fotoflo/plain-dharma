"use client";

import { LineIcon } from "@/components/icons";
import type { Locale } from "@/content";
import { useTimesRead } from "@/lib/reads";
import { getStrings } from "@plain-dharma/content/strings";
import type { TalkSlug } from "@plain-dharma/content/talk";

/** "Read twice". Nothing for a talk that hasn't been read to the end. Stays in this browser. */
export function TimesRead({ locale, slug }: { locale: Locale; slug: TalkSlug }) {
  const n = useTimesRead(slug);
  const s = getStrings(locale).app;
  if (n === 0) return null;
  return (
    <span className="ph-no-capture inline-flex items-center gap-1.5 font-sans text-sm text-link">
      <LineIcon name="check" className="h-4 w-4" />
      {n === 1 ? s.readOnce : n === 2 ? s.readTwice : s.readTimes.replace("{n}", String(n))}
    </span>
  );
}
