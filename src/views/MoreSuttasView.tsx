import Link from "next/link";
import { getMoreSuttas } from "@/content/more";
import { Wash } from "@/components/Wash";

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

      <ul className="mt-12 divide-y divide-divider/80 border-y border-divider/80">
        {getMoreSuttas().map((sutta) => (
          <li key={sutta.slug}>
            <Link
              href={`/more-suttas/${sutta.slug}`}
              className="group block py-8 no-underline hover:no-underline"
            >
              <span className="font-sans text-xs uppercase tracking-wider text-link">
                {sutta.paliName} · {sutta.reference}
              </span>
              <h2 className="mt-2 font-serif text-2xl leading-snug text-ink group-hover:text-accent">
                {sutta.title}
              </h2>
              <p className="mt-2 font-serif text-base italic text-ink/70">
                {sutta.teaser}
              </p>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-12 text-center font-sans text-sm">
        <Link href="/read" className="text-link hover:text-accent">
          Read the six core teachings →
        </Link>
      </p>
    </div>
  );
}
