import { Ionicons } from "@expo/vector-icons";
import { Linking, Pressable, StyleSheet, View } from "react-native";

import { Txt } from "@/components/Txt";
import { SITE_ORIGIN } from "@/lib/site";
import { useTheme } from "@/theme/ThemeContext";

import { DRAFT_STATUS, type DraftCredits } from "./api";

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

const NONE = "No one yet";

/** Read by, Edited by and Approved by: each stays empty until somebody has really done it. */
export function Credits({ credits }: { credits: DraftCredits }) {
  const rows: [string, string, boolean][] = [
    [
      "Read by",
      credits.readBy > 0 ? `${credits.readBy} ${credits.readBy === 1 ? "person" : "people"}` : NONE,
      credits.readBy > 0,
    ],
    ["Edited by", credits.editedBy.length > 0 ? credits.editedBy.join(", ") : NONE, credits.editedBy.length > 0],
    ["Approved by", credits.approvedBy ?? NONE, !!credits.approvedBy],
  ];
  return (
    <View style={styles.credits} accessibilityLabel="Who has checked this draft">
      {rows.map(([label, value, done]) => (
        <View key={label} style={styles.credit}>
          <Txt size={15} dim={0.7} style={styles.label}>
            {label}
          </Txt>
          <Txt size={15} dim={done ? 1 : 0.5} style={styles.value}>
            {value}
          </Txt>
        </View>
      ))}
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
  credits: { marginTop: 14, gap: 2 },
  credit: { flexDirection: "row", gap: 16 },
  label: { width: 96 },
  value: { flex: 1 },
});
