import { Ionicons } from "@expo/vector-icons";
import { Pressable, StyleSheet } from "react-native";

import { useStrings } from "@/i18n/strings";
import { useTheme } from "@/theme/ThemeContext";

import { Txt } from "./Txt";

/** Right after a talk's text, so nobody has to find the menu. */
export function AskTalk({ onPress }: { onPress: () => void }) {
  const { palette } = useTheme();
  const label = useStrings().app.askTalk;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.button, { borderColor: palette.accent }]}
    >
      <Ionicons name="chatbubble-ellipses-outline" size={20} color={palette.link} />
      <Txt accent>{label}</Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 52,
    borderWidth: 1,
    borderRadius: 26,
    paddingHorizontal: 20,
    marginTop: 24,
  },
});
