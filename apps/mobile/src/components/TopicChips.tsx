import { Link, type Href } from "expo-router";
import { Pressable, StyleSheet, View } from "react-native";

import { topicLabel } from "@/content/topics";
import { useLocale, useZhConvert } from "@/i18n/LocaleContext";
import { useTheme } from "@/theme/ThemeContext";

import { Txt } from "./Txt";

/** Categories or tags. Tap one for the suttas that share it. */
export function TopicChips({ topics }: { topics: string[] }) {
  const { palette } = useTheme();
  const { locale } = useLocale();
  const { toDisplay } = useZhConvert();
  return (
    <View style={styles.chips}>
      {topics.map((topic) => (
        <Link key={topic} href={`/topic/${encodeURIComponent(topic)}` as Href} asChild>
          <Pressable
            accessibilityRole="link"
            style={StyleSheet.flatten([styles.chip, { borderColor: `${palette.ink}40` }])}
          >
            <Txt size={17}>{toDisplay(topicLabel(locale, topic))}</Txt>
          </Pressable>
        </Link>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  chip: {
    minHeight: 44,
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: 16,
  },
});
