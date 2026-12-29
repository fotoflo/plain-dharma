import Link from "next/link";
import type { ReactNode } from "react";

import { SuttaIllustration } from "@/components/SuttaIllustration";
import { getMeta, isSuttaSlug, type Locale } from "@/content";
import { localizedHref } from "@/lib/locale-href";
import { getMoreSutta } from "@plain-dharma/content/more";
import { getStrings } from "@plain-dharma/content/strings";
import { talkWebPath, type TalkSlug } from "@plain-dharma/content/talk";

import { TimesRead } from "./TimesRead";

export const CARD =
  "group flex h-full items-center gap-4 rounded-2xl border border-divider bg-sheet p-4 text-ink no-underline transition-colors hover:border-accent hover:no-underline sm:p-5";

/** A card for one talk: its title, a line about it, its length and how often it's been read. */
export function TalkCard({
  locale,
  slug,
  label,
  minutes,
}: {
  locale: Locale;
  slug: TalkSlug;
  label?: ReactNode;
  minutes?: number;
}) {
  const core = isSuttaSlug(slug);
  const { title, teaser } = core ? getMeta(locale, slug) : getMoreSutta(slug);
  return (
    <Link href={localizedHref(core ? locale : "en", talkWebPath(slug))} className={CARD}>
      {core && (
        <SuttaIllustration
          slug={slug}
          alt=""
          width={72}
          height={72}
          className="h-16 w-16 shrink-0 object-contain sm:h-18 sm:w-18"
        />
      )}
      <span className="min-w-0 flex-1">
        {label && <span className="mb-0.5 block font-sans text-sm text-link">{label}</span>}
        <span className="block font-serif text-xl font-bold leading-tight group-hover:text-accent">{title}</span>
        <span className="mt-1 block font-serif text-base leading-snug text-ink/80">{teaser}</span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-4 empty:hidden">
          {minutes && (
            <span className="font-sans text-sm text-ink/70">
              {getStrings(locale).app.minutes.replace("{n}", String(minutes))}
            </span>
          )}
          <TimesRead locale={locale} slug={slug} />
        </span>
      </span>
    </Link>
  );
}
