import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet, View } from "react-native";

import { useAudio } from "@/audio/AudioProvider";
import { Txt } from "@/components/Txt";
import { useStrings } from "@/i18n/strings";
import { useTheme } from "@/theme/ThemeContext";

import { usePlayer, useTrackNames } from "./PlayerSheet";

/** What's playing, at the foot of the screen. Tap it for the player. */
export function PlayerBar({ bottomInset = 0 }: { bottomInset?: number }) {
  const { palette } = useTheme();
  const { isPlaying, togglePlay } = useAudio();
  const { openPlayer } = usePlayer();
  const names = useTrackNames();
  const s = useStrings().audio;
  if (!names) return null;
  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: palette.sheet,
          borderColor: palette.divider,
          paddingBottom: 6 + bottomInset,
        },
      ]}
    >
      <Pressable
        onPress={() => openPlayer()}
        accessibilityRole="button"
        accessibilityLabel={`${names.track}, ${names.talk}. ${s.openAudioPlayer}`}
        style={styles.names}
      >
        <Txt numberOfLines={1}>{names.track}</Txt>
        <Txt size={15} dim={0.75} numberOfLines={1}>
          {names.talk}
        </Txt>
      </Pressable>
      <Pressable
        onPress={togglePlay}
        accessibilityRole="button"
        accessibilityLabel={isPlaying ? s.pause : s.play}
        style={styles.toggle}
      >
        <Ionicons name={isPlaying ? "pause" : "play"} size={26} color={palette.link} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
    paddingLeft: 24,
    paddingRight: 12,
  },
  names: { flex: 1, minHeight: 52, justifyContent: "center" },
  toggle: { width: 52, height: 52, alignItems: "center", justifyContent: "center" },
});
