import { Ionicons } from "@expo/vector-icons";
import { Link, type Href } from "expo-router";
import { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DecorativeBackground } from "@/components/DecorativeBackground";
import { TimesRead } from "@/components/TimesRead";
import { TopicChips } from "@/components/TopicChips";
import { Txt } from "@/components/Txt";
import { CATEGORIES } from "@/content/topics";
import { useTabBarInset } from "@/navigation/TabBar";
import { useTheme } from "@/theme/ThemeContext";
import { FONTS } from "@/theme/tokens";

import { findSuttas } from "./sampleDrafts";

/** The Read tab as a search over every sutta: ours first, then the AI drafts. */
export function FindSutta() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarInset = useTabBarInset();
  const [query, setQuery] = useState("");
  const { ours, drafts } = useMemo(() => findSuttas(query), [query]);

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <DecorativeBackground />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingTop: insets.top + 20,
          paddingBottom: tabBarInset + 24,
          paddingHorizontal: 24,
        }}
      >
        <Txt size={34} leading={1.15} bold accessibilityRole="header">
          Find a sutta
        </Txt>
        <View
          style={[styles.field, { backgroundColor: palette.sheet, borderColor: palette.sheetLine }]}
        >
          <Ionicons name="search" size={20} color={palette.link} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="A name, a number or a problem"
            placeholderTextColor={`${palette.ink}99`}
            autoCorrect={false}
            returnKeyType="search"
            clearButtonMode="while-editing"
            accessibilityLabel="Find a sutta"
            style={[styles.input, { color: palette.ink }]}
          />
        </View>

        {query.trim() ? null : (
          <View style={styles.topics}>
            <TopicChips topics={CATEGORIES} />
          </View>
        )}

        {ours.length > 0 ? <Heading>In plain English</Heading> : null}
        {ours.map((f) => (
          <Result
            key={f.key}
            id={f.key}
            href={`/${f.key}` as Href}
            title={f.title}
            line={f.line}
            reference={f.reference}
          />
        ))}

        {drafts.length > 0 ? <Heading>AI drafts, not reviewed</Heading> : null}
        {drafts.map((d) => (
          <Result
            key={d.id}
            id={d.id}
            href={`/draft/${d.id}` as Href}
            title={d.title}
            line={d.line}
            reference={d.reference}
          />
        ))}

        {ours.length + drafts.length === 0 ? (
          <Txt leading={1.4} style={styles.none}>
            Nothing found for “{query.trim()}”. Try one plain word, like anger or work.
          </Txt>
        ) : null}
      </ScrollView>
    </View>
  );
}

function Heading({ children }: { children: string }) {
  return (
    <Txt size={17} accent accessibilityRole="header" style={styles.heading}>
      {children}
    </Txt>
  );
}

function Result({
  id,
  href,
  title,
  line,
  reference,
}: {
  id: string;
  href: Href;
  title: string;
  line: string;
  reference: string;
}) {
  const { palette } = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        style={StyleSheet.flatten([styles.row, { borderColor: palette.divider }])}
      >
        <View style={styles.fill}>
          <Txt size={20} leading={1.2}>
            {title}
          </Txt>
          <Txt size={16} dim={0.75} style={styles.line}>
            {line}
          </Txt>
          <TimesRead id={id} />
        </View>
        <Txt size={16} dim={0.75}>
          {reference}
        </Txt>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 54,
    borderWidth: 1,
    borderRadius: 27,
    paddingHorizontal: 18,
    marginTop: 14,
  },
  input: { flex: 1, minHeight: 52, fontFamily: FONTS.serif, fontSize: 19 },
  topics: { marginTop: 16 },
  heading: { marginTop: 26, marginBottom: 2 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 72,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  line: { marginTop: 2 },
  none: { marginTop: 28 },
});
