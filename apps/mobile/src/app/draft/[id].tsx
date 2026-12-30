import { useLocalSearchParams } from "expo-router";

import { DraftPage } from "@/drafts/DraftPage";

/** An AI draft, marked "AI draft, not reviewed". The text comes from plaindharma.com. */
export default function DraftScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DraftPage uid={id} />;
}
