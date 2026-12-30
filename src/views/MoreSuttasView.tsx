import Link from "next/link";
import {
  getMoreSutta,
  MORE_SUTTA_GROUPS,
  moreSuttaPath,
} from "@/content/more";
import { Wash } from "@/components/Wash";

const GROUP_HEADING =
  "font-sans text-xs uppercase tracking-[0.2em] text-ink/70";

export function MoreSuttasView() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-20">
      <header className="relative overflow-hidden">
        <Wash size="md" position="top-left" intensity={0.1} />
        <h1 className="font-serif text-4xl leading-tight text-ink sm:text-5xl">
          More Suttas
        </h1>
        <p className="mt-4 font-serif text-lg italic leading-relaxed text-ink/70">
          Plain-English translations beyond the six in the book. Each comes with
          the original Pāli.
        </p>
      </header>

      <section className="mt-12">
        <h2 className={GROUP_HEADING}>The Eightfold Path</h2>
        <Link
          href="/path"
          className="group mt-4 block border-y border-divider/80 py-8 no-underline hover:no-underline"
        >
          <span className="font-serif text-2xl leading-snug text-ink group-hover:text-accent">
            Walk the path, step by step →
          </span>
          <span className="mt-2 block font-serif text-base italic text-ink/70">
            Eight steps, with a talk for each one.
          </span>
        </Link>
      </section>

      {MORE_SUTTA_GROUPS.map((group) => (
        <section key={group.title} className="mt-12">
          <h2 className={GROUP_HEADING}>{group.title}</h2>
          <ul className="mt-4 divide-y divide-divider/80 border-y border-divider/80">
            {group.suttas.map(getMoreSutta).map((sutta) => (
              <li key={sutta.slug}>
                <Link
                  href={moreSuttaPath(sutta.slug)}
                  className="group block py-8 no-underline hover:no-underline"
                >
                  <span className="font-sans text-xs uppercase tracking-wider text-link">
                    {sutta.paliName} · {sutta.reference}
                  </span>
                  <h3 className="mt-2 font-serif text-2xl leading-snug text-ink group-hover:text-accent">
                    {sutta.title}
                  </h3>
                  <p className="mt-2 font-serif text-base italic text-ink/70">
                    {sutta.teaser}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="mt-12 text-center font-sans text-sm">
        <Link href="/read" className="text-link hover:text-accent">
          Read the six core teachings →
        </Link>
      </p>
      <p className="mt-4 text-center font-sans text-sm">
        <Link href="/drafts" className="text-link hover:text-accent">
          Thousands more, drafted by AI and not yet reviewed →
        </Link>
      </p>
    </div>
  );
}
