"use client";

import { useState, useSyncExternalStore } from "react";

import { LineIcon } from "@/components/icons";
import { getMarksSnapshot, getServerMarksSnapshot, subscribeMarks } from "@/components/marginalia/store";
import { useListen } from "@/components/player/ListenButton";
import { ReadingSettings } from "@/components/ReadingControls";
import { Sheet } from "@/components/Sheet";
import { getMeta, isSuttaSlug, SUTTAS, type Locale } from "@/content";
import { localizedHref } from "@/lib/locale-href";
import type { Playlist } from "@/lib/playlist";
import { shareLink } from "@/lib/share";
import { getStrings } from "@plain-dharma/content/strings";
import type { TalkSlug } from "@plain-dharma/content/talk";

/** The Margin Notes layer, mounted once in the layout, listens for this. */
export const OPEN_NOTES = "pd-open-notes";

type Talk = { title: string; path: string; slug?: TalkSlug };

/**
 * The one "•••" button on a reading page, for everything about the talk: listen, share, my
 * notes, and how the text looks.
 */
export function TalkMenu({
  locale,
  playlist,
  title,
  path,
  slug,
}: {
  locale: Locale;
  playlist?: Playlist | null;
  /** Without a title and path, this is /read, and the menu acts on the talk on the screen. */
  title?: string;
  path?: string;
  slug?: TalkSlug;
}) {
  const strings = getStrings(locale);
  const s = strings.app;
  const [talk, setTalk] = useState<Talk | null>(null);
  const [copied, setCopied] = useState(false);
  const listen = useListen();
  const marks = useSyncExternalStore(subscribeMarks, getMarksSnapshot, getServerMarksSnapshot);

  const open = () => {
    setCopied(false);
    if (title && path) return setTalk({ title, path, slug });
    // The talk a third of the way down the screen, where people read.
    const line = window.innerHeight / 3;
    const on =
      SUTTAS.findLast((x) => (document.getElementById(x)?.getBoundingClientRect().top ?? Infinity) <= line) ??
      SUTTAS[0];
    setTalk({ title: getMeta(locale, on).title, path: localizedHref(locale, on), slug: on });
  };
  const close = () => setTalk(null);

  const core = talk?.slug && isSuttaSlug(talk.slug) ? talk.slug : undefined;
  // On /read the notes panel lists all six talks' notes.
  const notes = marks.filter(
    (m) =>
      m.locale === locale && (path ? m.slug === talk?.slug : (SUTTAS as readonly string[]).includes(m.slug)),
  ).length;

  return (
    <>
      <button
        type="button"
        data-mn-ui
        aria-label={s.menu}
        aria-haspopup="dialog"
        aria-expanded={talk !== null}
        onClick={open}
        className="fixed bottom-[calc(1.25rem+var(--player-bar,0px))] right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full border border-accent/40 bg-sheet text-link shadow-md transition-colors hover:border-accent sm:bottom-auto sm:right-5 sm:top-24"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 fill-current">
          <circle cx="5" cy="12" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="19" cy="12" r="2" />
        </svg>
      </button>

      <Sheet open={talk !== null} onClose={close} label={s.menu} closeLabel={s.close}>
        {talk && (
          <>
            <h2 className="-mt-9 mb-2 pr-12 font-serif text-xl font-bold leading-tight text-ink">{talk.title}</h2>
            {core && playlist && (
              <Row
                icon="listen"
                label={strings.audio.listen}
                onClick={() => {
                  close();
                  listen(playlist, core);
                }}
              />
            )}
            <Row
              icon="share"
              label={copied ? s.linkCopied : s.shareTalk}
              onClick={async () => {
                const done = await shareLink(talk.title, talk.path);
                if (done === "copied") setCopied(true);
                else close();
              }}
            />
            {talk.slug && (
              <Row
                icon="note"
                label={s.myNotes}
                value={notes ? String(notes) : undefined}
                onClick={() => {
                  close();
                  window.dispatchEvent(new Event(OPEN_NOTES));
                }}
              />
            )}
            <div className="mt-5">
              <ReadingSettings locale={locale} />
            </div>
          </>
        )}
      </Sheet>
    </>
  );
}

function Row({
  icon,
  label,
  value,
  onClick,
}: {
  icon: "listen" | "share" | "note";
  label: string;
  value?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-14 w-full items-center gap-4 border-b border-divider text-left font-serif text-lg text-ink hover:text-accent"
    >
      <LineIcon name={icon} className="h-5 w-5 text-link" />
      <span className="flex-1">{label}</span>
      {value && <span className="font-sans text-base text-ink/70">{value}</span>}
    </button>
  );
}
