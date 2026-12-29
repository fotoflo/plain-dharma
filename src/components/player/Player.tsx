"use client";

/**
 * The site's one audio player. It lives in the layout, so the narration carries on from
 * page to page. The six talks are one playlist: wherever a reader starts, the next talk
 * follows. The app's is in apps/mobile/src/components/player.
 */

import { usePathname } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";

import { followTo } from "@/lib/follow";
import { clearPlace, savePlace } from "@/lib/place";
import type { Playlist, Track } from "@/lib/playlist";

import { PlayerBar } from "./PlayerBar";
import { PlayerSheet, type View } from "./PlayerSheet";

/** Each section fades out over its last moments, and a short silence follows. */
const FADE_SEC = 0.7;
const GAP_MS = 1400;
/**
 * A breath between pressing play and the first word. The sound starts muted inside the
 * press, because phones only let a press start one, and goes back to the top after this.
 */
const LEAD_IN_MS = 400;
const LOOP_KEY = "pd-audio-loop";

export type Speed = "slow" | "fast";

type Player = {
  playlist: Playlist | null;
  index: number;
  track: Track | null;
  playing: boolean;
  /** It wouldn't play. */
  failed: boolean;
  loop: boolean;
  speed: Speed;
  hasFast: boolean;
  audio: RefObject<HTMLAudioElement | null>;
  /** From a section of the playlist, or its beginning. */
  play: (playlist: Playlist, index?: number) => void;
  toggle: () => void;
  seekBy: (seconds: number) => void;
  setLoop: (loop: boolean) => void;
  setSpeed: (speed: Speed) => void;
  open: (view: View) => void;
  /** To the end screen: all six are done. */
  finish: () => void;
  /** Stops, and puts the player away. */
  close: () => void;
};

const Context = createContext<Player | null>(null);

export function usePlayer(): Player {
  const player = useContext(Context);
  if (!player) throw new Error("usePlayer must be used within PlayerProvider");
  return player;
}

const fileOf = (t: Track, speed: Speed) => (speed === "fast" && t.fast ? t.fast.file : t.file);
export const secondsOf = (t: Track, speed: Speed) =>
  speed === "fast" && t.fast ? t.fast.seconds : t.seconds;

