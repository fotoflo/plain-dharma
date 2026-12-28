import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Txt } from "@/components/Txt";
import { useTheme } from "@/theme/ThemeContext";

/** Who answers on the Ask tab. For testing: only the account that sees the tab can pick. */
export type Engine = "puku" | "claude";

const KEY = "pd-ask-engine";
const ENGINES: { id: Engine; name: string }[] = [
  { id: "puku", name: "Puku" },
  { id: "claude", name: "Claude on my Mac" },
];

export function useEngine(): [Engine, (e: Engine) => void] {
  const [engine, setEngine] = useState<Engine>("puku");
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        if (saved === "claude") setEngine(saved);
      })
      .catch(() => {});
  }, []);
  return [
    engine,
    (e) => {
      setEngine(e);
      AsyncStorage.setItem(KEY, e).catch(() => {});
    },
  ];
}

export function EngineSwitch({ engine, onPick }: { engine: Engine; onPick: (e: Engine) => void }) {
  const { palette } = useTheme();
  return (
    <View style={styles.block}>
      <Txt size={15} dim={0.75}>
        Next question goes to
      </Txt>
      <View accessibilityRole="radiogroup" style={styles.row}>
        {ENGINES.map(({ id, name }) => {
          const on = id === engine;
          return (
            <Pressable
              key={id}
              onPress={() => onPick(id)}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              style={[styles.pill, { borderColor: on ? palette.accent : palette.divider }]}
            >
              <Txt size={17} accent={on} dim={on ? undefined : 0.75}>
                {name}
              </Txt>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: { marginTop: 18, gap: 8 },
  row: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  pill: { minHeight: 48, justifyContent: "center", paddingHorizontal: 18, borderRadius: 24, borderWidth: 1.5 },
});
