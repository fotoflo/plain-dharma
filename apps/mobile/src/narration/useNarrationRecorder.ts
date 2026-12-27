/**
 * Continuous recording, with a new file at every section break.
 *
 * The narrator reads and taps; `next()` only writes down the time, so the mic
 * never stops inside a section. At a section break the file is closed and a new
 * one opened, which is where a reader pauses anyway. Short files also mean a
 * crash can cost one section at most, because an .m4a that was never closed
 * can't be opened.
 *
 * `back()` works the same way: inside a section it only writes down the time,
 * and going back over a section break opens another file for that section. A
 * reading that was already finished is kept as an older take.
 *
 * iPhone records Apple Lossless; Android records 256 kbit/s AAC, the best that
 * expo-audio offers there.
 */

import type { Mark, NarrationParagraph } from "@plain-dharma/content/narration";
import {
  AudioQuality,
  IOSOutputFormat,
  useAudioRecorder,
  type AudioRecorder,
  type RecordingOptions,
} from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Platform } from "react-native";

import { beginRecordingSession, endRecordingSession } from "@/audio/recording-session";

import { discardRecording } from "./store";

export const RECORDING_OPTIONS: RecordingOptions = {
  directory: "document",
  isMeteringEnabled: true,
  extension: ".m4a",
  sampleRate: 44100,
  numberOfChannels: 1,
  bitRate: 256000,
  ios: {
    outputFormat: IOSOutputFormat.APPLELOSSLESS,
    audioQuality: AudioQuality.MAX,
    bitDepthHint: 16,
  },
  android: { outputFormat: "mpeg4", audioEncoder: "aac" },
  web: {},
};

/** One paragraph to read, with the section whose file it belongs in. */
export type Line = { sectionId: string; paragraph: NarrationParagraph };

export type RecorderPhase = "idle" | "countdown" | "recording" | "switching" | "saving";

export type FinishedFile = { uri: string; durationMs: number; marks: Mark[] };

const POLL_MS = 150;

function nowMs(r: AudioRecorder): number {
  return Platform.OS === "ios" ? r.currentTime * 1000 : r.getStatus().durationMillis;
}

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** A Bluetooth headset's mic is phone-call quality. Use the phone's own. */
async function avoidBluetoothMic(r: AudioRecorder): Promise<void> {
  try {
    const current = await r.getCurrentInput();
    if (!/bluetooth/i.test(String(current?.type))) return;
    const own = r.getAvailableInputs().find((i) => /built-?in/i.test(`${i.type} ${i.uid} ${i.name}`));
    if (own) r.setInput(own.uid);
  } catch {
    // Not worth stopping a recording over.
  }
}

/** Open the mic and leave the recorder ready to roll. */
export async function openMic(r: AudioRecorder): Promise<void> {
  await beginRecordingSession();
  await r.prepareToRecordAsync(RECORDING_OPTIONS);
  await avoidBluetoothMic(r);
}

