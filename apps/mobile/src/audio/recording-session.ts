/**
 * Hands the phone's one audio session back and forth between the talk player
 * (react-native-track-player) and the recorder (expo-audio).
 *
 * iOS gives an app a single session with a single category. Recording needs
 * "playAndRecord"; left in place afterwards it can send the talks to the
 * earpiece. So: pause the player before recording, put the session back to
 * plain playback after, and never deactivate it, because the player remembers
 * whether it is active and would not turn it back on. The player also sets its
 * own category each time it starts, which covers us a second time.
 */

import { setAudioModeAsync } from "expo-audio";
import TrackPlayer from "react-native-track-player";

let recording = false;

/** True from just before the mic opens until the session is handed back. */
export function isRecordingSession(): boolean {
  return recording;
}

export async function beginRecordingSession(): Promise<void> {
  recording = true;
  // Rejects when nobody has pressed Listen yet: there is no player to pause.
  await TrackPlayer.pause().catch(() => {});
  await setAudioModeAsync({
    allowsRecording: true,
    playsInSilentMode: true,
    interruptionMode: "doNotMix",
    shouldPlayInBackground: false,
    shouldRouteThroughEarpiece: false,
  });
}

/** Back to the loudspeaker. Safe to call when no recording was made. */
export async function endRecordingSession(): Promise<void> {
  try {
    await setAudioModeAsync({
      allowsRecording: false,
      playsInSilentMode: true,
      interruptionMode: "doNotMix",
      shouldPlayInBackground: false,
      shouldRouteThroughEarpiece: false,
    });
  } finally {
    recording = false;
  }
}
