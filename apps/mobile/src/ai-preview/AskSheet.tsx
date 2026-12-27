import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from "react-native";

import { Sheet } from "@/components/Sheet";
import { Txt } from "@/components/Txt";
import type { ContentSection } from "@/content/markdown";
import { getTalkHeader, type TalkSlug } from "@/content/talk";
import { sectionToRuns } from "@/marginalia/sectionRuns";
import { useTheme } from "@/theme/ThemeContext";
import { FONTS } from "@/theme/tokens";

import { sampleAnswers, sampleReply, type Answer } from "./sampleAnswers";

export type Passage = {
  sectionId: string;
  /** The whole paragraph, as the page shows it. */
  quote: string;
  /** How far down its section it starts, 0 to 1. */
  fraction: number;
};

/** Finds the paragraph that holds a run of the talk's words. */
export function findPassage(sections: ContentSection[], fragment: string): Passage | null {
  for (const section of sections) {
    const { plainText } = sectionToRuns(section.markdown);
    const at = plainText.indexOf(fragment);
    if (at < 0) continue;
    const before = plainText.lastIndexOf("\n\n", at);
    const start = before < 0 ? 0 : before + 2;
    const end = plainText.indexOf("\n\n", at);
    return {
      sectionId: section.id,
      quote: plainText.slice(start, end < 0 ? undefined : end),
      fraction: start / plainText.length,
    };
  }
  return null;
}

/** Ask a question, and get a short answer with the passages it rests on. */
export function AskSheet({
  visible,
  slug,
  onClose,
  onPassage,
}: {
  visible: boolean;
  slug: TalkSlug;
  onClose: () => void;
  /** Close, and show the paragraph with these words. */
  onPassage: (fragment: string) => void;
}) {
  const { palette } = useTheme();
  const router = useRouter();
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [waiting, setWaiting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const ask = (question: string) => {
    setAnswer(sampleReply(slug, question));
    setWaiting(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setWaiting(false), 1200);
  };
  const line = { borderColor: palette.sheetLine };

  return (
    <Sheet
      visible={visible}
      label="Ask about this talk"
      onClose={onClose}
      onClosed={() => setAnswer(null)}
      scroll
    >
      {answer ? (
        <>
          <Pressable onPress={() => setAnswer(null)} accessibilityRole="button" style={styles.back}>
            <Ionicons name="arrow-back" size={20} color={palette.link} />
            <Txt accent>Questions</Txt>
          </Pressable>
          <Txt size={24} leading={1.2} bold accessibilityRole="header">
            {answer.question}
          </Txt>
          {waiting ? (
            <View style={styles.waiting}>
              <ActivityIndicator color={palette.accent} />
              <Txt dim={0.8}>Reading the talk…</Txt>
            </View>
          ) : (
            <View accessibilityLiveRegion="polite">
              <Txt size={19} leading={1.45} style={styles.answer}>
                {answer.answer}
              </Txt>
              {answer.passages.length > 0 ? (
                <Txt size={15} dim={0.75}>
                  From the talk
                </Txt>
              ) : null}
              {answer.passages.map((p) => (
                <Pressable
                  key={p.find}
                  onPress={() => onPassage(p.find)}
                  accessibilityRole="button"
                  style={[styles.row, line]}
                >
                  <Txt leading={1.35} style={styles.fill}>
                    {p.quote}
                  </Txt>
                  <Ionicons name="chevron-forward" size={20} color={palette.link} />
                </Pressable>
              ))}
              {answer.readNext ? (
                <>
                  <Txt size={15} dim={0.75}>
                    Read next
                  </Txt>
                  <Pressable
                    onPress={() => {
                      onClose();
                      router.push(`/${answer.readNext}` as Href);
                    }}
                    accessibilityRole="link"
                    style={[styles.row, line]}
                  >
                    <View style={styles.fill}>
                      <Txt>{getTalkHeader("en", answer.readNext).title}</Txt>
                      <Txt size={16} dim={0.75}>
                        {getTalkHeader("en", answer.readNext).subtitle}
                      </Txt>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={palette.link} />
                  </Pressable>
                </>
              ) : null}
              <Txt size={15} leading={1.35} dim={0.75} style={styles.note}>
                AI can get this wrong.
                {answer.passages.length > 0 ? " The passages are the talk's own words." : null}
              </Txt>
            </View>
          )}
        </>
      ) : (
        <>
          <Txt size={26} bold accessibilityRole="header">
            Ask about this talk
          </Txt>
          <Txt size={17} leading={1.35} dim={0.8} style={styles.lead}>
            AI answers from the text and shows you where.
          </Txt>
          {sampleAnswers(slug).map((a) => (
            <Pressable
              key={a.question}
              onPress={() => ask(a.question)}
              accessibilityRole="button"
              style={[styles.row, line]}
            >
              <Txt size={19} style={styles.fill}>
                {a.question}
              </Txt>
              <Ionicons name="chevron-forward" size={20} color={palette.link} />
            </Pressable>
          ))}
        </>
      )}
      <AskField onAsk={ask} />
      <Txt size={15} leading={1.35} dim={0.75} style={styles.privacy}>
        Your question goes to Claude, an AI made by Anthropic.
      </Txt>
    </Sheet>
  );
}

function AskField({ onAsk }: { onAsk: (question: string) => void }) {
  const { palette } = useTheme();
  const [text, setText] = useState("");
  const send = () => {
    const q = text.trim();
    if (!q) return;
    setText("");
    onAsk(q);
  };
  return (
    <View style={[styles.field, { borderColor: palette.sheetLine, backgroundColor: palette.bg }]}>
      <TextInput
        value={text}
        onChangeText={setText}
        onSubmitEditing={send}
        placeholder="Ask your own question"
        placeholderTextColor={`${palette.ink}99`}
        returnKeyType="send"
        maxLength={300}
        style={[styles.input, { color: palette.ink }]}
      />
      <Pressable
        onPress={send}
        disabled={!text.trim()}
        accessibilityRole="button"
        accessibilityLabel="Send"
        style={[styles.send, { opacity: text.trim() ? 1 : 0.5 }]}
      >
        <Ionicons name="arrow-up-circle" size={34} color={palette.link} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  back: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 48 },
  lead: { marginTop: 4, marginBottom: 6 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    minHeight: 58,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  waiting: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 96 },
  answer: { marginTop: 10, marginBottom: 18 },
  note: { marginTop: 14 },
  field: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 27,
    minHeight: 54,
    paddingLeft: 20,
    marginTop: 18,
  },
  input: { flex: 1, minHeight: 52, fontFamily: FONTS.serif, fontSize: 18 },
  send: { width: 52, height: 52, alignItems: "center", justifyContent: "center" },
  privacy: { marginTop: 10, marginBottom: 6 },
});
