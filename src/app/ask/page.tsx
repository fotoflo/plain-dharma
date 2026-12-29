import type { Metadata } from "next";

import { AskPage } from "@/components/ask/AskPage";
import { Wash } from "@/components/Wash";
import { ogBase } from "@/lib/og-meta";

const TITLE = "Ask the Suttas";
const DESCRIPTION =
  "Ask a question in plain English. AI answers from over 4,000 of the Buddha's talks and shows you the passages. Free, no account.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  // English only, so no language alternates.
  alternates: { canonical: "/ask" },
  openGraph: { ...ogBase("en"), type: "website", url: "/ask", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function Page() {
  return (
    <div className="relative mx-auto w-full max-w-2xl overflow-hidden px-6 py-16 sm:py-20">
      <Wash size="md" position="top-right" intensity={0.09} />
      <div className="relative">
        <AskPage />
      </div>
    </div>
  );
}