export function useNarrationRecorder({
  onFile,
  onDone,
}: {
  /** A section's file is closed. Called once per file, in order. */
  onFile: (file: FinishedFile) => void;
  /** Recording has ended. `interrupted`: a call, or the app left the screen. */
  onDone: (interrupted: boolean) => void;
}) {
  const recorder = useAudioRecorder(RECORDING_OPTIONS);
  const [phase, setPhaseState] = useState<RecorderPhase>("idle");
  const [count, setCount] = useState(3);
  const [index, setIndex] = useState(0);
  const [level, setLevel] = useState(-160);

  const phaseRef = useRef<RecorderPhase>("idle");
  const lines = useRef<Line[]>([]);
  const at = useRef(0);
  const startMs = useRef(0);
  const marks = useRef<Mark[]>([]);
  const run = useRef(0);
  const cb = useRef({ onFile, onDone });
  useEffect(() => {
    cb.current = { onFile, onDone };
  });

  const setPhase = (p: RecorderPhase) => {
    phaseRef.current = p;
    setPhaseState(p);
  };

  /** Stop the mic and hand over the file, or drop it if nothing was finished. */
  const closeFile = useCallback(async () => {
    const durationMs = nowMs(recorder);
    const done = marks.current;
    marks.current = [];
    await recorder.stop();
    const uri = recorder.uri;
    if (uri && done.length > 0) cb.current.onFile({ uri, durationMs, marks: done });
    else discardRecording(uri);
  }, [recorder]);

  const end = useCallback(
    async (interrupted: boolean) => {
      run.current += 1;
      setPhase("saving");
      try {
        await closeFile();
      } finally {
        await endRecordingSession().catch(() => {});
        setPhase("idle");
        cb.current.onDone(interrupted);
      }
    },
    [closeFile],
  );

  const roll = () => {
    recorder.record();
    startMs.current = 0;
    setPhase("recording");
  };

  /** Count down from three, then record these lines in order, from `from` on. */
  const start = async (todo: Line[], from = 0) => {
    if (phaseRef.current !== "idle" || todo.length === 0) return;
    const mine = ++run.current;
    lines.current = todo;
    at.current = from;
    marks.current = [];
    setIndex(from);
    setCount(3);
    setPhase("countdown");
    try {
      const ready = openMic(recorder);
      ready.catch(() => {}); // awaited below; don't also report it as unhandled
      for (let n = 3; n > 0; n--) {
        setCount(n);
        await wait(1000);
        if (run.current !== mine) return;
      }
      await ready;
      if (run.current !== mine) return;
      roll();
    } catch (err) {
      if (run.current === mine) {
        setPhase("idle");
        await endRecordingSession().catch(() => {});
      }
      throw err;
    }
  };

  /** Go to another line, still rolling; over a section break, in a new file. */
  const moveTo = async (target: number, now: number) => {
    if (lines.current[target].sectionId === lines.current[at.current].sectionId) {
      startMs.current = now;
      at.current = target;
      setIndex(target);
      return;
    }
    const mine = run.current;
    setPhase("switching");
    try {
      await closeFile();
      if (run.current !== mine) return;
      await recorder.prepareToRecordAsync(RECORDING_OPTIONS);
      if (run.current !== mine) return;
      at.current = target;
      setIndex(target);
      roll();
    } catch {
      await endRecordingSession().catch(() => {});
      setPhase("idle");
      cb.current.onDone(true);
    }
  };

  /** This paragraph is read. Carry on with the next, or finish. */
  const next = async () => {
    if (phaseRef.current !== "recording") return;
    const now = nowMs(recorder);
    const { paragraph } = lines.current[at.current];
    marks.current.push({ paragraph, startMs: startMs.current, endMs: now });
    if (at.current + 1 >= lines.current.length) return end(false);
    return moveTo(at.current + 1, now);
  };

  /** Read the paragraph before this one again, and carry on from there. */
  const back = async () => {
    if (phaseRef.current !== "recording" || at.current === 0) return;
    return moveTo(at.current - 1, nowMs(recorder));
  };

  /** Stumbled: this paragraph starts again from here, still rolling. */
  const again = () => {
    if (phaseRef.current === "recording") startMs.current = nowMs(recorder);
  };

  /** Stop. Paragraphs already read are kept; the one under way is not. */
  const stop = async () => {
    if (phaseRef.current === "recording") return end(false);
    if (phaseRef.current === "countdown") {
      run.current += 1;
      setPhase("idle");
      await endRecordingSession().catch(() => {});
      cb.current.onDone(false);
    }
  };

  // The meter, and the watch for a recording that stopped under us: on a phone
  // call expo-audio pauses the recorder, and may later resume it by itself.
  useEffect(() => {
    if (phase !== "recording") return;
    const timer = setInterval(() => {
      const s = recorder.getStatus();
      if (phaseRef.current !== "recording") return;
      if (!s.isRecording) void end(true);
      else setLevel(s.metering ?? -160);
    }, POLL_MS);
    const sub = AppState.addEventListener("change", (state) => {
      if (state === "background" && phaseRef.current === "recording") void end(true);
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [phase, recorder, end]);

  // Leaving the screen mid-recording must still give the session back.
  useEffect(
    () => () => {
      run.current += 1;
      if (phaseRef.current !== "idle") void endRecordingSession().catch(() => {});
    },
    [],
  );

  return { recorder, phase, count, index, level, start, next, back, again, stop };
}
