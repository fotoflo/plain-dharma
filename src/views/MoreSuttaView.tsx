import Link from "next/link";
import {
  getMorePali,
  getMoreSutta,
  getPathStep,
  loadMoreSutta,
  type MoreSuttaSlug,
} from "@/content/more";
import { QuotesFromTalk } from "@/components/QuotesFromTalk";
import { TalkEnd } from "@/components/talk/TalkEnd";
import { TalkMenu } from "@/components/talk/TalkMenu";
import { moreSuttaPath } from "@plain-dharma/content/more";
import { Wash } from "@/components/Wash";

const LINK = "text-link underline-offset-2 hover:text-accent hover:underline";

export async function MoreSuttaView({ slug }: { slug: MoreSuttaSlug }) {
  const meta = getMoreSutta(slug);
  const step = getPathStep(slug);
  const Content = await loadMoreSutta(slug);

  return (
    <>
      <TalkMenu locale="en" slug={slug} title={meta.title} path={moreSuttaPath(slug)} />
      <div className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-20">
        <header id="title" className="reading-head relative mb-12 overflow-hidden scroll-mt-8">
          <Wash size="md" position="top-left" intensity={0.1} />
          {step && (
            <p className="mb-3 font-sans text-[0.875em]">
              <Link href={`/path/${step.slug}`} className={LINK}>
                Step {step.number} of the path: {step.title}
              </Link>
            </p>
          )}
          <p className="font-sans text-[0.75em] uppercase tracking-[0.2em] text-link">
            {meta.paliName} · {meta.reference}
          </p>
          <h1 className="mt-3 font-serif text-[2.25em] leading-tight text-ink sm:text-[3em]">
            {meta.title}
          </h1>
          <p className="mt-4 font-serif text-[1.125em] italic leading-relaxed text-ink/70">
            {meta.subtitle}
          </p>
          <p className="mt-4 font-sans text-sm text-ink/70">
            Plain Dharma translation
          </p>
        </header>

        <article id="opening" className="prose-dharma scroll-mt-8">
          <Content />
        </article>

        <TalkEnd locale="en" slug={slug} />

        <QuotesFromTalk slug={slug} />

        <details className="mt-16 border-t border-divider pt-8">
          <summary className="cursor-pointer font-serif text-2xl text-ink hover:text-accent">
            The original Pāli
          </summary>
          <div
            lang="pi"
            className="mt-6 space-y-5 font-serif text-base leading-relaxed text-ink/80"
          >
            {getMorePali(slug).map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
          </div>
          <p className="mt-6 font-sans text-xs text-ink/65">
            Mahāsaṅgīti edition, via SuttaCentral. Public domain (CC0).
          </p>
        </details>

        <aside className="mt-10 border-t border-divider pt-6 font-sans text-sm text-ink/70">
          <p>Compare with other versions:</p>
          <ul className="mt-2 space-y-1">
            {meta.links.map((l) => (
              <li key={l.url}>
                <a
                  href={l.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LINK}
                >
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </aside>

        <p className="mt-12 text-center font-sans text-sm">
          <Link
            href={step ? "/path" : "/more-suttas"}
            className="text-link hover:text-accent"
          >
            {step ? "← The Eightfold Path" : "← More suttas"}
          </Link>
        </p>
      </div>
    </>
  );
}
