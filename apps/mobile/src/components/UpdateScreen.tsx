import * as Updates from "expo-updates";
import { useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useStrings } from "@/i18n/strings";
import { useUpdateOffer } from "@/lib/update";
import { useTheme } from "@/theme/ThemeContext";

import { DecorativeBackground } from "./DecorativeBackground";
import { SolidButton } from "./Sheet";
import { Txt } from "./Txt";

/** Covers the app when an update has been downloaded. "Later" leaves it for the next fresh start. */
export function UpdateScreen() {
  const { offered, later } = useUpdateOffer();
  return offered ? <Offer later={later} /> : null;
}

function Offer({ later }: { later: () => void }) {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const s = useStrings().app;
  const [state, setState] = useState<"asking" | "restarting" | "failed">("asking");

  return (
    <View
      style={[StyleSheet.absoluteFill, { backgroundColor: palette.bg }]}
      accessibilityViewIsModal
      onAccessibilityEscape={later}
    >
      <DecorativeBackground />
      <ScrollView
        contentContainerStyle={[
          styles.page,
          { paddingTop: insets.top + 24, paddingBottom: insets.bottom + 24 },
        ]}
      >
        <Txt
          size={34}
          bold
          accessibilityRole="header"
          maxFontSizeMultiplier={2.2} // more would break "update" in two
          style={styles.center}
        >
          {s.updateReady}
        </Txt>
        <Txt size={19} leading={1.4} dim={0.8} style={[styles.center, styles.note]}>
          {state === "failed" ? s.updateFailed : s.updateNote}
        </Txt>
        {state === "restarting" ? (
          <ActivityIndicator color={palette.accent} style={styles.busy} />
        ) : (
          <>
            {state === "asking" ? (
              <SolidButton
                label={s.updateNow}
                onPress={() => {
                  setState("restarting");
                  Updates.reloadAsync().catch(() => setState("failed"));
                }}
              />
            ) : null}
            <Pressable onPress={later} accessibilityRole="button" style={styles.later}>
              <Txt accent>{state === "failed" ? s.close : s.updateLater}</Txt>
            </Pressable>
          </>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 32 },
  center: { textAlign: "center" },
  note: { marginTop: 10, marginBottom: 28 },
  busy: { minHeight: 54 },
  later: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 8 },
});
