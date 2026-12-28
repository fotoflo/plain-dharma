"use client";

import { getMeta, SUTTAS } from "@/content";
import { formatTime, minutesOf, type Playlist } from "@/lib/playlist";
import { getStrings } from "@plain-dharma/content/strings";

import { secondsOf, usePlayer } from "./Player";

/** The six talks. The one that's playing opens to show its sections. */
export function PlaylistList({ playlist }: { playlist: Playlist }) {
  const { playlist: loaded, track: current, speed, play } = usePlayer();
  const { locale, tracks } = playlist;
  const s = getStrings(locale);
  const now = loaded?.locale === locale ? current : null;

  return (
    <ol className="font-serif">
      {SUTTAS.filter((slug) => tracks.some((t) => t.slug === slug)).map((slug) => {
        const on = now?.slug === slug;
        return (
          <li key={slug}>
            <button
              type="button"
              aria-expanded={on}
              onClick={() => play(playlist, tracks.findIndex((t) => t.slug === slug))}
              className={`flex min-h-16 w-full items-center gap-4 border-b border-divider py-3 text-left hover:text-accent ${on ? "text-link" : "text-ink"}`}
            >
              <span className="flex-1 text-xl leading-snug">{getMeta(locale, slug).title}</span>
              <span className="font-sans text-sm text-ink/70">
                {s.app.minutes.replace("{n}", String(minutesOf(playlist, slug)))}
              </span>
            </button>
            {on && (
              <ol>
                {tracks.map((t, i) =>
                  t.slug !== slug || t.id === "title" ? null : (
                    <li key={t.id}>
                      <button
                        type="button"
                        aria-current={t.id === now.id || undefined}
                        aria-label={s.audio.playSectionLabel.replace("{title}", t.title)}
                        onClick={() => play(playlist, i)}
                        className={`flex min-h-12 w-full items-center gap-4 border-b border-divider py-2 pl-5 text-left hover:text-accent ${t.id === now.id ? "text-link" : "text-ink"}`}
                      >
                        <span className="flex-1 text-lg leading-snug">{t.title}</span>
                        <span className="font-sans text-sm tabular-nums text-ink/70">
                          {formatTime(secondsOf(t, speed))}
                        </span>
                      </button>
                    </li>
                  ),
                )}
              </ol>
            )}
          </li>
        );
      })}
    </ol>
  );
}
