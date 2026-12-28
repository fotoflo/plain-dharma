import type { Locale, SuttaSlug } from "@/content";

/** One recording: a section of one of the six talks. */
export type Track = {
  slug: SuttaSlug;
  /** The section's id on the talk's own page. */
  id: string;
  title: string;
  file: string;
  seconds: number;
  /** The quicker reading. Only English has one. */
  fast?: { file: string; seconds: number };
};

/** All six talks, in order. Whichever one a reader starts from, the rest follow. */
export type Playlist = { locale: Locale; tracks: Track[] };

export function minutesOf({ tracks }: Playlist, slug?: SuttaSlug): number {
  const seconds = tracks.reduce((n, t) => (slug && t.slug !== slug ? n : n + t.seconds), 0);
  return Math.max(1, Math.round(seconds / 60));
}

export const formatTime = (seconds: number) => {
  const s = Math.floor(seconds);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
