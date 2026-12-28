/**
 * The bar over selected text: Highlight, Note, Copy, Share, Ask. The web's is in
 * src/components/marginalia/Marginalia.tsx.
 *
 * It measures itself, so it stays on the screen however large the reader's text is, and
 * wraps onto a second row when five actions don't fit on one.
 */

import { Ionicons } from "@expo/vector-icons";
import { useState, type ComponentProps } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import { Txt } from "@/components/Txt";
import { useTheme } from "@/theme/ThemeContext";
import { DEFAULT_HIGHLIGHT_COLOR, HIGHLIGHT_COLORS } from "./colors";
import { MARGINALIA_STRINGS as t } from "./strings";

/** Between the bar and the edges of the screen. */
const EDGE = 8;
/** Between the bar and the selection: iOS draws its round handles here. */
const HANDLE_GAP = 20;

type Rect = { x: number; y: number; width: number; height: number };

export function SelectionToolbar({
  selection,
  top,
  bottom,
  onHighlight,
  onNote,
  onCopy,
  onShare,
  onAsk,
}: {
  /** The selected text, in window coordinates. */
  selection: Rect;
  /** The bar stays between these two, also in window coordinates. */
  top: number;
  bottom: number;
  onHighlight: () => void;
  onNote: () => void;
  onCopy: () => void;
  onShare: () => void;
  onAsk: () => void;
}) {
  const { theme, palette } = useTheme();
  const screen = useWindowDimensions();
  const [size, setSize] = useState<{ width: number; height: number } | null>(null);

  const place = () => {
    if (!size) return { left: EDGE, top, opacity: 0 };
    const centered = selection.x + selection.width / 2 - size.width / 2;
    const left = Math.max(EDGE, Math.min(centered, screen.width - size.width - EDGE));
    const above = selection.y - HANDLE_GAP - size.height;
    const below = selection.y + selection.height + HANDLE_GAP;
    if (above >= top + EDGE) return { left, top: above };
    // A selection that fills the screen leaves room only over its last lines.
    return { left, top: Math.min(below, bottom - size.height - EDGE) };
  };

  return (
    <View
      onLayout={(e) => {
        const { width, height } = e.nativeEvent.layout;
        setSize({ width, height });
      }}
      style={[
        styles.bar,
        { maxWidth: screen.width - EDGE * 2 },
        { backgroundColor: palette.bg, borderColor: palette.divider },
        place(),
      ]}
    >
      <Action label={t.highlight} onPress={onHighlight}>
        <View
          style={[
            styles.dot,
            { backgroundColor: HIGHLIGHT_COLORS[DEFAULT_HIGHLIGHT_COLOR][theme].swatch },
          ]}
        />
      </Action>
      <Action label={t.note} icon="pencil-outline" onPress={onNote} />
      <Action label={t.copy} icon="copy-outline" onPress={onCopy} />
      <Action label={t.share} icon="share-outline" onPress={onShare} />
      <Action label={t.ask} icon="chatbubble-ellipses-outline" onPress={onAsk} />
    </View>
  );
}

function Action({
  label,
  icon,
  onPress,
  children,
}: {
  label: string;
  icon?: ComponentProps<typeof Ionicons>["name"];
  onPress: () => void;
  children?: React.ReactNode;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={styles.action}
    >
      {icon ? <Ionicons name={icon} size={17} color={palette.ink} /> : children}
      <Txt size={14} numberOfLines={1} maxFontSizeMultiplier={2}>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: "absolute",
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    paddingHorizontal: 6,
    borderRadius: 22,
    borderWidth: 1,
    zIndex: 40,
    shadowColor: "#000",
    shadowOpacity: 0.18,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
    elevation: 6,
  },
  action: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 44,
    paddingHorizontal: 7,
  },
  dot: { width: 14, height: 14, borderRadius: 7 },
});
