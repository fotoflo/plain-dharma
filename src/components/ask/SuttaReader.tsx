"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { TalkMenu } from "@/components/talk/TalkMenu";
import { FUNCTIONS, reference, suttaPath } from "@/lib/ask";
import { clearWords, forgetWords, showWords, wordsFor } from "@/lib/words";

type SuttaText = {
  uid: string;
  title: string;
  /** Whose words: ours, or Bhikkhu Sujato's. */
  source: "published" | "sujato";
  paragraphs: string[];
};

const TIMEOUT_MS = 20_000;
/** Kept while the tab is open, so going back to one is instant. */
const opened = new Map<string, SuttaText>();

/** Null if it couldn't be had. */
async function fetchSutta(uid: string): Promise<SuttaText | null> {
  const known = opened.get(uid);
  if (known) return known;
  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(`${FUNCTIONS}/sutta`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ uid }),
      signal: stop.signal,
    });
    const body = await res.json();
    if (!res.ok || !Array.isArray(body?.paragraphs)) return null;
    opened.set(uid, body);
    return body;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function SuttaReader() {
  const uid = useSearchParams().get("uid") ?? "";
  // A new key for each sutta, so one never shows under another's name.
  return /^[a-z]{2,8}\d[\d.-]{0,20}$/.test(uid) ? <Text key={uid} uid={uid} /> : <NotFound />;
}

function NotFound() {
  return (
    <div className="mx-auto w-full max-w-3xl px-6 py-20 text-center">
      <p className="font-serif text-xl text-ink">There’s no sutta at this address.</p>
      <p className="mt-4">
        <Link href="/ask">Ask a question</Link>
      </p>
    </div>
  );
}

function Text({ uid }: { uid: string }) {
  // Undefined while it loads, null if it couldn't be had.
  const [sutta, setSutta] = useState<SuttaText | null | undefined>(() => opened.get(uid));
  const [tries, setTries] = useState(0);
  const article = useRef<HTMLElement>(null);

  useEffect(() => {
    let gone = false;
    void fetchSutta(uid).then((text) => {
      if (!gone) setSutta(text);
    });
    return () => {
      gone = true;
    };
  }, [uid, tries]);

  useEffect(() => {
    if (!sutta) return;
    document.title = `${sutta.title} (${reference(uid)}) · Plain Dharma`;
    const words = wordsFor(suttaPath(uid));
    // After Next has put the new page at its top.
    const timer = setTimeout(() => {
      if (words && article.current) showWords(words, article.current);
      forgetWords();
    }, 50);
    return () => {
      clearTimeout(timer);
      clearWords();
    };
  }, [sutta, uid]);

  return (
    <>
      <TalkMenu locale="en" title={sutta?.title ?? reference(uid)} path={suttaPath(uid)} />
      <div className="mx-auto w-full max-w-3xl px-6 py-16 sm:py-20">
        <header className="reading-head mb-10">
          <p className="font-sans text-[0.75em] uppercase tracking-[0.2em] text-link">{reference(uid)}</p>
          {sutta && (
            <>
              <h1 className="mt-3 font-serif text-[2.25em] leading-tight text-ink sm:text-[3em]">{sutta.title}</h1>
              <p className="mt-4 font-sans text-sm text-ink/70">
                {sutta.source === "sujato" ? "Translated by Bhikkhu Sujato" : "Plain Dharma"}
              </p>
            </>
          )}
        </header>
        {sutta === undefined ? (
          <p role="status" className="font-serif text-lg text-ink/80">
            Opening the sutta…
          </p>
        ) : sutta === null ? (
          <div role="alert">
            <p className="font-serif text-lg text-ink">
              Couldn’t open this sutta. Check your internet connection.
            </p>
            <button
              type="button"
              onClick={() => {
                setSutta(undefined);
                setTries((n) => n + 1);
              }}
              className="mt-5 rounded-full bg-accent-strong px-6 py-2.5 font-sans text-sm font-medium text-white hover:opacity-90"
            >
              Try again
            </button>
          </div>
        ) : (
          <article ref={article} className="prose-dharma">
            {sutta.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </article>
        )}
      </div>
    </>
  );
}
