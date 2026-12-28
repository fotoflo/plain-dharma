/**
 * The app's bottom sheet, and the rows that go in one.
 *
 * iOS can't present one Modal (or the share sheet) while another is still going
 * away, so a row that leads to one uses `closeThen`, which waits for the sheet
 * to be gone. A row that swaps one sheet for another just calls `open`: the
 * Modal stays up and its content changes.
 */

import { Ionicons } from "@expo/vector-icons";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
  type RefObject,
} from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useStrings } from "@/i18n/strings";
import { useTheme } from "@/theme/ThemeContext";

import { Txt } from "./Txt";

export type IconName = ComponentProps<typeof Ionicons>["name"];

const FADE_MS = 300;

export function useSheet<T extends string>() {
  // `name` outlives `visible`, so the content stays drawn while it fades out.
  const [state, setState] = useState<{ name: T | null; visible: boolean }>({
    name: null,
    visible: false,
  });
  const after = useRef<(() => void) | null>(null);

  const open = useCallback((name: T) => {
    after.current = null;
    setState({ name, visible: true });
  }, []);
  const close = useCallback(() => setState((s) => ({ ...s, visible: false })), []);
  const closeThen = useCallback((next: () => void) => {
    after.current = next;
    setState((s) => ({ ...s, visible: false }));
  }, []);
  const onClosed = useCallback(() => {
    const next = after.current;
    after.current = null;
    next?.();
  }, []);

  return { name: state.name, visible: state.visible, open, close, closeThen, onClosed };
}

export function Sheet({
  visible,
  label,
  onClose,
  onClosed,
  scroll = false,
  children,
}: {
  visible: boolean;
  /** What a screen reader calls it. */
  label: string;
  onClose: () => void;
  /** The sheet has finished going away. */
  onClosed?: () => void;
  /** Let the whole sheet scroll when it is taller than the screen. A ref can move it. */
  scroll?: boolean | RefObject<ScrollView | null>;
  children: ReactNode;
}) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useStrings().app;
  const [rise] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!visible) return;
    rise.setValue(1);
    Animated.timing(rise, { toValue: 0, duration: 240, useNativeDriver: true }).start();
  }, [visible, rise]);

  // Only iOS reports onDismiss.
  const wasVisible = useRef(false);
  useEffect(() => {
    const closed = wasVisible.current && !visible;
    wasVisible.current = visible;
    if (!closed || Platform.OS === "ios") return;
    const t = setTimeout(() => onClosed?.(), FADE_MS);
    return () => clearTimeout(t);
  }, [visible, onClosed]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
      onDismiss={onClosed}
    >
      <KeyboardAvoidingView
        style={styles.fill}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <Pressable
          style={styles.backdrop}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel={s.close}
        />
        <Animated.View
          accessibilityViewIsModal
          accessibilityLabel={label}
          onAccessibilityEscape={onClose}
          style={[
            styles.sheet,
            {
              backgroundColor: palette.sheet,
              paddingBottom: Math.max(insets.bottom, 16),
              transform: [
                { translateY: rise.interpolate({ inputRange: [0, 1], outputRange: [0, 360] }) },
              ],
            },
          ]}
        >
          <View style={[styles.grabber, { backgroundColor: palette.sheetLine }]} />
          {scroll ? (
            <ScrollView
              ref={scroll === true ? undefined : scroll}
              bounces={false}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {children}
            </ScrollView>
          ) : (
            children
          )}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

export function SheetRow({
  icon,
  label,
  value,
  onPress,
  last = false,
}: {
  icon: IconName;
  label: string;
  value?: string;
  onPress: () => void;
  last?: boolean;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={value ? `${label}, ${value}` : label}
      style={[
        styles.row,
        { borderColor: palette.sheetLine, borderBottomWidth: last ? 0 : StyleSheet.hairlineWidth },
      ]}
    >
      <Ionicons name={icon} size={22} color={palette.link} />
      <Txt size={19} style={styles.rowLabel}>
        {label}
      </Txt>
      {value ? (
        <Txt size={16} dim={0.7}>
          {value}
        </Txt>
      ) : null}
    </Pressable>
  );
}

/** The one filled button a screen or sheet may have. */
export function SolidButton({
  label,
  icon,
  onPress,
  bold = false,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  bold?: boolean;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.solid, { backgroundColor: palette.accentStrong }]}
    >
      {icon ? <Ionicons name={icon} size={20} color={palette.onAccent} /> : null}
      <Txt size={20} bold={bold} color={palette.onAccent}>
        {label}
      </Txt>
    </Pressable>
  );
}

/** A thin bar filled to `value` (0 to 1). */
export function ProgressLine({ value }: { value: number }) {
  const { palette } = useTheme();
  return (
    <View style={[styles.track, { backgroundColor: palette.sheetLine }]}>
      <View
        style={{
          height: 4,
          borderRadius: 2,
          width: `${Math.max(0, Math.min(1, value)) * 100}%`,
          backgroundColor: palette.accent,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1, justifyContent: "flex-end" },
  backdrop: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(6,10,20,0.55)",
  },
  sheet: {
    maxHeight: "92%",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingTop: 10,
    paddingHorizontal: 24,
  },
  grabber: { width: 36, height: 4, borderRadius: 2, alignSelf: "center", marginBottom: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 16, minHeight: 54 },
  rowLabel: { flex: 1 },
  solid: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    minHeight: 54,
    borderRadius: 27,
    paddingHorizontal: 24,
  },
  track: { height: 4, borderRadius: 2, overflow: "hidden" },
});
