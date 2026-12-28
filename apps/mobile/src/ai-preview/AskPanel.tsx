import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from "react-native";

import { Txt } from "@/components/Txt";
import { getTalkHeader } from "@/content/talk";
import { useTheme } from "@/theme/ThemeContext";
import { FONTS } from "@/theme/tokens";

import type { Answer, AnswerPassage } from "./sampleAnswers";

/** Ask a question, and get a short answer with the passages it rests on. */
export function AskPanel({
  title,
  lead,
  reading,
  samples,
  noAnswer,
  page = false,
  onPassage,
  onLeave,
}: {
  title: string;
  lead: string;
  /** Shown while the answer is on its way. */
  reading: string;
  samples: Answer[];
  /** The whole answer to a question the text doesn't cover. */
  noAnswer: string;
  /** On a tab, not in a sheet. */
  page?: boolean;
  onPassage: (p: AnswerPassage) => void;
  /** Called before opening another talk. */
  onLeave?: () => void;
}) {
  const { palette } = useTheme();
  const router = useRouter();
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [waiting, setWaiting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const ask = (question: string) => {
    // The sample has no model behind it, so a typed question gets the plain "no answer".
    const known = samples.find((a) => a.question.toLowerCase() === question.toLowerCase());
    setAnswer(known ?? { question, answer: noAnswer, passages: [] });
    setWaiting(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setWaiting(false), 1200);
  };
  const line = { borderColor: page ? palette.divider : palette.sheetLine };

  return (
    <>
      {answer ? (
        <>
          <Pressable
            onPress={() => setAnswer(null)}
            accessibilityRole="button"
            accessibilityLabel="Questions"
            style={styles.back}
          >
            <Ionicons name="arrow-back" size={20} color={palette.link} />
            <Txt accent>Questions</Txt>
          </Pressable>
          <Txt size={24} leading={1.2} bold accessibilityRole="header">
            {answer.question}
          </Txt>
          {waiting ? (
            <View style={styles.waiting}>
              <ActivityIndicator color={palette.accent} />
              <Txt dim={0.8}>{reading}</Txt>
            </View>
          ) : (
            <View accessibilityLiveRegion="polite">
              <Txt size={19} leading={1.45} style={styles.answer}>
                {answer.answer}
              </Txt>
              {answer.passages.length > 0 ? (
                <Txt size={15} dim={0.75}>
                  {page ? "From the talks" : "From the talk"}
                </Txt>
              ) : null}
              {answer.passages.map((p) => (
                <Pressable
                  key={p.find}
                  onPress={() => onPassage(p)}
                  accessibilityRole="button"
                  style={[styles.row, line]}
                >
                  <View style={styles.fill}>
                    <Txt leading={1.35}>{p.quote}</Txt>
                    {p.talk ? (
                      <Txt size={15} accent style={styles.source}>
                        {getTalkHeader("en", p.talk).title}
                      </Txt>
                    ) : null}
                  </View>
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
                      onLeave?.();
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
                {answer.passages.length > 0
                  ? ` The passages are the ${page ? "talks'" : "talk's"} own words.`
                  : null}
              </Txt>
            </View>
          )}
        </>
      ) : (
        <>
          <Txt size={page ? 34 : 26} leading={1.2} bold accessibilityRole="header">
            {title}
          </Txt>
          <Txt size={17} leading={1.35} dim={0.8} style={styles.lead}>
            {lead}
          </Txt>
          {samples.map((a) => (
            <Pressable
              key={a.question}
              onPress={() => ask(a.question)}
              accessibilityRole="button"
              accessibilityLabel={a.question}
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
      <AskField onAsk={ask} background={page ? palette.sheet : palette.bg} />
      <Txt size={15} leading={1.35} dim={0.75} style={styles.privacy}>
        Your question goes to Claude, an AI made by Anthropic.
      </Txt>
    </>
  );
}

function AskField({
  onAsk,
  background,
}: {
  onAsk: (question: string) => void;
  background: string;
}) {
  const { palette } = useTheme();
  const [text, setText] = useState("");
  const send = () => {
    const q = text.trim();
    if (!q) return;
    setText("");
    onAsk(q);
  };
  return (
    <View style={[styles.field, { borderColor: palette.sheetLine, backgroundColor: background }]}>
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
  source: { marginTop: 4 },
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
