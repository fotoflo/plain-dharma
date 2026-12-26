import { CANONICAL_LINKS } from "@plain-dharma/content/canonical-links";
import { getSegments } from "@/content/canonical";
import { QUOTE_SOURCES, sourceRef, sourceUrl, type QuoteFit } from "@/content/quote-sources";
import type { Quote } from "@/content/quotes";

const FIT_LABEL: Record<QuoteFit, string> = {
  translation: "Our plain-English translation of these lines.",
  paraphrase: "A free rendering of these lines.",
  summary: "A summary of this passage.",
};

/** The original Pāli behind a quote, with a second translation to check ours against. */
export function QuoteSource({ quote }: { quote: Quote }) {
  const source = QUOTE_SOURCES[quote.id];
  if (!source) return null;
  const { uid, pali, en } = getSegments(quote.sutta, source.from, source.to);
  const ref = sourceRef(CANONICAL_LINKS[quote.sutta].paliReference, source);

  return (
    <section id="source" className="relative mt-12 scroll-mt-24">
      <h2 className="font-sans text-xs uppercase tracking-[0.2em] text-link">The original Pāli</h2>
      <blockquote lang="pi" className="mt-4 font-serif text-lg italic leading-relaxed text-ink">
        {pali}
      </blockquote>
      {en && (
        <p className="mt-4 font-serif text-base leading-relaxed text-ink/75">
          {en} <span className="text-ink/60">(Bhikkhu Sujato&rsquo;s translation)</span>
        </p>
      )}
      <p className="mt-4 font-sans text-sm leading-relaxed text-ink/70">
        {FIT_LABEL[source.fit]} {source.note}{" "}
        <a href={sourceUrl(uid, source)} target="_blank" rel="noopener noreferrer">
          {ref} on SuttaCentral
        </a>
      </p>
    </section>
  );
}
