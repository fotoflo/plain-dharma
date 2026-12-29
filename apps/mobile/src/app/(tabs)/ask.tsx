import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { askedEarlier, askSuttas, placeOf, type Answer } from "@/ai-preview/ask";
import { AskPanel } from "@/ai-preview/AskPanel";
import { EngineSwitch, useEngine } from "@/ai-preview/EngineSwitch";
import { useIsOwner } from "@/ai-preview/useIsOwner";
import { DecorativeBackground } from "@/components/DecorativeBackground";
import { useTabBarInset } from "@/navigation/TabBar";
import { useTheme } from "@/theme/ThemeContext";

const QUESTIONS = [
  "Why does wanting things hurt?",
  "If my body isn't me, what am I?",
  "How do I watch my breath?",
];

/** Questions about all the suttas at once. Puku answers, and only the owner can pick Claude. */
export default function AskScreen() {
  const { palette } = useTheme();
  const insets = useSafeAreaInsets();
  const tabBarInset = useTabBarInset();
  const router = useRouter();
  const scroller = useRef<ScrollView>(null);
  const [engine, setEngine] = useEngine();
  const owner = useIsOwner();
  // An answer that came after they left the app.
  const looking = useRef(false);
  const [earlier, setEarlier] = useState<{ question: string; reply: Answer }>();
  useFocusEffect(
    useCallback(() => {
      if (looking.current) return;
      looking.current = true;
      void askedEarlier().then((e) => {
        looking.current = false;
        if (e) setEarlier(e);
      });
    }, []),
  );
  return (
    <View style={{ flex: 1, backgroundColor: palette.bg }}>
      <DecorativeBackground />
      <ScrollView
        ref={scroller}
        automaticallyAdjustKeyboardInsets
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingTop: insets.top + 20,
          paddingBottom: tabBarInset + 24,
          paddingHorizontal: 24,
        }}
      >
        <AskPanel
          key={earlier?.question ?? ""}
          start={earlier}
          page
          title="Ask"
          lead="AI answers from over 4,000 suttas and shows you where."
          reading="Searching the suttas…"
          questions={QUESTIONS}
          ask={(question, earlier, signal) =>
            askSuttas(question, earlier, signal, owner ? engine : undefined)}
          scroller={scroller}
          top={insets.top + 12}
          extra={owner ? <EngineSwitch engine={engine} onPick={setEngine} /> : null}
          from="From the suttas"
          note="The quotes are word for word from the translations."
          onPassage={(p) => {
            const place = placeOf(p);
            if (place) router.push(place);
          }}
        />
      </ScrollView>
    </View>
  );
}
