"use client";

import { LineIcon, SolidIcon } from "@/components/icons";
import { getMeta } from "@/content";
import { getStrings } from "@plain-dharma/content/strings";

import { usePlayer } from "./Player";

/** What's playing, at the foot of every page. Press it for the player. */
export function PlayerBar() {
  const { playlist, track, playing, toggle, open, close } = usePlayer();
  if (!playlist || !track) return null;
  const s = getStrings(playlist.locale);
  const talk = getMeta(playlist.locale, track.slug).title;
  return (
    <div
      data-mn-ui
      className="fixed inset-x-0 bottom-0 z-40 border-t border-divider bg-sheet pb-[env(safe-area-inset-bottom)] text-ink"
    >
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center gap-1 pl-6 pr-3">
        <button
          type="button"
          onClick={() => open("player")}
          aria-label={`${track.title}, ${talk}. ${s.audio.openAudioPlayer}`}
          className="min-w-0 flex-1 text-left leading-tight"
        >
          <span className="block truncate font-serif text-base">{track.title}</span>
          <span className="block truncate font-sans text-sm text-ink/70">
            {track.id === "title" ? s.audio.nowPlaying : talk}
          </span>
        </button>
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? s.audio.pause : s.audio.play}
          className="flex h-12 w-12 items-center justify-center rounded-full text-link hover:bg-accent/10"
        >
          <SolidIcon name={playing ? "pause" : "play"} className="h-7 w-7" />
        </button>
        {!playing && (
          <button
            type="button"
            onClick={close}
            aria-label={s.audio.closeAudioPlayer}
            className="flex h-12 w-12 items-center justify-center rounded-full text-ink/70 hover:bg-accent/10"
          >
            <LineIcon name="down" />
          </button>
        )}
      </div>
    </div>
  );
}
