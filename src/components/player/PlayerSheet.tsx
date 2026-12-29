"use client";

import { useEffect, useState } from "react";

import { LineIcon, SolidIcon } from "@/components/icons";
import { Sheet } from "@/components/Sheet";
import { getMeta, SUTTAS } from "@/content";
import { shareLink } from "@/lib/share";
import { formatTime } from "@/lib/playlist";
import { getStrings } from "@plain-dharma/content/strings";

import { secondsOf, usePlayer } from "./Player";
import { PlaylistList } from "./PlaylistList";

/** The player, its contents list and the end screen share one sheet. */
export type View = "player" | "contents" | "end";

export function PlayerSheet({ view, onView }: { view: View | null; onView: (v: View | null) => void }) {
  const { playlist } = usePlayer();
  const strings = getStrings(playlist?.locale ?? "en");
  const s = strings.app;
  const label = view === "end" ? s.allSixDone : view === "contents" ? s.contents : s.player;
  return (
    <Sheet
      open={view !== null && playlist !== null}
      onClose={() => onView(null)}
      label={label}
      closeLabel={strings.audio.closeAudioPlayer}
    >
      {view === "end" ? (
        <End onView={onView} />
      ) : view === "contents" && playlist ? (
        <>
          <button
            type="button"
            onClick={() => onView("player")}
            className="flex h-12 items-center gap-2 font-sans text-base text-link hover:text-accent"
          >
            <LineIcon name="back" /> {s.player}
          </button>
          <PlaylistList playlist={playlist} />
        </>
      ) : (
        <Controls onView={onView} />
      )}
    </Sheet>
  );
}

function Controls({ onView }: { onView: (v: View) => void }) {
  const p = usePlayer();
  const { playlist, track } = p;
  if (!playlist || !track) return null;
  const { locale, tracks } = playlist;
  const strings = getStrings(locale);
  const s = strings.app;
  const nth = SUTTAS.indexOf(track.slug);
  const next = SUTTAS[nth + 1];

  return (
    <div className="font-serif">
      <button
        type="button"
        onClick={() => onView("contents")}
        aria-label={`${track.title}. ${s.contents}`}
        className="mx-auto flex min-h-11 items-center justify-center gap-2 text-center text-2xl leading-tight text-ink hover:text-accent"
      >
        {track.title}
        <LineIcon name="down" className="h-5 w-5 shrink-0 text-link" />
      </button>
      <p className="text-center font-sans text-sm text-ink/70">
        {track.id === "title"
          ? s.talkOfSix.replace("{n}", String(nth + 1))
          : getMeta(locale, track.slug).title}
      </p>

      <Scrubber />

      <div className="mt-2 flex items-center justify-center gap-8">
        <button
          type="button"
          onClick={() => p.seekBy(-5)}
          aria-label={strings.audio.back5}
          className="h-14 w-14 rounded-full font-sans text-lg text-ink hover:bg-accent/10"
        >
          −5
        </button>
        <button
          type="button"
          onClick={p.toggle}
          aria-label={p.playing ? strings.audio.pause : strings.audio.play}
          className="flex h-18 w-18 items-center justify-center rounded-full bg-accent-strong text-white hover:opacity-90"
        >
          <SolidIcon name={p.playing ? "pause" : "play"} className="h-9 w-9" />
        </button>
        <button
          type="button"
          onClick={() => p.seekBy(5)}
          aria-label={strings.audio.forward5}
          className="h-14 w-14 rounded-full font-sans text-lg text-ink hover:bg-accent/10"
        >
          +5
        </button>
      </div>
      {p.failed && (
        <p role="alert" className="mt-3 text-center text-base text-ink">
          {s.playbackFailed}
        </p>
      )}

      <div className="mt-3 flex justify-between font-sans text-base">
        <button
          type="button"
          role="switch"
          aria-checked={p.loop}
          onClick={() => p.setLoop(!p.loop)}
          className={`flex h-11 items-center gap-2 ${p.loop ? "text-link" : "text-ink/80"} hover:text-accent`}
        >
          <LineIcon name="loop" /> {p.loop ? s.loopOn : s.loopOff}
        </button>
        {p.hasFast && (
          <button
            type="button"
            onClick={() => p.setSpeed(p.speed === "slow" ? "fast" : "slow")}
            className="h-11 text-link hover:text-accent"
          >
            {p.speed === "slow" ? s.slowerPace : s.fasterPace}
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          if (next) p.play(playlist, tracks.findIndex((t) => t.slug === next));
          else p.finish();
        }}
        className="mt-2 flex w-full items-center gap-3 border-t border-divider pt-4 text-left text-ink hover:text-accent"
      >
        <span className="flex-1">
          {next && <span className="block font-sans text-sm text-ink/70">{s.nextTalk}</span>}
          <span className="block text-lg leading-snug">{next ? getMeta(locale, next).title : s.goToEnd}</span>
        </span>
        <LineIcon name="chevron" className="h-5 w-5 text-link" />
      </button>
    </div>
  );
}

/** On its own, so that the ticking redraws this and not the whole sheet. */
function Scrubber() {
  const { audio, track, speed, playlist, seekBy } = usePlayer();
  const [at, setAt] = useState({ position: 0, length: 0 });
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    const read = () =>
      setAt({ position: el.currentTime, length: isFinite(el.duration) ? el.duration : 0 });
    read();
    const events = ["timeupdate", "durationchange", "seeked", "emptied"] as const;
    events.forEach((e) => el.addEventListener(e, read));
    return () => events.forEach((e) => el.removeEventListener(e, read));
  }, [audio]);
  if (!track) return null;
  const length = at.length || secondsOf(track, speed);
  const s = getStrings(playlist?.locale ?? "en").audio;
  return (
    <div className="mt-4">
      <input
        type="range"
        min={0}
        max={length}
        step={0.5}
        value={Math.min(at.position, length)}
        disabled={at.length === 0}
        onChange={(e) => seekBy(Number(e.target.value) - at.position)}
        aria-label={s.seek}
        aria-valuetext={`${formatTime(at.position)} / ${formatTime(length)}`}
        className="h-6 w-full cursor-pointer accent-accent-strong"
      />
      <div className="flex justify-between font-sans text-sm tabular-nums text-ink/70">
        <span>{formatTime(at.position)}</span>
        <span>{formatTime(length)}</span>
      </div>
    </div>
  );
}

function End({ onView }: { onView: (v: View) => void }) {
  const { playlist, play } = usePlayer();
  const s = getStrings(playlist?.locale ?? "en").app;
  const [copied, setCopied] = useState(false);
  return (
    <div className="pb-2 text-center">
      <h2 className="font-serif text-3xl leading-tight text-ink">{s.allSixDone}</h2>
      <p className="mt-2 font-serif text-lg text-ink/80">{s.thanksForListening}</p>
      <button
        type="button"
        onClick={async () => setCopied((await shareLink("Plain Dharma", "/")) === "copied")}
        className="mt-6 inline-flex items-center gap-2 rounded-full bg-accent-strong px-6 py-3 font-sans text-base font-medium text-white hover:opacity-90"
      >
        <LineIcon name="share" /> {copied ? s.linkCopied : s.shareApp}
      </button>
      <div className="mt-3">
        <button
          type="button"
          onClick={() => {
            if (playlist) play(playlist);
            onView("player");
          }}
          className="h-12 font-sans text-base text-link hover:text-accent"
        >
          {s.listenAgain}
        </button>
      </div>
    </div>
  );
}
