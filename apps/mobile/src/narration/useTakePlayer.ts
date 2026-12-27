/**
 * Plays ranges of recorded files one after another: one take, or the whole talk
 * from the chosen takes. Neighbouring takes from the same file run straight on
 * without a seek, so an unbroken reading sounds unbroken.
 */

import type { Take } from "@plain-dharma/content/narration";
import { createAudioPlayer, type AudioPlayer } from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";

import { endRecordingSession } from "@/audio/recording-session";

const TICK_MS = 50;
const LOAD_TIMEOUT_MS = 5000;
/** Breath between files, where the talk moves to a new section or a retake. */
const GAP_MS = 350;

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function useTakePlayer(uriOf: (file: string) => string) {
  const player = useRef<AudioPlayer | null>(null);
  const run = useRef(0);
  const [playing, setPlaying] = useState<Take | null>(null);
  const [error, setError] = useState(false);

  const stop = useCallback(() => {
    run.current += 1;
    player.current?.pause();
    setPlaying(null);
  }, []);

  const play = useCallback(
    async (takes: Take[]) => {
      const mine = ++run.current;
      const live = () => run.current === mine;
      setError(false);
      try {
        await endRecordingSession(); // speaker, not earpiece
        // keepAudioSessionActive: see recording-session.ts.
        const p = (player.current ??= createAudioPlayer(null, { keepAudioSessionActive: true }));
        let prev: Take | null = null;
        for (const take of takes) {
          if (!live()) return;
          const runsOn: boolean =
            prev?.file === take.file && Math.abs(take.startMs - prev.endMs) < 2;
          if (!runsOn) {
            p.pause();
            if (prev) await wait(GAP_MS);
            if (!live()) return;
            if (prev?.file !== take.file) {
              p.replace({ uri: uriOf(take.file) });
              const since = Date.now();
              do {
                await wait(TICK_MS);
                if (!live()) return;
                if (Date.now() - since > LOAD_TIMEOUT_MS) throw new Error("load timeout");
              } while (!p.isLoaded);
            }
            await p.seekTo(take.startMs / 1000, 0, 0);
            if (!live()) return;
            p.play();
          }
          setPlaying(take);
          // Wall-clock limit too, so a stalled player can't hang the screen.
          const until = Date.now() + (take.endMs - take.startMs) + 4000;
          while (p.currentTime * 1000 < take.endMs - TICK_MS / 2 && Date.now() < until) {
            if (p.duration > 0 && p.currentTime >= p.duration - 0.05) break;
            await wait(TICK_MS);
            if (!live()) return;
          }
          prev = take;
        }
        stop();
      } catch {
        if (live()) {
          stop();
          setError(true);
        }
      }
    },
    [stop, uriOf],
  );

  useEffect(
    () => () => {
      run.current += 1;
      player.current?.remove();
      player.current = null;
    },
    [],
  );

  return { playing, error, play, stop };
}
