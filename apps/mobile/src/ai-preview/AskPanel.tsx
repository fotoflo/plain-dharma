import { Ionicons } from "@expo/vector-icons";
import { useRouter, type Href } from "expo-router";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Pressable,
  StyleSheet,
  TextInput,
  View,
  type ScrollView,
} from "react-native";

import { SolidButton } from "@/components/Sheet";
import { Txt } from "@/components/Txt";
import { getTalkHeader } from "@/content/talk";
import { mayOfferMoney } from "@/lib/purchases";
import { useTheme } from "@/theme/ThemeContext";
import { FONTS, type Palette } from "@/theme/tokens";

import type { Answer, AnswerPassage, Trouble, Turn } from "./ask";
import { SupporterCard } from "./SupporterCard";

type Exchange = {
  question: string;
  /** Null while the answer is on its way. */
  reply: Answer | Trouble | null;
};

/**
 * Ask a question, get a short answer with the passages it rests on, and carry on from there.
 * The conversation is kept only while this is open. It must sit directly in its ScrollView.
 */
export function AskPanel({
  title,
  lead,
  reading,
  questions,
  ask,
  from,
  note,
  page = false,
  scroller,
  top = 0,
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
  ask: (question: string, earlier: Turn[], signal: AbortSignal) => Promise<Answer | Trouble>;
  /** Heads the passages. */
  from: string;
  /** What the passages are, after "AI can get this wrong." */
  note: string;
  /** On a tab, not in a sheet. */
  page?: boolean;
  /** The ScrollView it is in, to bring a new question to the top. */
  scroller: RefObject<ScrollView | null>;
  /** Room to leave above that question. */
  top?: number;
  /** Goes at the end. */
  extra?: ReactNode;
  onPassage: (p: AnswerPassage) => void;
  /** Called before opening another talk. */
  onLeave?: () => void;
}) {
  const { palette } = useTheme();
  const [talk, setTalk] = useState<Exchange[]>([]);
  /** "Keep asking" was tapped under this many questions. */
  const [kept, setKept] = useState(0);
  const asking = useRef<AbortController | null>(null);
  const scrolled = useRef("");
  useEffect(() => () => asking.current?.abort(), []);
  const waiting = talk.at(-1)?.reply === null;
  const replies = talk.flatMap((t) => t.reply ?? []);

  /** `before` is the conversation this question follows. */
  const send = async (question: string, before: Exchange[]) => {
    Keyboard.dismiss();
    asking.current?.abort();
    const mine = new AbortController();
    asking.current = mine;
    setTalk([...before, { question, reply: null }]);
    const earlier = before.map(({ question: q, reply }) => ({
      question: q,
      answer: reply && "answer" in reply ? reply.answer : "",
    }));
    const reply = await ask(question, earlier, mine.signal);
    if (!mine.signal.aborted) setTalk([...before, { question, reply }]);
  };
  const leave = () => {
    asking.current?.abort();
    setTalk([]);
    setKept(0);
    scroller.current?.scrollTo({ y: 0, animated: false });
  };

  return (
    <>
      {talk.length > 0 ? (
        <Pressable
          onPress={leave}
          accessibilityRole="button"
          accessibilityLabel="Questions"
          style={styles.back}
        >
          <Ionicons name="arrow-back" size={20} color={palette.link} />
          <Txt accent>Questions</Txt>
        </Pressable>
      ) : (
        <>
          <Txt size={page ? 34 : 26} leading={1.2} bold accessibilityRole="header">
            {title}
          </Txt>
          <Txt size={17} leading={1.35} dim={0.8} style={styles.lead}>
            {lead}
          </Txt>
          {questions.map((q) => (
            <Row key={q} page={page} label={q} onPress={() => void send(q, [])}>
              <Txt size={19}>{q}</Txt>
            </Row>
          ))}
        </>
      )}
      {talk.map(({ question, reply }, i) => {
        const last = i === talk.length - 1;
        return (
          <View
            key={i}
            // When the question is sent, and again when its answer arrives, but not for the card.
            onLayout={
              last
                ? (e) => {
                    const step = `${i} ${reply === null}`;
                    if (step === scrolled.current) return;
                    scrolled.current = step;
                    const y = i === 0 ? 0 : e.nativeEvent.layout.y - top;
                    scroller.current?.scrollTo({ y, animated: true });
                  }
                : undefined
            }
            style={i > 0 && [styles.next, { borderColor: line(palette, page) }]}
          >
            <Txt size={24} leading={1.2} bold accessibilityRole="header">
              {question}
            </Txt>
            {reply === null ? (
              <View style={styles.waiting}>
                <ActivityIndicator color={palette.accent} />
                <Txt dim={0.8}>{reading}</Txt>
              </View>
            ) : (
              <Reply
                reply={reply}
                from={from}
                note={note}
                page={page}
                onRetry={last ? () => void send(question, talk.slice(0, i)) : undefined}
                onPassage={onPassage}
                onLeave={onLeave}
              />
            )}
            {last && reply?.offer && kept !== talk.length && mayOfferMoney(replies) ? (
              <SupporterCard
                replies={replies}
                stopped={"trouble" in reply}
                background={page ? palette.sheet : palette.bg}
                onKeepAsking={() => setKept(talk.length)}
                onSupporter={() =>
                  "trouble" in reply ? void send(question, talk.slice(0, i)) : setKept(talk.length)
                }
              />
            ) : null}
          </View>
        );
      })}
      <AskField
        placeholder={talk.length > 0 ? "Ask a follow-up" : "Ask your own question"}
        waiting={waiting}
        onAsk={(q) => void send(q, talk)}
        background={page ? palette.sheet : palette.bg}
      />
      {extra}
    </>
  );
}

