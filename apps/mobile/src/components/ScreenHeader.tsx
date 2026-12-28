import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useStrings } from "@/i18n/strings";
import { useTheme } from "@/theme/ThemeContext";

import { Txt } from "./Txt";

/** Height of the bar below the status bar. */
export const HEADER_HEIGHT = 52;

/**
 * The bar at the top of a talk: back on the left, one "•••" menu on the right.
 * Back is a real pop, so the screen slides away (see BackLink).
 */
export function ScreenHeader({
  back,
  backTo = "/",
  onMenu,
}: {
  /** Where back goes, in words. Leave out on a tab. */
  back?: string;
  /** Used when there is no screen to pop to, e.g. a cold deep link. */
  backTo?: Href;
  onMenu?: () => void;
}) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const s = useStrings().app;
  return (
    <View style={[styles.bar, { paddingTop: insets.top, borderColor: palette.divider }]}>
      {back ? (
        <Pressable
          onPress={() => (router.canGoBack() ? router.back() : router.replace(backTo))}
          accessibilityRole="button"
          accessibilityLabel={back}
          style={styles.back}
        >
          <Ionicons name="arrow-back" size={20} color={palette.link} />
          <Txt accent numberOfLines={1} style={styles.label}>
            {back}
          </Txt>
        </Pressable>
      ) : (
        <View style={styles.back} />
      )}
      {onMenu ? (
        <Pressable
          onPress={onMenu}
          accessibilityRole="button"
          accessibilityLabel={s.menu}
          style={styles.menu}
        >
          <Ionicons name="ellipsis-horizontal" size={24} color={palette.link} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingLeft: 20,
    paddingRight: 12,
  },
  back: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10, minHeight: HEADER_HEIGHT },
  label: { flexShrink: 1 },
  menu: { width: 52, height: HEADER_HEIGHT, alignItems: "center", justifyContent: "center" },
});
