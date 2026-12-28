import { DateTimePicker } from "@expo/ui/community/datetime-picker";
import { useState } from "react";
import { Linking, Pressable, StyleSheet } from "react-native";

import { useStrings } from "@/i18n/strings";
import {
  atTime,
  formatTime,
  turnOffReminder,
  turnOnReminder,
  useReminder,
  type ReminderTime,
} from "@/lib/reminder";
import { useTheme } from "@/theme/ThemeContext";

import { Sheet, SolidButton, type useSheet } from "./Sheet";
import { Txt } from "./Txt";

const MORNING: ReminderTime = { hour: 8, minute: 0 };

/** Picks the time for the daily reading. Only its button asks for permission. */
export function ReminderSheet({ sheet }: { sheet: ReturnType<typeof useSheet<"reminder">> }) {
  const s = useStrings().app;
  return (
    <Sheet
      visible={sheet.visible}
      label={s.dailyReminder}
      onClose={sheet.close}
      onClosed={sheet.onClosed}
      scroll
    >
      {sheet.name ? <Body close={sheet.close} /> : null}
    </Sheet>
  );
}

function Body({ close }: { close: () => void }) {
  const { theme, palette } = useTheme();
  const s = useStrings().app;
  const { time, blocked } = useReminder();
  const [picked, setPicked] = useState<ReminderTime>(time ?? MORNING);

  return (
    <>
      <Txt size={22} bold accessibilityRole="header">
        {blocked ? s.dailyReminder : s.reminderQuestion}
      </Txt>
      <Txt size={17} leading={1.35} dim={0.8} style={styles.note}>
        {blocked ? s.reminderBlocked : s.reminderNote}
      </Txt>
      {blocked ? (
        <SolidButton label={s.openSettings} onPress={() => void Linking.openSettings()} />
      ) : (
        <>
          <DateTimePicker
            mode="time"
            display="spinner"
            presentation="inline"
            value={atTime(picked)}
            onValueChange={(_, d) => setPicked({ hour: d.getHours(), minute: d.getMinutes() })}
            themeVariant={theme}
            accentColor={palette.accentStrong}
          />
          <SolidButton
            label={s.remindAt.replace("{time}", formatTime(picked))}
            onPress={() => {
              void turnOnReminder(picked).then((on) => {
                if (on) close();
              });
            }}
          />
          {time ? (
            <Pressable
              onPress={() => {
                turnOffReminder();
                close();
              }}
              accessibilityRole="button"
              style={styles.off}
            >
              <Txt accent>{s.reminderTurnOff}</Txt>
            </Pressable>
          ) : null}
        </>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  note: { marginTop: 4, marginBottom: 12 },
  off: { minHeight: 48, alignItems: "center", justifyContent: "center", marginTop: 4 },
});
