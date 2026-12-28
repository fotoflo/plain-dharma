import { StyleSheet, View, type LayoutChangeEvent } from "react-native";

import type { Topics } from "@/content/topics";

import { TimesRead } from "./TimesRead";
import { TopicChips } from "./TopicChips";

/** Straight after a sutta's text: how often it has been read, and its topics. */
export function SuttaEnd({
  id,
  topics,
  onLayout,
}: {
  id: string;
  topics?: Topics;
  onLayout: (e: LayoutChangeEvent) => void;
}) {
  return (
    <View onLayout={onLayout} style={styles.end}>
      <TimesRead id={id} />
      {topics ? <TopicChips topics={[topics.category, ...topics.tags]} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({ end: { gap: 14, marginTop: 20 } });
