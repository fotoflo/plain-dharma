import { Ionicons } from "@expo/vector-icons";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { Txt } from "@/components/Txt";
import { SITE_ORIGIN } from "@/lib/site";
import { useTheme } from "@/theme/ThemeContext";

import { DRAFT_STATUS } from "./api";

/** The mark and the standard AI disclosure, on every draft. */
export function Disclosure({ compact = false }: { compact?: boolean }) {
  const { palette } = useTheme();
  return (
    <View style={[styles.box, { borderColor: palette.accent }]} accessibilityRole="summary">
      <View style={styles.row}>
        <Ionicons name="sparkles-outline" size={18} color={palette.accent} />
        <Txt size={16} bold accent>
          {DRAFT_STATUS}
        </Txt>
      </View>
      {compact ? null : (
        <Txt size={16} leading={1.4} style={styles.text}>
          An AI wrote this from the Pāli. No person has checked it yet, so it can be wrong.{" "}
          <Txt
            size={16}
            accent
            onPress={() => void Linking.openURL(`${SITE_ORIGIN}/how-it-was-made`)}
            accessibilityRole="link"
          >
            How these were made
          </Txt>
        </Txt>
      )}
    </View>
  );
}

export function PressText({ onPress, children }: { onPress: () => void; children: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={8}>
      <Txt size={17} accent>
        {children}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 6, marginTop: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 8 },
  text: { marginTop: 2 },
});
