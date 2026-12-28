import { Ionicons } from "@expo/vector-icons";
import { useRef, useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DecorativeBackground } from "@/components/DecorativeBackground";
import { ScreenHeader } from "@/components/ScreenHeader";
import { ProgressLine, Sheet, SheetRow, SolidButton, useSheet } from "@/components/Sheet";
import { SuttaEnd } from "@/components/SuttaEnd";
import { TextSettings } from "@/components/TextSettings";
import { Txt } from "@/components/Txt";
import { useReadCounter } from "@/lib/useReadCounter";
import { Toast } from "@/marginalia/Toast";
import { useReadingPrefs } from "@/theme/ReadingPrefsContext";
import { useTheme } from "@/theme/ThemeContext";
import { BASE_FONT_SIZE, CONTRAST_BG, CONTRAST_INK, readerFonts } from "@/theme/tokens";

import type { Draft, DraftPassage } from "./sampleDrafts";

const AMOUNTS = [1, 5, 15, 30];

/** One AI draft: tap a passage to check it, and at the end, help pay for a review. */
export function DraftReader({ draft }: { draft: Draft }) {
  const { theme, palette } = useTheme();
  const { scale, contrast, font } = useReadingPrefs();
  const insets = useSafeAreaInsets();
  const sheet = useSheet<"menu" | "check">();
  const [picked, setPicked] = useState<number | null>(null);
  // The menu's last row flips this, to show the label after a review.
  const [reviewed, setReviewed] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const reading = useReadCounter({
    id: draft.id,
    locale: "en",
    characters: draft.passages.reduce((n, p) => n + p.en.length, 0),
  });

  const say = (message: string) => {
    setToast(message);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), 2600);
  };

  const ink = CONTRAST_INK[theme][contrast];
  const size = BASE_FONT_SIZE * scale;
  const passage = picked === null ? null : draft.passages[picked];

  return (
    <View style={{ flex: 1, backgroundColor: CONTRAST_BG[theme][contrast] ?? palette.bg }}>
      <DecorativeBackground />
      <ScreenHeader back="Find a sutta" backTo="/read" onMenu={() => sheet.open("menu")} />
      <ScrollView
        onLayout={reading.onViewLayout}
        onScrollEndDrag={reading.onStop}
        onMomentumScrollEnd={reading.onStop}
        contentContainerStyle={{
          paddingTop: 22,
          paddingHorizontal: 24,
          paddingBottom: insets.bottom + 48,
        }}
      >
        <Txt size={17} accent>
          {draft.paliName} · {draft.reference}
        </Txt>
        <Txt size={36} leading={1.12} bold accessibilityRole="header" style={styles.title}>
          {draft.title}
        </Txt>

        {reviewed ? (
          <View style={styles.checked}>
            <Ionicons name="checkmark-circle" size={20} color={palette.link} />
            <Txt size={17} bold>
              Checked by a Pali reader
            </Txt>
          </View>
        ) : (
          <Txt size={17} leading={1.4} style={styles.label}>
            <Txt size={17} bold>
              AI draft, not reviewed.
            </Txt>{" "}
            Tap any passage to check it against the original.
          </Txt>
        )}

        {draft.passages.length === 0 ? (
          <Txt leading={1.45}>
            The sample has no text for this one. Open The Gift Nobody Took instead.
          </Txt>
        ) : null}
        {draft.passages.map((p, i) => (
          <Pressable
            key={i}
            onPress={() => {
              setPicked(i);
              sheet.open("check");
            }}
            accessibilityRole="button"
            accessibilityHint="Shows the older English and the Pali"
            style={styles.passage}
          >
            <Txt
              color={sheet.visible && sheet.name === "check" && picked === i ? palette.link : ink}
              style={{
                fontFamily: readerFonts(font, "en").body,
                fontSize: size,
                lineHeight: size * 1.7,
              }}
            >
              {p.en}
            </Txt>
          </Pressable>
        ))}

        <SuttaEnd id={draft.id} topics={draft} onLayout={reading.onEndLayout} />

        {draft.passages.length > 0 && !reviewed ? (
          <FundReview
            raised={draft.raised}
            goal={draft.goal}
            onGive={() => say("Sample only. Nothing was charged.")}
          />
        ) : null}
      </ScrollView>

      <Sheet
        visible={sheet.visible}
        label={sheet.name === "check" ? "Check this passage" : "Menu"}
        onClose={sheet.close}
        onClosed={sheet.onClosed}
        scroll
      >
        {sheet.name === "check" && passage ? (
          <Check
            passage={passage}
            reviewed={reviewed}
            onReport={() => sheet.closeThen(() => say("Thanks. It goes on the review list."))}
          />
        ) : (
          <>
            <SheetRow
              icon="checkmark-circle-outline"
              label={reviewed ? "Sample: show as a draft" : "Sample: show as reviewed"}
              onPress={() => {
                setReviewed(!reviewed);
                sheet.close();
              }}
              last
            />
            <TextSettings />
          </>
        )}
      </Sheet>
      <Toast message={toast} />
    </View>
  );
}

