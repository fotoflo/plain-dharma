import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { useStrings } from "@/i18n/strings";
import { useTimesRead } from "@/lib/reads";
import { useTheme } from "@/theme/ThemeContext";

import { Txt } from "./Txt";

/** "Read twice". Nothing for a sutta that hasn't been read to the end. */
export function TimesRead({ id }: { id: string }) {
  const { palette } = useTheme();
  const s = useStrings().app;
  const n = useTimesRead(id);
  if (n === 0) return null;
  return (
    <View style={styles.line}>
      <Ionicons name="checkmark" size={16} color={palette.link} />
      <Txt size={15} accent>
        {n === 1 ? s.readOnce : n === 2 ? s.readTwice : s.readTimes.replace("{n}", String(n))}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  line: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 4 },
});
