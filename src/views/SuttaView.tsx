import Link from "next/link";
import {
  type Locale,
  type SuttaSlug,
  getMeta,
  getNeighbors,
  loadSutta,
} from "@/content";
import { DROPS } from "@plain-dharma/content/drops";
import { getStrings } from "@plain-dharma/content/strings";
import { hasSourceView } from "@plain-dharma/content/source";
import { getPlaylist } from "@/content/audio";
import { localizedHref } from "@/lib/locale-href";
import { SuttaIllustration } from "@/components/SuttaIllustration";
import { Wash } from "@/components/Wash";
import { Drop } from "@/components/Drop";
import { Preface } from "@/components/Preface";
import { CanonicalLinks } from "@/components/CanonicalLinks";
import { QuotesFromTalk } from "@/components/QuotesFromTalk";
import { SEARCH_NOTES } from "@/content/search-notes";
import { SolidIcon } from "@/components/icons";
import { ListenButton } from "@/components/player/ListenButton";
import { TalkEnd } from "@/components/talk/TalkEnd";
import { TalkMenu } from "@/components/talk/TalkMenu";
import { minutesOf } from "@/lib/playlist";

type SuttaViewProps = {
  locale: Locale;
  slug: SuttaSlug;
};

export async function SuttaView({ locale, slug }: SuttaViewProps) {
  const s = getStrings(locale);
  const meta = getMeta(locale, slug);
  const Content = await loadSutta(locale, slug);
  const { prev, next } = getNeighbors(locale, slug);
  const playlist = await getPlaylist(locale);
  const spoken = playlist?.tracks.some((t) => t.slug === slug) ? playlist : null;
  const notes = locale === "en" ? SEARCH_NOTES[slug] : undefined;

  return (
    <>
      <TalkMenu
        locale={locale}
        slug={slug}
        title={meta.title}
        path={localizedHref(locale, slug)}
        playlist={spoken}
      />
      <div
        data-talk={slug}
        data-locale={locale}
        className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-20"
      >
        <header id="title" className="reading-head relative mb-12 overflow-hidden scroll-mt-8">
          {/* Opposite-side composition vs. the homepage hero for visual rhythm */}
          <Wash size="md" position="top-left" intensity={0.1} />
          <SuttaIllustration
            slug={slug}
            alt=""
            width={400}
            height={400}
            priority
            className="mb-8 mx-auto h-auto w-full max-w-[400px]"
          />
          <p className="font-sans text-[0.75em] uppercase tracking-[0.2em] text-link">
            {meta.kicker_override ?? meta.pali_name}
          </p>
          <h1 className="mt-3 font-serif text-[2.25em] leading-tight text-ink sm:text-[3em]">
            {meta.title}
          </h1>
          <p className="mt-4 font-serif text-[1.125em] italic leading-relaxed text-ink/70">
            {meta.subtitle}
          </p>
          {notes?.alsoCalled && (
            <p className="mt-3 font-sans text-sm text-ink/70">
              Also called the {notes.alsoCalled}.
            </p>
          )}
          {spoken && (
            <ListenButton
              playlist={spoken}
              slug={slug}
              className="mt-6 inline-flex min-h-11 items-center gap-2.5 rounded-full border border-accent/40 bg-sheet px-5 font-sans text-base text-link transition-colors hover:border-accent"
            >
              <SolidIcon name="play" className="h-4 w-4" />
              {s.app.listenMinutes.replace("{n}", String(minutesOf(spoken, slug)))}
            </ListenButton>
          )}
        </header>

        {slug === "first-talk" && (
          <div id="preface" className="scroll-mt-8">
            <Preface locale={locale} />
          </div>
        )}

        <article id="opening" className="prose-dharma scroll-mt-8">
          <Content />
        </article>

        <div id="drop" className="scroll-mt-8">
          <Drop text={DROPS[locale][slug]} />
        </div>

        <TalkEnd locale={locale} slug={slug} />

        {notes?.meaning && (
          <section className="mt-12 border-t border-divider/80 pt-8">
            <h2 className="font-serif text-2xl text-ink">{notes.meaning.heading}</h2>
            {notes.meaning.paragraphs.map((p) => (
              <p key={p} className="mt-4 font-serif text-lg leading-relaxed text-ink/80">
                {p}
              </p>
            ))}
          </section>
        )}

        <CanonicalLinks locale={locale} slug={slug} />

        {/* EN-only: the quote pages and graphics are English. */}
        {locale === "en" && <QuotesFromTalk slug={slug} />}

        {hasSourceView(locale, slug) && (
          <div className="mt-8 text-center">
            <Link
              href={`${localizedHref(locale, slug)}/source`}
              className="font-sans text-sm text-link hover:text-accent"
            >
              See the original Pāli, side by side →
            </Link>
          </div>
        )}

        <nav className="mt-20 grid grid-cols-1 gap-4 border-t border-divider/80 pt-8 sm:grid-cols-2">
          <div>
            {prev ? (
              <Link
                href={localizedHref(locale, prev.slug)}
                className="font-sans group block no-underline hover:no-underline"
              >
                <span className="text-xs uppercase tracking-wider text-ink/65">
                  {s.sutta.previous}
                </span>
                <span className="mt-1 block font-serif text-lg text-ink group-hover:text-accent">
                  {prev.title}
                </span>
              </Link>
            ) : null}
          </div>
          <div className="sm:text-right">
            {next ? (
              <Link
                href={localizedHref(locale, next.slug)}
                className="font-sans group block no-underline hover:no-underline"
              >
                <span className="text-xs uppercase tracking-wider text-ink/65">
                  {s.sutta.next}
                </span>
                <span className="mt-1 block font-serif text-lg text-ink group-hover:text-accent">
                  {next.title}
                </span>
              </Link>
            ) : null}
          </div>
        </nav>

        <div className="mt-12 text-center">
          <Link
            href={localizedHref(locale, "read")}
            className="font-sans text-sm text-link hover:text-accent"
          >
            {s.sutta.readAllOnOnePage}
          </Link>
        </div>
      </div>
    </>
  );
}
