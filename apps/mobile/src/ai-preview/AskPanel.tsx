import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, TextInput, View } from "react-native";

import { SolidButton } from "@/components/Sheet";
import { Txt } from "@/components/Txt";
import { getTalkHeader } from "@/content/talk";
import { useTheme } from "@/theme/ThemeContext";
import { FONTS } from "@/theme/tokens";

import type { Answer, AnswerPassage, Trouble } from "./ask";

/** Ask a question, and get a short answer with the passages it rests on. */
export function AskPanel({
  title,
  lead,
  reading,
  questions,
  ask,
  from,
  note,
  page = false,
  privacy = "Your question goes to Puku, an AI service.",
  extra,
  onPassage,
  onLeave,
}: {
  title: string;
  lead: string;
  /** Shown while the answer is on its way. */
  reading: string;
  /** Ones to tap. */
  questions: string[];
  ask: (question: string, signal: AbortSignal) => Promise<Answer | Trouble>;
  /** Heads the passages. */
  from: string;
  /** What the passages are, after "AI can get this wrong." */
  note: string;
  /** On a tab, not in a sheet. */
  page?: boolean;
  /** Says who gets the question. */
  privacy?: string;
  /** Goes at the end. */
  extra?: ReactNode;
  onPassage: (p: AnswerPassage) => void;
  /** Called before opening another talk. */
  onLeave?: () => void;
}) {
  const { palette } = useTheme();
  const router = useRouter();
  const [question, setQuestion] = useState<string | null>(null);
  // Null while the answer is on its way.
  const [reply, setReply] = useState<Answer | Trouble | null>(null);
  const asking = useRef<AbortController | null>(null);
  useEffect(() => () => asking.current?.abort(), []);

  const send = async (q: string) => {
    asking.current?.abort();
    const mine = new AbortController();
    asking.current = mine;
    setQuestion(q);
    setReply(null);
    const r = await ask(q, mine.signal);
    if (!mine.signal.aborted) setReply(r);
  };
  const leave = () => {
    asking.current?.abort();
    setQuestion(null);
  };
  const line = { borderColor: page ? palette.divider : palette.sheetLine };

  return (
    <>
      {question !== null ? (
        <>
          <Pressable
            onPress={leave}
            accessibilityRole="button"
            accessibilityLabel="Questions"
            style={styles.back}
          >
            <Ionicons name="arrow-back" size={20} color={palette.link} />
            <Txt accent>Questions</Txt>
          </Pressable>
          <Txt size={24} leading={1.2} bold accessibilityRole="header">
            {question}
          </Txt>
          {reply === null ? (
            <View style={styles.waiting}>
              <ActivityIndicator color={palette.accent} />
              <Txt dim={0.8}>{reading}</Txt>
            </View>
          ) : "trouble" in reply ? (
            <View accessibilityLiveRegion="polite">
              <Txt size={19} leading={1.45} style={styles.answer}>
                {reply.trouble}
              </Txt>
              <Txt size={16} leading={1.4} dim={0.8} style={styles.help}>
                If you’re in danger or thinking of hurting yourself, call your local emergency
                number or a crisis line now. findahelpline.com lists them by country.
              </Txt>
              {reply.retry ? (
                <SolidButton label="Try again" onPress={() => void send(question)} />
              ) : null}
            </View>
          ) : (
            <View accessibilityLiveRegion="polite">
              <Txt size={19} leading={1.45} selectable style={styles.answer}>
                {reply.answer}
              </Txt>
              {reply.passages.length > 0 ? (
                <Txt size={15} dim={0.75}>
                  {from}
                </Txt>
              ) : null}
              {reply.passages.map((p) => (
                <Pressable
                  key={p.find}
                  onPress={() => onPassage(p)}
                  accessibilityRole={p.link ? "link" : "button"}
                  style={[styles.row, line]}
                >
                  <View style={styles.fill}>
                    <Txt leading={1.35}>{p.quote}</Txt>
                    {p.source ? (
                      <Txt size={15} accent style={styles.source}>
                        {p.source}
                      </Txt>
                    ) : null}
                  </View>
                  <Ionicons
                    name={p.link ? "open-outline" : "chevron-forward"}
                    size={20}
                    color={palette.link}
                  />
                </Pressable>
              ))}
              {reply.readNext ? (
                <>
                  <Txt size={15} dim={0.75}>
                    Read next
                  </Txt>
                  <Pressable
                    onPress={() => {
                      onLeave?.();
                      router.push(`/${reply.readNext}` as Href);
                    }}
                    accessibilityRole="link"
                    style={[styles.row, line]}
                  >
                    <View style={styles.fill}>
                      <Txt>{getTalkHeader("en", reply.readNext).title}</Txt>
                      <Txt size={16} dim={0.75}>
                        {getTalkHeader("en", reply.readNext).subtitle}
                      </Txt>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={palette.link} />
                  </Pressable>
                </>
              ) : null}
              {/* Not under a reply without an answer: it may be telling someone to get help. */}
              {reply.answered ? (
                <Txt size={15} leading={1.35} dim={0.75} style={styles.note}>
                  AI can get this wrong. {note}
                </Txt>
              ) : null}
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
          {questions.map((q) => (
            <Pressable
              key={q}
              onPress={() => void send(q)}
              accessibilityRole="button"
              accessibilityLabel={q}
              style={[styles.row, line]}
            >
              <Txt size={19} style={styles.fill}>
                {q}
              </Txt>
              <Ionicons name="chevron-forward" size={20} color={palette.link} />
            </Pressable>
          ))}
        </>
      )}
      <AskField onAsk={(q) => void send(q)} background={page ? palette.sheet : palette.bg} />
      <Txt size={15} leading={1.35} dim={0.75} style={styles.privacy}>
        {privacy}
      </Txt>
      {extra}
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
  const send = (typed: string) => {
    const q = typed.trim();
    if (!q) return;
    setText("");
    onAsk(q);
  };
  return (
    <View style={[styles.field, { borderColor: palette.sheetLine, backgroundColor: background }]}>
      <TextInput
        value={text}
        onChangeText={setText}
        // `text` can be a few letters behind fast typing.
        onSubmitEditing={(e) => send(e.nativeEvent.text)}
        placeholder="Ask your own question"
        placeholderTextColor={`${palette.ink}99`}
        returnKeyType="send"
        maxLength={300}
        style={[styles.input, { color: palette.ink }]}
      />
      <Pressable
        onPress={() => send(text)}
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
  help: { marginBottom: 18 },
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
