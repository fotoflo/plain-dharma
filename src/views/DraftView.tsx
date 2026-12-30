import Link from "next/link";
import { DraftDisclosure } from "@/components/DraftDisclosure";
import { DraftCredits } from "@/components/DraftCredits";
import { DraftMark } from "@/components/DraftMark";
import { StoreBadges } from "@/components/StoreBadges";
import { DraftText } from "@/components/DraftText";
import { Wash } from "@/components/Wash";
import { draftReference, type Draft } from "@/lib/drafts";
import { topicSlug } from "@plain-dharma/content/topics";

export function DraftView({ draft }: { draft: Draft }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-20">
      <header className="reading-head relative mb-8 overflow-hidden">
        <Wash size="md" position="top-left" intensity={0.1} />
        <p className="font-sans text-[0.75em] uppercase tracking-[0.2em] text-link">
          {draft.paliName} · {draftReference(draft.uid)}
        </p>
        <h1 className="mt-3 font-serif text-[2.25em] leading-tight text-ink sm:text-[3em]">
          {draft.title}
        </h1>
        <p className="mt-4 font-serif text-[1.125em] italic leading-relaxed text-ink/70">
          {draft.subtitle}
        </p>
      </header>

      <DraftDisclosure />
      <DraftCredits credits={draft.credits} className="mb-12" />

      <article className="prose-dharma">
        {draft.passages.map((p, i) => (
          <section key={i} className="mb-10">
            {p.heading ? <h2>{p.heading}</h2> : null}
            <DraftText markdown={p.en} />
            <details className="mt-4 font-sans text-sm text-ink/70">
              <summary className="cursor-pointer hover:text-accent">Pāli and Sujato</summary>
              <p lang="pi" className="mt-3 font-serif text-base leading-relaxed text-ink/80">
                {p.pali}
              </p>
              <p className="mt-3 font-serif text-base leading-relaxed text-ink/80">{p.sujato}</p>
            </details>
          </section>
        ))}
      </article>

      <footer className="mt-12 border-t border-divider pt-6 font-sans text-sm leading-relaxed text-ink/70">
        <DraftMark />
        <p className="mt-3">
          Drafted by AI from the Mahāsaṅgīti Pāli and Bhikkhu Sujato&apos;s English, both CC0, via{" "}
          <a
            href="https://suttacentral.net"
            target="_blank"
            rel="noopener noreferrer"
            className="text-link hover:text-accent"
          >
            SuttaCentral
          </a>
          .
        </p>
        <p className="mt-6 text-center">Read these in the app</p>
        <StoreBadges className="mt-3" />
        <p className="mt-6">
          <Link href={`/drafts/category/${topicSlug(draft.category)}`} className="text-link hover:text-accent">
            ← More about: {draft.category.toLowerCase()}
          </Link>
        </p>
      </footer>
    </div>
  );
}
