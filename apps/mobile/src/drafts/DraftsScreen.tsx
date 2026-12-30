import { Ionicons } from "@expo/vector-icons";
import { Link, type Href } from "expo-router";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { BackLink } from "@/components/BackLink";
import { DecorativeBackground } from "@/components/DecorativeBackground";
import { Txt } from "@/components/Txt";
import { useTheme } from "@/theme/ThemeContext";
import { FONTS } from "@/theme/tokens";

import { DRAFT_STATUS, draftReference, fetchDraftIndex, type DraftSummary } from "./api";
import { Disclosure } from "./Disclosure";
import { findSuttas } from "./ours";

/** Search the talks a person edited and the AI drafts, with a box to leave the drafts out. */
export function DraftsScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [humanOnly, setHumanOnly] = useState(false);
  // Undefined while it loads, null if it couldn't be had.
  const [index, setIndex] = useState<DraftSummary[] | null | undefined>(undefined);
  const [tries, setTries] = useState(0);

  useEffect(() => {
    let gone = false;
    void fetchDraftIndex().then((i) => {
      if (!gone) setIndex(i);
    });
    return () => {
      gone = true;
    };
  }, [tries]);

  const found = useMemo(
    () => findSuttas(query, humanOnly, index ?? []),
    [query, humanOnly, index],
  );
  const searching = query.trim() !== "";

  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <DecorativeBackground />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingTop: insets.top + 24,
          paddingBottom: insets.bottom + 48,
          paddingHorizontal: 24,
        }}
      >
        <BackLink />
        <Txt size={34} leading={1.15} bold accessibilityRole="header">
          Find a sutta
        </Txt>
        <View style={[styles.field, { backgroundColor: palette.sheet, borderColor: palette.sheetLine }]}>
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
        <Pressable
          onPress={() => setHumanOnly((v) => !v)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: humanOnly }}
          style={styles.check}
        >
          <Ionicons
            name={humanOnly ? "checkbox" : "square-outline"}
            size={24}
            color={palette.accent}
          />
          <Txt size={17}>Human edited translations only</Txt>
        </Pressable>
        {humanOnly ? null : <Disclosure />}

        {found.ours.length > 0 ? <Heading>Translated and checked</Heading> : null}
        {found.ours.map((f) => (
          <Result key={f.key} href={`/${f.key}` as Href} title={f.title} line={f.line} reference={f.reference} />
        ))}

        {humanOnly ? null : index === undefined ? (
          <ActivityIndicator color={palette.accent} style={styles.waiting} />
        ) : index === null ? (
          <Pressable onPress={() => { setIndex(undefined); setTries((n) => n + 1); }} accessibilityRole="button">
            <Txt style={styles.none} accent>
              Couldn’t load the AI drafts. Tap to try again.
            </Txt>
          </Pressable>
        ) : (
          <>
            {found.drafts.length > 0 ? <Heading>{DRAFT_STATUS}</Heading> : null}
            {found.drafts.map((d) => (
              <Result
                key={d.uid}
                href={`/draft/${d.uid}` as Href}
                title={d.title}
                line={d.subtitle}
                reference={draftReference(d.uid)}
              />
            ))}
            {!searching ? (
              <Txt size={16} dim={0.75} leading={1.4} style={styles.none}>
                {index.length.toLocaleString("en")} AI drafts. Type a word to find them.
              </Txt>
            ) : null}
          </>
        )}

        {searching && found.ours.length + found.drafts.length === 0 && index !== undefined ? (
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

function Result({ href, title, line, reference }: { href: Href; title: string; line: string; reference: string }) {
  const { palette } = useTheme();
  return (
    <Link href={href} asChild>
      <Pressable accessibilityRole="link" style={[styles.row, { borderColor: palette.divider }]}>
        <View style={styles.fill}>
          <Txt size={20} leading={1.2}>
            {title}
          </Txt>
          <Txt size={16} dim={0.75} numberOfLines={2} style={styles.line}>
            {line}
          </Txt>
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
  check: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, marginTop: 10 },
  waiting: { marginTop: 32 },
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