export function PlayerProvider({ children }: { children: ReactNode }) {
  const audio = useRef<HTMLAudioElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  /** Set in the silence between two sections. */
  const upNext = useRef<number | null>(null);

  const [playlist, setPlaylist] = useState<Playlist | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const [loop, setLoopState] = useState(false);
  const [speed, setSpeedState] = useState<Speed>("slow");
  const [view, setView] = useState<View | null>(null);
  const track = playlist?.tracks[index] ?? null;

  /** What the audio element's own events need, without tying them to a render. */
  const now = useRef({ playlist, index, loop, speed });
  useEffect(() => {
    now.current = { playlist, index, loop, speed };
  }, [playlist, index, loop, speed]);

  const load = useCallback((list: Playlist, i: number, pace: Speed, start: "breath" | "at once" | "paused") => {
    const el = audio.current;
    const next = list.tracks[i];
    if (!el || !next) return;
    clearTimeout(timer.current);
    upNext.current = null;
    now.current = { ...now.current, playlist: list, index: i, speed: pace };
    setPlaylist(list);
    setIndex(i);
    setFailed(false);
    savePlace(list.locale, next.slug, next.id, next.title);
    el.volume = 1;
    el.muted = start === "breath";
    el.src = fileOf(next, pace);
    setPlaying(start !== "paused");
    if (start === "paused") return;
    el.play()
      .then(() => {
        if (start !== "breath") return;
        timer.current = setTimeout(() => {
          el.currentTime = 0;
          el.muted = false;
        }, LEAD_IN_MS);
      })
      .catch((err: Error) => {
        // Another section was picked before this one started.
        if (err.name === "AbortError") return;
        el.muted = false;
        setPlaying(false);
        // Not allowed to start without a press: the play button is there for that.
        if (err.name !== "NotAllowedError") setFailed(true);
      });
  }, []);

  const play = useCallback(
    (list: Playlist, i = 0) => load(list, i, now.current.speed, "breath"),
    [load],
  );

  const toggle = useCallback(() => {
    const el = audio.current;
    const { playlist: list, index: i, speed: pace } = now.current;
    if (!el || !list) return;
    if (upNext.current !== null) return load(list, upNext.current, pace, "paused");
    if (el.paused) {
      if (el.error) return load(list, i, pace, "breath");
      setPlaying(true);
      void el.play().catch(() => setPlaying(false));
    } else {
      clearTimeout(timer.current);
      el.muted = false;
      el.pause();
    }
  }, [load]);

  const seekBy = useCallback((seconds: number) => {
    const el = audio.current;
    if (!el || !isFinite(el.duration)) return;
    el.currentTime = Math.max(0, Math.min(el.duration, el.currentTime + seconds));
  }, []);

  const setLoop = useCallback((on: boolean) => {
    setLoopState(on);
    try {
      localStorage.setItem(LOOP_KEY, on ? "1" : "0");
    } catch {}
  }, []);

  /** Changes the reading in place: same section, same point in it. */
  const setSpeed = useCallback(
    (pace: Speed) => {
      const el = audio.current;
      const { playlist: list, index: i } = now.current;
      setSpeedState(pace);
      if (!el || !list) return;
      const done = el.duration > 0 ? el.currentTime / el.duration : 0;
      el.addEventListener(
        "loadedmetadata",
        () => {
          el.currentTime = done * el.duration;
        },
        { once: true },
      );
      load(list, i, pace, el.paused ? "paused" : "at once");
    },
    [load],
  );

  const finish = useCallback(() => {
    clearTimeout(timer.current);
    upNext.current = null;
    audio.current?.pause();
    setPlaying(false);
    clearPlace();
    setView("end");
  }, []);

  const close = useCallback(() => {
    const el = audio.current;
    clearTimeout(timer.current);
    upNext.current = null;
    if (el) {
      el.pause();
      el.removeAttribute("src");
      el.load();
    }
    setPlaying(false);
    setPlaylist(null);
    setView(null);
  }, []);

  useEffect(() => {
    try {
      // Only the browser knows it, so it can't be in the prerendered page.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (localStorage.getItem(LOOP_KEY) === "1") setLoopState(true);
    } catch {}
  }, []);

  // Attached once. A listener that comes and goes with renders misses events (bug fix 004).
  useEffect(() => {
    const el = audio.current;
    if (!el) return;
    const onTime = () => {
      if (!isFinite(el.duration)) return;
      const left = el.duration - el.currentTime;
      el.volume = Math.max(0, Math.min(1, left / FADE_SEC));
    };
    const onEnded = () => {
      const { playlist: list, index: i, loop: again, speed: pace } = now.current;
      if (!list) return;
      const last = i + 1 >= list.tracks.length;
      if (last && !again) {
        finish();
        return;
      }
      const next = last ? 0 : i + 1;
      upNext.current = next;
      timer.current = setTimeout(() => load(list, next, pace, "at once"), GAP_MS);
    };
    const onPlay = () => setPlaying(true);
    // Loading the next section and reaching the end both count as a pause to the browser.
    const onPause = () => {
      if (el.paused && !el.ended && el.readyState > 0) setPlaying(false);
    };
    const onError = () => {
      if (!el.getAttribute("src")) return;
      setPlaying(false);
      setFailed(true);
    };
    // Any other sound on the page (a sample on /how-it-was-made) pauses this one.
    const onOther = (e: Event) => {
      if (e.target !== el) el.pause();
    };
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("ended", onEnded);
    el.addEventListener("play", onPlay);
    el.addEventListener("pause", onPause);
    el.addEventListener("error", onError);
    document.addEventListener("play", onOther, true);
    return () => {
      clearTimeout(timer.current);
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("ended", onEnded);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("error", onError);
      document.removeEventListener("play", onOther, true);
    };
  }, [load, finish]);

  // The page follows, if it is the talk being read out. /read holds all six, with the
  // talk's name in front of each section's id.
  useEffect(() => {
    if (!playlist || !track) return;
    const page = document.querySelector(`[data-talk="${track.slug}"][data-locale="${playlist.locale}"]`);
    const el =
      document.getElementById(`${track.slug}--${track.id}`) ??
      (page ? document.getElementById(track.id) : null);
    if (el) followTo(el);
  }, [playlist, track]);

  // The controls on a phone's lock screen and on headphones.
  useEffect(() => {
    if (!("mediaSession" in navigator) || !playlist || !track) return;
    const session = navigator.mediaSession;
    session.metadata = new MediaMetadata({ title: track.title, artist: "Plain Dharma" });
    const go = (i: number) => {
      if (playlist.tracks[i]) load(playlist, i, now.current.speed, "at once");
    };
    const actions: [MediaSessionAction, MediaSessionActionHandler][] = [
      ["play", toggle],
      ["pause", toggle],
      ["previoustrack", () => go(index - 1)],
      ["nexttrack", () => go(index + 1)],
      ["seekbackward", (d) => seekBy(-(d.seekOffset ?? 10))],
      ["seekforward", (d) => seekBy(d.seekOffset ?? 10)],
    ];
    for (const [action, handler] of actions) {
      try {
        session.setActionHandler(action, handler);
      } catch {
        // Not every browser has every control.
      }
    }
  }, [playlist, track, index, load, toggle, seekBy]);

  useEffect(() => {
    const root = document.documentElement;
    if (playlist) root.style.setProperty("--player-bar", "calc(4rem + env(safe-area-inset-bottom))");
    else root.style.removeProperty("--player-bar");
  }, [playlist]);

  // A sheet left open would cover the page that was just opened.
  const pathname = usePathname();
  const [shownOn, setShownOn] = useState(pathname);
  if (shownOn !== pathname) {
    setShownOn(pathname);
    setView(null);
  }

  const value = useMemo<Player>(
    () => ({
      playlist,
      index,
      track,
      playing,
      failed,
      loop,
      speed,
      hasFast: playlist?.tracks.some((t) => t.fast) ?? false,
      audio,
      play,
      toggle,
      seekBy,
      setLoop,
      setSpeed,
      open: setView,
      finish,
      close,
    }),
    [playlist, index, track, playing, failed, loop, speed, play, toggle, seekBy, setLoop, setSpeed, finish, close],
  );

  return (
    <Context.Provider value={value}>
      {children}
      {/* Always here, whatever else is showing: taking it off the page would stop it. */}
      <audio ref={audio} preload="metadata" />
      <PlayerBar />
      <PlayerSheet view={view} onView={setView} />
    </Context.Provider>
  );
}
