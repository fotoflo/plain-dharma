/** Every paragraph with its takes: play one, pick one, or record another. */

import { Ionicons } from "@expo/vector-icons";
import {
  chosenTake,
  takesFor,
  type NarrationParagraph,
  type NarrationProject,
  type NarrationSection,
  type Take,
} from "@plain-dharma/content/narration";
import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

import { useZhConvert } from "@/i18n/LocaleContext";
import { useStrings } from "@/i18n/strings";
import { useTheme } from "@/theme/ThemeContext";
import { FONTS } from "@/theme/tokens";

import { Button } from "./ui";

export function TakeList({
  project,
  script,
  playing,
  onPlay,
  onStop,
  onChoose,
  onRecord,
}: {
  project: NarrationProject;
  script: NarrationSection[];
  playing: Take | null;
  onPlay: (take: Take) => void;
  onStop: () => void;
  onChoose: (take: Take) => void;
  onRecord: (sectionId: string, paragraph: NarrationParagraph) => void;
}) {
  const { palette } = useTheme();
  const { toDisplay } = useZhConvert();
  const s = useStrings().narrate;
  const [open, setOpen] = useState<string | null>(null);

  return (
    <View>
      {script.map((sec) =>
        sec.paragraphs.map((p) => {
          const chosen = chosenTake(project, p);
          const isOpen = open === p.id;
          return (
            <View key={p.id} style={[styles.row, { borderColor: palette.divider }]}>
              <Pressable
                onPress={() => setOpen(isOpen ? null : p.id)}
                accessibilityRole="button"
                accessibilityState={{ expanded: isOpen }}
                accessibilityLabel={`${toDisplay(p.text)}. ${chosen ? "" : s.notRead}`}
                style={styles.head}
              >
                <View style={styles.mark}>
                  {chosen ? <Ionicons name="checkmark" size={20} color={palette.link} /> : null}
                </View>
                <Text
                  numberOfLines={isOpen ? undefined : 2}
                  style={{
                    flex: 1,
                    color: palette.ink,
                    opacity: chosen ? 1 : 0.72,
                    fontFamily: p.heading ? FONTS.serifBold : FONTS.serif,
                    fontSize: 18,
                    lineHeight: 25,
                  }}
                >
                  {toDisplay(p.text)}
                </Text>
              </Pressable>
              {isOpen ? (
                <View style={styles.takes}>
                  {takesFor(project, p).map((t, i) => {
                    const on = t.id === chosen?.id;
                    const live = t.id === playing?.id;
                    return (
                      <Pressable
                        key={t.id}
                        onPress={() => {
                          if (live) return onStop();
                          onChoose(t);
                          onPlay(t);
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: on }}
                        style={[styles.take, { borderColor: on ? palette.accent : palette.divider }]}
                      >
                        <Ionicons
                          name={live ? "stop" : "play"}
                          size={15}
                          color={on ? palette.accent : palette.ink}
                        />
                        <Text style={{ color: palette.ink, fontWeight: on ? "700" : "400" }}>
                          {s.take.replace("{n}", String(i + 1))} · {((t.endMs - t.startMs) / 1000).toFixed(0)}s
                          {on ? " ✓" : ""}
                        </Text>
                      </Pressable>
                    );
                  })}
                  <Button label={chosen ? s.retake : s.record} onPress={() => onRecord(sec.id, p)} />
                </View>
              ) : null}
            </View>
          );
        }),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { borderBottomWidth: StyleSheet.hairlineWidth },
  head: { flexDirection: "row", gap: 14, paddingVertical: 14, alignItems: "flex-start", minHeight: 48 },
  mark: { width: 22, paddingTop: 2 },
  takes: { gap: 10, paddingLeft: 36, paddingBottom: 16 },
  take: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 14,
    minHeight: 44,
  },
});