const line = (palette: Palette, page: boolean) => (page ? palette.divider : palette.sheetLine);

function Row({
  page,
  label,
  link = false,
  onPress,
  children,
}: {
  page: boolean;
  label?: string;
  link?: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  const { palette } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={link ? "link" : "button"}
      accessibilityLabel={label}
      style={[styles.row, { borderColor: line(palette, page) }]}
    >
      <View style={styles.fill}>{children}</View>
      <Ionicons name="chevron-forward" size={20} color={palette.link} />
    </Pressable>
  );
}

function Reply({
  reply,
  from,
  note,
  page,
  onRetry,
  onPassage,
  onLeave,
}: {
  reply: Answer | Trouble;
  from: string;
  note: string;
  page: boolean;
  onRetry?: () => void;
  onPassage: (p: AnswerPassage) => void;
  onLeave?: () => void;
}) {
  const router = useRouter();
  if ("trouble" in reply) {
    return (
      <View accessibilityLiveRegion="polite">
        <Txt size={19} leading={1.45} style={styles.answer}>
          {reply.trouble}
        </Txt>
        <Txt size={16} leading={1.4} dim={0.8} style={styles.help}>
          If you’re in danger or thinking of hurting yourself, call your local emergency number or a
          crisis line now. findahelpline.com lists them by country.
        </Txt>
        {reply.retry && onRetry ? <SolidButton label="Try again" onPress={onRetry} /> : null}
      </View>
    );
  }
  const { readNext } = reply;
  return (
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
        <Row key={p.find} page={page} onPress={() => onPassage(p)}>
          <Txt leading={1.35}>{p.quote}</Txt>
          {p.source ? (
            <Txt size={15} accent style={styles.source}>
              {p.source}
            </Txt>
          ) : null}
        </Row>
      ))}
      {readNext ? (
        <>
          <Txt size={15} dim={0.75}>
            Read next
          </Txt>
          <Row
            page={page}
            link
            onPress={() => {
              onLeave?.();
              router.push(`/${readNext}` as Href);
            }}
          >
            <Txt>{getTalkHeader("en", readNext).title}</Txt>
            <Txt size={16} dim={0.75}>
              {getTalkHeader("en", readNext).subtitle}
            </Txt>
          </Row>
        </>
      ) : null}
      {/* Not under a reply without an answer: it may be telling someone to get help. */}
      {reply.answered ? (
        <Txt size={15} leading={1.35} dim={0.75} style={styles.note}>
          AI can get this wrong. {note}
        </Txt>
      ) : null}
    </View>
  );
}

function AskField({
  placeholder,
  waiting,
  onAsk,
  background,
}: {
  placeholder: string;
  /** For an answer. The next question can be typed, but not sent. */
  waiting: boolean;
  onAsk: (question: string) => void;
  background: string;
}) {
  const { palette } = useTheme();
  const [text, setText] = useState("");
  const ready = !!text.trim() && !waiting;
  const send = (typed: string) => {
    const q = typed.trim();
    if (!q || waiting) return;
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
        placeholder={placeholder}
        placeholderTextColor={`${palette.ink}99`}
        returnKeyType="send"
        maxLength={300}
        style={[styles.input, { color: palette.ink }]}
      />
      <Pressable
        onPress={() => send(text)}
        disabled={!ready}
        accessibilityRole="button"
        accessibilityLabel="Send"
        style={[styles.send, { opacity: ready ? 1 : 0.5 }]}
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
  next: { marginTop: 22, paddingTop: 18, borderTopWidth: StyleSheet.hairlineWidth },
});
