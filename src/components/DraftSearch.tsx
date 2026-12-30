"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

export type Ours = { href: string; title: string; line: string; reference: string };
type Summary = {
  uid: string;
  title: string;
  subtitle: string;
  paliName: string;
  category: string;
  tags: string[];
};

const SMALL = new Set(["the", "and", "you", "your", "how", "what", "with", "for", "about", "not", "are"]);
const words = (q: string) => (q.toLowerCase().match(/[\p{L}\p{N}.]+/gu) ?? []).filter((w) => w.length > 2 && !SMALL.has(w));
const hit = (text: string, q: string) => {
  const w = words(q);
  if (w.length === 0) return q.trim() === "";
  const t = text.toLowerCase();
  return w.some((x) => t.includes(x));
};
const reference = (uid: string) => {
  const m = uid.match(/^([a-z]+)(.*)$/);
  if (!m) return uid;
  const book = ["thag", "thig", "ja"].includes(m[1]) ? m[1][0].toUpperCase() + m[1].slice(1) : m[1].toUpperCase();
  return `${book} ${m[2]}`.trim();
};

const LIMIT = 60;

/** Search the checked talks and the AI drafts; the box leaves the drafts out. */
export function DraftSearch({ ours }: { ours: Ours[] }) {
  const [query, setQuery] = useState("");
  const [humanOnly, setHumanOnly] = useState(false);
  const [drafts, setDrafts] = useState<Summary[] | null | undefined>(undefined);
  const searching = query.trim() !== "";

  // The list is 1 MB, so it is fetched when the reader first types or ticks the box, not before.
  useEffect(() => {
    if (!searching || humanOnly || drafts !== undefined) return;
    let gone = false;
    fetch("/drafts/data/index.json")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((b) => !gone && setDrafts(b.drafts))
      .catch(() => !gone && setDrafts(null));
    return () => {
      gone = true;
    };
  }, [searching, humanOnly, drafts]);

  const foundOurs = useMemo(
    () => (searching ? ours.filter((o) => hit(`${o.title} ${o.line} ${o.reference}`, query)) : humanOnly ? ours : []),
    [ours, query, searching, humanOnly],
  );
  const foundDrafts = useMemo(
    () =>
      humanOnly || !searching || !drafts
        ? []
        : drafts
            .filter((d) =>
              hit(`${d.title} ${d.subtitle} ${d.paliName} ${reference(d.uid)} ${d.category} ${d.tags.join(" ")}`, query),
            )
            .slice(0, LIMIT),
    [drafts, query, searching, humanOnly],
  );

  return (
    <div>
      <label className="sr-only" htmlFor="draft-search">
        Find a sutta
      </label>
      <input
        id="draft-search"
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="A name, a number or a problem, like anger"
        className="w-full rounded-full border border-divider bg-transparent px-5 py-3 font-serif text-lg text-ink placeholder:text-ink/50"
      />
      <label className="mt-3 flex cursor-pointer items-center gap-3 font-sans text-sm text-ink/80">
        <input
          type="checkbox"
          checked={humanOnly}
          onChange={(e) => setHumanOnly(e.target.checked)}
          className="h-4 w-4 accent-[var(--color-accent)]"
        />
        Human edited translations only
      </label>

      {foundOurs.length > 0 && <Heading>Translated and checked</Heading>}
      <Results items={foundOurs.map((o) => ({ key: o.href, ...o }))} />

      {!humanOnly && searching && drafts === undefined && (
        <p className="mt-6 font-sans text-sm text-ink/70">Looking through the AI drafts…</p>
      )}
      {!humanOnly && drafts === null && (
        <p className="mt-6 font-sans text-sm text-ink/70">Couldn&apos;t load the AI drafts. Try again in a moment.</p>
      )}
      {foundDrafts.length > 0 && <Heading>AI draft, not reviewed</Heading>}
      <Results
        items={foundDrafts.map((d) => ({
          key: d.uid,
          href: `/drafts/${d.uid}`,
          title: d.title,
          line: d.subtitle,
          reference: reference(d.uid),
        }))}
      />
      {searching && foundOurs.length + foundDrafts.length === 0 && drafts !== undefined && (
        <p className="mt-8 font-serif text-base italic text-ink/70">
          Nothing found for &ldquo;{query.trim()}&rdquo;. Try one plain word, like anger or work.
        </p>
      )}
    </div>
  );
}

const Heading = ({ children }: { children: string }) => (
  <h2 className="mt-8 font-sans text-xs uppercase tracking-[0.2em] text-ink/70">{children}</h2>
);

function Results({ items }: { items: { key: string; href: string; title: string; line: string; reference: string }[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-3 divide-y divide-divider/80 border-y border-divider/80">
      {items.map((i) => (
        <li key={i.key}>
          <Link href={i.href} className="group block py-5 no-underline hover:no-underline">
            <span className="font-sans text-xs uppercase tracking-wider text-link">{i.reference}</span>
            <span className="mt-1 block font-serif text-xl leading-snug text-ink group-hover:text-accent">{i.title}</span>
            <span className="mt-1 block font-serif text-base italic text-ink/70">{i.line}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