/** The passage in our English, the older English and the Pali. */
function Check({
  passage,
  reviewed,
  onReport,
}: {
  passage: DraftPassage;
  reviewed: boolean;
  onReport: () => void;
}) {
  const { palette } = useTheme();
  const texts = [
    { label: reviewed ? "Plain English" : "Plain English, by AI", text: passage.en },
    { label: "Older English, by Bhikkhu Sujato", text: passage.sujato },
    { label: "Pali", text: passage.pali, pali: true },
  ];
  return (
    <>
      <Txt size={24} bold accessibilityRole="header">
        Check this passage
      </Txt>
      {texts.map((t) => (
        <View key={t.label} style={[styles.text, { borderColor: palette.sheetLine }]}>
          <Txt size={15} accent>
            {t.label}
          </Txt>
          <Txt
            leading={1.4}
            italic={t.pali}
            accessibilityLanguage={t.pali ? "pi" : undefined}
            style={styles.textBody}
          >
            {t.text}
          </Txt>
        </View>
      ))}
      <Pressable onPress={onReport} accessibilityRole="button" style={styles.report}>
        <Ionicons name="flag-outline" size={20} color={palette.link} />
        <Txt accent>Something&apos;s wrong here</Txt>
      </Pressable>
    </>
  );
}

/** What readers have given towards a person checking this one sutta. */
function FundReview({
  raised,
  goal,
  onGive,
}: {
  raised: number;
  goal: number;
  onGive: () => void;
}) {
  const { palette } = useTheme();
  const [amount, setAmount] = useState(5);
  const [given, setGiven] = useState(0);
  const total = Math.min(goal, raised + given);
  const full = total >= goal;

  return (
    <View style={[styles.fund, { backgroundColor: palette.sheet }]}>
      <Txt size={24} leading={1.2} bold accessibilityRole="header">
        Help fund a human review
      </Txt>
      <Txt size={17} leading={1.4} dim={0.85} style={styles.fundLead}>
        A person who reads Pali checks every line. Then the label at the top changes to “Checked by
        a Pali reader”.
      </Txt>
      <ProgressLine value={total / goal} />
      <Txt size={16} dim={0.8} accessibilityLiveRegion="polite" style={styles.raised}>
        {full ? "Paid for. The review comes next." : `$${total} of $${goal} for this sutta`}
      </Txt>
      {full ? null : (
        <>
          <View style={styles.amounts}>
            {AMOUNTS.map((n) => {
              const on = n === amount;
              return (
                <Pressable
                  key={n}
                  onPress={() => setAmount(n)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  style={[
                    styles.amount,
                    { borderColor: on ? palette.accent : palette.sheetLine },
                    on && { backgroundColor: `${palette.accent}22` },
                  ]}
                >
                  <Txt size={19}>${n}</Txt>
                </Pressable>
              );
            })}
          </View>
          <SolidButton
            label={`Give $${amount}`}
            onPress={() => {
              setGiven(given + amount);
              onGive();
            }}
          />
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  title: { marginTop: 2, marginBottom: 10 },
  label: { marginBottom: 18 },
  checked: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 18 },
  passage: { marginBottom: 18 },
  text: { paddingVertical: 12, borderBottomWidth: StyleSheet.hairlineWidth },
  textBody: { marginTop: 2 },
  report: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 54, marginTop: 4 },
  fund: { borderRadius: 16, padding: 20, marginTop: 24 },
  fundLead: { marginTop: 6, marginBottom: 18 },
  raised: { marginTop: 8 },
  amounts: { flexDirection: "row", gap: 10, marginTop: 16, marginBottom: 14 },
  amount: {
    flex: 1,
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
