import { View } from "react-native";

import { useStrings } from "@/i18n/strings";
import { formatTime, useReminder } from "@/lib/reminder";

import { ReminderSheet } from "./ReminderSheet";
import { SheetRow, useSheet } from "./Sheet";

/** Says when the daily reminder comes, and opens the sheet that sets it. */
export function ReminderRow() {
  const s = useStrings().app;
  const sheet = useSheet<"reminder">();
  const { time } = useReminder();
  return (
    <View style={{ marginTop: 12 }}>
      <SheetRow
        icon="notifications-outline"
        label={s.dailyReminder}
        value={time ? formatTime(time) : s.off}
        onPress={() => sheet.open("reminder")}
        last
      />
      <ReminderSheet sheet={sheet} />
    </View>
  );
}
