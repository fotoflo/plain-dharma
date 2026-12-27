import { Redirect, useLocalSearchParams } from "expo-router";

import { DraftReader } from "@/ai-preview/DraftReader";
import { AI_PREVIEW } from "@/ai-preview/flag";
import { getDraft } from "@/ai-preview/sampleDrafts";

/** Hidden until the drafts are ready for readers: see ai-preview/flag.ts. */
export default function DraftScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const draft = AI_PREVIEW ? getDraft(id) : undefined;
  return draft ? <DraftReader draft={draft} /> : <Redirect href="/" />;
}
