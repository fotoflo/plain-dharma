import type { Metadata } from "next";
import { PathView } from "@/views/PathView";
import { altLanguages, ogBase } from "@/lib/og-meta";

const title = "The Eightfold Path in Plain English";
const description =
  "The Buddha's Eightfold Path, step by step, with one of his talks for each step, in plain modern English. Free to read, copy and share.";

export const metadata: Metadata = {
  title,
  description,
  alternates: altLanguages("/path", { zh: false }),
  openGraph: {
    ...ogBase("en"),
    type: "website",
    url: "/path",
    title,
    description,
  },
  twitter: { card: "summary_large_image", title, description },
};

export default function PathPage() {
  return <PathView />;
}
