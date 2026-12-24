/** Small shared pieces for the narration screens. */

import { useKeepAwake } from "expo-keep-awake";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useTheme } from "@/theme/ThemeContext";
import { FONTS } from "@/theme/tokens";

export function Button({
  label,
  onPress,
  kind = "outline",
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  kind?: "solid" | "outline" | "quiet";
  disabled?: boolean;
}) {
  const { palette } = useTheme();
  const solid = kind === "solid";
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      style={[
        styles.btn,
        kind === "quiet" ? styles.quiet : { borderWidth: 1, borderColor: palette.accentStrong },
        solid && { backgroundColor: palette.accentStrong },
        disabled && { opacity: 0.4 },
      ]}
    >
      <Text
        style={{
          color: solid ? palette.onAccent : palette.accent,
          fontFamily: FONTS.serif,
          fontSize: 17,
          textAlign: "center",
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Body({ children, dim = false }: { children: ReactNode; dim?: boolean }) {
  const { palette } = useTheme();
  return (
    <Text
      style={{
        color: palette.ink,
        fontFamily: FONTS.serif,
        fontSize: dim ? 15 : 17,
        lineHeight: dim ? 23 : 27,
        opacity: dim ? 0.75 : 1,
      }}
    >
      {children}
    </Text>
  );
}

/** −60 dB (silence) to 0 dB (as loud as the mic can take). */
export function LevelMeter({ db }: { db: number }) {
  const { palette } = useTheme();
  const pct = Math.max(0, Math.min(1, (db + 60) / 60)) * 100;
  return (
    <View
      style={[styles.meter, { backgroundColor: palette.divider }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      <View style={{ height: 6, width: `${pct}%`, backgroundColor: palette.accent }} />
    </View>
  );
}

/** A long paragraph has no taps in it; the screen must not lock meanwhile. */
export function KeepAwake() {
  useKeepAwake();
  return null;
}

const styles = StyleSheet.create({
  btn: { borderRadius: 8, paddingVertical: 14, paddingHorizontal: 18, minHeight: 48 },
  quiet: { paddingVertical: 12 },
  meter: { height: 6, borderRadius: 3, overflow: "hidden" },
});
