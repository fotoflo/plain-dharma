import Link from "next/link";
import { DraftDisclosure } from "@/components/DraftDisclosure";
import { DraftMark } from "@/components/DraftMark";
import { DraftSearch, type Ours } from "@/components/DraftSearch";
import { getSuttasInOrder } from "@/content";
import { getMoreSuttas, moreSuttaPath } from "@/content/more";
import { PALI_SOURCE } from "@plain-dharma/content/source";
import { Wash } from "@/components/Wash";
import { draftCategories, getDraftSummaries, draftReference, type DraftSummary } from "@/lib/drafts";

/** The talks a person translated and checked, for the search. */
function OURS(): Ours[] {
  const core = getSuttasInOrder("en").map((t) => ({
    href: `/${t.slug}`,
    title: t.title,
    line: t.teaser,
    reference: PALI_SOURCE[t.slug].ref,
  }));
  const more = getMoreSuttas().map((m) => ({
    href: moreSuttaPath(m.slug),
    title: m.title,
    line: m.teaser,
    reference: m.reference,
  }));
  return [...core, ...more];
}

export function DraftsView() {
  const categories = draftCategories();
  const total = getDraftSummaries().length;
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-20">
      <header className="relative overflow-hidden">
        <Wash size="md" position="top-left" intensity={0.1} />
        <h1 className="font-serif text-4xl leading-tight text-ink sm:text-5xl">AI drafts</h1>
        <p className="mt-4 font-serif text-lg italic leading-relaxed text-ink/70">
          {total.toLocaleString("en")} more suttas in plain English, drafted by AI from the Pāli.
        </p>
        <DraftMark className="mt-4" />
        <DraftDisclosure className="mt-6" />
      </header>

      <div className="mt-10">
        <DraftSearch ours={OURS()} />
      </div>

      <h2 className="mt-12 font-sans text-xs uppercase tracking-[0.2em] text-ink/70">Browse by theme</h2>
      <ul className="mt-3 divide-y divide-divider/80 border-y border-divider/80">
        {categories.map((c) => (
          <li key={c.slug}>
            <Link
              href={`/drafts/category/${c.slug}`}
              className="group flex items-baseline justify-between gap-4 py-6 no-underline hover:no-underline"
            >
              <span className="font-serif text-2xl leading-snug text-ink group-hover:text-accent">
                {c.category}
              </span>
              <span className="font-sans text-sm text-ink/70">{c.count.toLocaleString("en")}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function DraftCategoryView({ category, drafts }: { category: string; drafts: DraftSummary[] }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-20">
      <header className="relative overflow-hidden">
        <Wash size="md" position="top-left" intensity={0.1} />
        <p className="font-sans text-xs uppercase tracking-[0.2em] text-link">
          <Link href="/drafts" className="hover:text-accent">
            AI drafts
          </Link>
        </p>
        <h1 className="mt-3 font-serif text-4xl leading-tight text-ink sm:text-5xl">{category}</h1>
        <DraftMark className="mt-4" />
      </header>
      <ul className="mt-12 divide-y divide-divider/80 border-y border-divider/80">
        {drafts.map((d) => (
          <li key={d.uid}>
            <Link href={`/drafts/${d.uid}`} className="group block py-6 no-underline hover:no-underline">
              <span className="font-sans text-xs uppercase tracking-wider text-link">
                {d.paliName} · {draftReference(d.uid)}
              </span>
              <h2 className="mt-1 font-serif text-xl leading-snug text-ink group-hover:text-accent">
                {d.title}
              </h2>
              <p className="mt-1 font-serif text-base italic text-ink/70">{d.subtitle}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
