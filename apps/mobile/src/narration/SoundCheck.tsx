/**
 * Four quiet seconds, then five of reading. Advice only: it never blocks.
 *
 * The limits are starting guesses for a phone at a hand's length, not measured
 * ones. Tune them once there are real recordings to compare. `metering` is the
 * average power in dBFS.
 */

import { useAudioRecorder, type AudioRecorder } from "expo-audio";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, Text, View } from "react-native";

import { endRecordingSession } from "@/audio/recording-session";
import { useStrings } from "@/i18n/strings";
import { useTheme } from "@/theme/ThemeContext";
import { FONTS } from "@/theme/tokens";

import { discardRecording } from "./store";
import { Body, Button, KeepAwake, LevelMeter } from "./ui";
import { openMic, RECORDING_OPTIONS } from "./useNarrationRecorder";

const NOISY_DB = -45;
const FAINT_DB = -38;
const LOUD_DB = -6;

type Step = "quiet" | "speak" | "result";
type Result = "good" | "noisy" | "faint" | "loud";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export function SoundCheck({
  line,
  onClose,
  onError,
}: {
  line: string;
  onClose: () => void;
  onError: () => void;
}) {
  const { palette } = useTheme();
  const s = useStrings().narrate;
  const recorder: AudioRecorder = useAudioRecorder(RECORDING_OPTIONS);
  const [step, setStep] = useState<Step>("quiet");
  const [level, setLevel] = useState(-160);
  const [result, setResult] = useState<Result>("good");
  const [round, setRound] = useState(0);
  const errorRef = useRef(onError);
  useEffect(() => {
    errorRef.current = onError;
  });

  const listen = useCallback(
    async (ms: number, live: () => boolean) => {
      const heard: number[] = [];
      for (const until = Date.now() + ms; Date.now() < until && live(); ) {
        await wait(100);
        if (!live()) break;
        const db = recorder.getStatus().metering;
        if (db != null && db > -159) {
          heard.push(db);
          setLevel(db);
        }
      }
      return heard.sort((a, b) => a - b);
    },
    [recorder],
  );

  useEffect(() => {
    let alive = true;
    const live = () => alive;
    let opened = false;
    void (async () => {
      try {
        await openMic(recorder);
        opened = true;
        if (!alive) return;
        recorder.record();
        await wait(600); // skip the click of the tap that got us here
        const quiet = await listen(3400, live);
        if (!alive) return;
        setStep("speak");
        const voice = await listen(6000, live);
        if (!alive) return;
        const room = quiet[Math.floor(quiet.length / 2)] ?? -160;
        // The loud quarter of the readings: speech, without the gaps.
        const speech = voice[Math.floor(voice.length * 0.75)] ?? -160;
        const peak = voice[voice.length - 1] ?? -160;
        setResult(
          peak > LOUD_DB ? "loud" : speech < FAINT_DB ? "faint" : room > NOISY_DB ? "noisy" : "good",
        );
        setStep("result");
      } catch {
        if (alive) errorRef.current();
      } finally {
        if (opened) {
          await recorder.stop().catch(() => {});
          discardRecording(recorder.uri);
        }
        await endRecordingSession().catch(() => {});
      }
    })();
    return () => {
      alive = false;
    };
  }, [recorder, listen, round]);

  const verdict = { good: s.checkGood, noisy: s.checkNoisy, faint: s.checkFaint, loud: s.checkLoud };

  return (
    <View style={styles.wrap}>
      <KeepAwake />
      {step === "result" ? (
        <>
          <Body>{verdict[result]}</Body>
          <Button label={s.done} kind="solid" onPress={onClose} />
          <Button
            label={s.checkAgain}
            onPress={() => {
              setStep("quiet");
              setRound((n) => n + 1);
            }}
          />
        </>
      ) : (
        <>
          <Body>{step === "quiet" ? s.checkQuiet : s.checkSpeak}</Body>
          {step === "speak" ? (
            <Text style={[styles.line, { color: palette.ink, fontFamily: FONTS.serif }]}>{line}</Text>
          ) : null}
          <LevelMeter db={level} />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 18, marginTop: 14 },
  line: { fontSize: 22, lineHeight: 34 },
});
