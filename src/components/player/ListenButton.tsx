"use client";

import { useEffect, type ReactNode } from "react";

import type { SuttaSlug } from "@/content";
import type { Playlist } from "@/lib/playlist";

import { usePlayer } from "./Player";

/** Carries on if this talk is the one loaded. Otherwise the six start here. */
export function useListen() {
  const { playlist: loaded, track, playing, play, toggle, open } = usePlayer();
  return (playlist: Playlist, slug?: SuttaSlug) => {
    if (slug && track?.slug === slug && loaded?.locale === playlist.locale) {
      if (!playing) toggle();
    } else {
      play(playlist, slug ? playlist.tracks.findIndex((t) => t.slug === slug) : 0);
    }
    open("player");
  };
}

export function ListenButton({
  playlist,
  slug,
  className,
  children,
}: {
  playlist: Playlist;
  /** All six from the start, if not given. */
  slug?: SuttaSlug;
  className: string;
  children: ReactNode;
}) {
  const listen = useListen();
  return (
    <button type="button" onClick={() => listen(playlist, slug)} className={className}>
      {children}
    </button>
  );
}

/** "Listen to all six" on the Listen page. Once something is loaded, the bar has the controls. */
export function ListenToAll({ playlist, className, children }: { playlist: Playlist; className: string; children: ReactNode }) {
  const { playlist: loaded } = usePlayer();
  return loaded ? null : (
    <ListenButton playlist={playlist} className={className}>
      {children}
    </ListenButton>
  );
}

/** Older links end in ?play=1, and start the narration. */
export function PlayFromLink({ playlist }: { playlist: Playlist }) {
  const { play, open } = usePlayer();
  useEffect(() => {
    if (!new URLSearchParams(window.location.search).has("play")) return;
    // So that a refresh or a shared link doesn't start it again.
    window.history.replaceState(null, "", window.location.pathname + window.location.hash);
    play(playlist);
    open("player");
  }, [playlist, play, open]);
  return null;
}
