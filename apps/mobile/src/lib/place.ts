/**
 * Where the reader last was, reading or listening, for Home's "Carry on". One
 * place for the whole app: the newest wins, and hearing all six clears it.
 */

import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { isTalkSlug, type TalkSlug } from "@/content/talk";

const KEY = "pd-place";

export type Place = { slug: TalkSlug; sectionId: string };

let place: Place | null = null;
let touched = false;
const listeners = new Set<() => void>();

function set(next: Place | null) {
  place = next;
  listeners.forEach((l) => l());
}

void AsyncStorage.getItem(KEY)
  .then((raw) => {
    if (!raw || touched) return;
    const p = JSON.parse(raw) as Partial<Place>;
    if (p.slug && isTalkSlug(p.slug) && p.sectionId) set({ slug: p.slug, sectionId: p.sectionId });
  })
  .catch(() => {});

export function savePlace(slug: TalkSlug, audioOrSectionId: string) {
  // The page has no title or preface section, and the closing line is only spoken.
  if (audioOrSectionId === "drop") return;
  const sectionId =
    audioOrSectionId === "title" || audioOrSectionId === "preface" ? "opening" : audioOrSectionId;
  if (place?.slug === slug && place.sectionId === sectionId) return;
  touched = true;
  set({ slug, sectionId });
  AsyncStorage.setItem(KEY, JSON.stringify(place)).catch(() => {});
}

export function clearPlace() {
  touched = true;
  set(null);
  AsyncStorage.removeItem(KEY).catch(() => {});
}

export function usePlace(): Place | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => place,
  );
}
