import type { Metadata } from "next";
import { DraftsView } from "@/views/DraftsView";

// Unchecked machine drafts: kept out of search engines and the sitemap.
export const metadata: Metadata = {
  title: "AI drafts",
  description: "More suttas in plain English, drafted by AI from the Pāli and not yet reviewed.",
  robots: { index: false },
};

export default function Page() {
  return <DraftsView />;
}
