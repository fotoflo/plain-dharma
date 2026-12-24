import type { Metadata } from "next";
import { MoreSuttasView } from "@/views/MoreSuttasView";
import { altLanguages, ogBase } from "@/lib/og-meta";

const title = "More Suttas in Plain English";
const description =
  "More of the Buddha's suttas in plain modern English, each with the original Pāli. Free to read, copy and share.";

export const metadata: Metadata = {
  title,
  description,
  alternates: altLanguages("/more-suttas", { zh: false }),
  openGraph: {
    ...ogBase("en"),
    type: "website",
    url: "/more-suttas",
    title,
    description,
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function MoreSuttasPage() {
  return <MoreSuttasView />;
}
