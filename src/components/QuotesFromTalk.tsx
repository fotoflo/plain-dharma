import Link from "next/link";
import { QUOTES, type QuoteTalkSlug } from "@/content/quotes";

/** The pull quotes taken from a talk, linked to their pages. Nothing if none. */
export function QuotesFromTalk({ slug }: { slug: QuoteTalkSlug }) {
  const quotes = QUOTES.filter((q) => q.sutta === slug);
  if (quotes.length === 0) return null;
  return (
    <section className="mt-12 border-t border-divider/80 pt-8">
      <h2 className="font-sans text-xs uppercase tracking-[0.2em] text-link">
        Quotes from this teaching
      </h2>
      <ul className="mt-4 space-y-2 font-serif text-base">
        {quotes.map((q) => (
          <li key={q.id}>
            <Link href={`/quotes/${q.id}`}>“{q.text}”</Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 font-sans text-sm">
        <Link href="/quotes" className="text-link hover:text-accent">
          All Buddha quotes, with free images →
        </Link>
      </p>
    </section>
  );
}
