import { useCallback, useEffect, useRef } from "react";
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent } from "react-native";

import { finishReading, startReading } from "./reads";

/** Three times a normal reading pace, in characters a second. */
const FASTEST = { en: 70, zh: 20 };

/**
 * Counts a reading when the reader gets to the end of the text by hand, and has
 * had the page open long enough to have read it. Flicking to the end doesn't
 * count, and neither does the page following the audio. Going back to the top
 * starts another reading.
 */
export function useReadCounter({
  id,
  locale,
  characters,
  resumed = false,
}: {
  id: string;
  locale: "en" | "zh";
  /** From where this visit starts to the end. */
  characters: number;
  /** Opened part-way, to carry on: still the same reading. */
  resumed?: boolean;
}) {
  const view = useRef(0);
  const end = useRef(0);
  const offset = useRef(0);
  const enough = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const wait = (characters / FASTEST[locale]) * 1000;

  const check = useCallback(() => {
    const atEnd = end.current > 0 && view.current > 0 && offset.current + view.current >= end.current;
    if (atEnd && enough.current) finishReading(id);
    return atEnd;
  }, [id]);

  const startClock = useCallback(() => {
    enough.current = false;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      enough.current = true;
      check();
    }, wait);
  }, [check, wait]);

  useEffect(() => {
    if (!id) return;
    if (!resumed) startReading(id);
    startClock();
    return () => clearTimeout(timer.current);
  }, [id, resumed, startClock]);

  /** The reader stopped scrolling. */
  const onStop = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const before = offset.current;
      offset.current = e.nativeEvent.contentOffset.y;
      const atEnd = check();
      // A page that fits on the screen has no top to go back to.
      if (!atEnd && offset.current <= 40 && before > 40) {
        startReading(id);
        startClock();
      }
    },
    [check, id, startClock],
  );
  const onViewLayout = useCallback((e: LayoutChangeEvent) => {
    view.current = e.nativeEvent.layout.height;
  }, []);
  /** On whatever comes straight after the text. */
  const onEndLayout = useCallback((e: LayoutChangeEvent) => {
    end.current = e.nativeEvent.layout.y;
  }, []);

  return { onStop, onViewLayout, onEndLayout };
}
