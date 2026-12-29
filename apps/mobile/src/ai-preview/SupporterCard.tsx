import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Linking, Pressable, StyleSheet, View } from "react-native";

import { SolidButton } from "@/components/Sheet";
import { Txt } from "@/components/Txt";
import { buy, loadProducts, restore, supporterPass, type Product } from "@/lib/purchases";
import { SITE_ORIGIN } from "@/lib/site";
import { useTheme } from "@/theme/ThemeContext";

import type { Answer, Trouble } from "./ask";
import { cardShown } from "./support";

const EMAIL = "hello@plaindharma.com";
const FREE = `mailto:${EMAIL}?subject=${encodeURIComponent("Free Supporter")}`;
/** Apple's standard terms, which apply unless we write our own. */
const TERMS = "https://www.apple.com/legal/internet-services/itunes/dev/stdeula/";
const open = (url: string) => void Linking.openURL(url).catch(() => {});

const SAYS = {
  waiting: "Waiting for approval. Supporter starts by itself once it’s approved.",
  offline: "Couldn’t reach the App Store. Check your internet connection.",
  unconfirmed: "That didn’t go through. Try Restore purchases.",
  failed: "That didn’t go through. You can try again.",
  none: "No Supporter subscription was found for this Apple Account.",
};

/**
 * Offers the subscription. Draws nothing until Apple has given the prices, and nothing at all
 * if a reply in the conversation rules out asking for money.
 */
export function SupporterCard({
  replies,
  stopped,
  background,
  onKeepAsking,
  onSupporter,
}: {
  replies: (Answer | Trouble)[];
  /** The day's questions have run out. */
  stopped: boolean;
  background: string;
  onKeepAsking: () => void;
  /** Leaves the thank-you, to ask the question that was stopped. */
  onSupporter: () => void;
}) {
  const { palette } = useTheme();
  const [products, setProducts] = useState<Product[]>([]);
  const [busy, setBusy] = useState(false);
  const [thanks, setThanks] = useState(false);
  const [says, setSays] = useState<string | null>(null);
  const first = useRef(replies);

  useEffect(() => {
    let gone = false;
    void loadProducts(first.current).then((all) => {
      const plans = all.filter((p) => p.every);
      if (gone || !plans.length) return;
      setProducts(plans);
      void cardShown();
    });
    return () => {
      gone = true;
    };
  }, []);

  const run = async (job: () => Promise<keyof typeof SAYS | "done" | "cancelled">) => {
    setBusy(true);
    setSays(null);
    const how = await job();
    setBusy(false);
    if (how === "done") setThanks(true);
    else if (how !== "cancelled") setSays(SAYS[how]);
  };

  if (!products.length) return null;
  const card = [styles.card, { borderColor: palette.sheetLine, backgroundColor: background }];
  if (thanks) {
    return (
      <View style={card} accessibilityLiveRegion="polite">
        <Txt size={22} bold accessibilityRole="header">
          Thank you
        </Txt>
        <Txt leading={1.4} style={styles.gap}>
          You’re a Supporter. Ask as much as you like.
        </Txt>
        <SolidButton label={stopped ? "Ask again" : "Keep asking"} onPress={onSupporter} />
      </View>
    );
  }
  return (
    <View style={card}>
      <Txt size={22} bold accessibilityRole="header">
        Become a Supporter
      </Txt>
      <Txt leading={1.4} style={styles.gap}>
        Each answer costs us a little. Supporters help pay for that, and have no daily stop. Reading
        and listening stay free for everyone.
      </Txt>
      {products.map((p) => (
        <Pressable
          key={p.id}
          disabled={busy}
          onPress={() => void run(() => buy(p))}
          accessibilityRole="button"
          accessibilityLabel={`Supporter, ${p.price} a ${p.every}`}
          style={[styles.plan, { borderColor: palette.link, opacity: busy ? 0.5 : 1 }]}
        >
          <Txt size={20} bold>
            {p.price}
          </Txt>
          <Txt size={18}> a {p.every}</Txt>
        </Pressable>
      ))}
      {busy ? <ActivityIndicator color={palette.accent} style={styles.gap} /> : null}
      {says ? (
        <Txt size={16} leading={1.4} accessibilityLiveRegion="polite" style={styles.gap}>
          {says}
        </Txt>
      ) : null}
      <Txt size={15} leading={1.4} dim={0.75} style={styles.gap}>
        Renews at the same price until you cancel, in your Apple Account settings.
      </Txt>
      <Txt size={16} leading={1.4} style={styles.gap}>
        Can’t afford it? Write to{" "}
        <Txt size={16} accent accessibilityRole="link" onPress={() => open(FREE)} style={styles.link}>
          {EMAIL}
        </Txt>{" "}
        and we’ll give you Supporter for free. No need to explain.
      </Txt>
      {stopped ? null : <SolidButton label="Keep asking" onPress={onKeepAsking} />}
      <View style={styles.small}>
        <Small
          label="Restore purchases"
          onPress={() =>
            void run(async () => {
              await restore();
              return (await supporterPass()) ? "done" : "none";
            })
          }
        />
        <Small label="Terms" onPress={() => open(TERMS)} />
        <Small label="Privacy" onPress={() => open(`${SITE_ORIGIN}/privacy`)} />
      </View>
    </View>
  );
}

function Small({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={styles.tap}>
      <Txt size={15} accent>
        {label}
      </Txt>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 16, padding: 20, marginTop: 20 },
  gap: { marginTop: 6, marginBottom: 12 },
  plan: {
    flexDirection: "row",
    alignItems: "baseline",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: 27,
    minHeight: 54,
    paddingVertical: 12,
    marginBottom: 10,
  },
  link: { textDecorationLine: "underline" },
  small: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", columnGap: 20, marginTop: 8 },
  tap: { minHeight: 44, justifyContent: "center" },
});
