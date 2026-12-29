import type { Metadata } from "next";

import { altLanguages, ogBase } from "@/lib/og-meta";
import { ListenView } from "@/views/ListenView";
import { getStrings } from "@plain-dharma/content/strings";

const s = getStrings("en");
const TITLE = s.app.listenToAll;
const DESCRIPTION = s.app.listenDescription;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: altLanguages("/listen"),
  openGraph: { ...ogBase("en"), type: "website", url: "/listen", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function ListenPage() {
  return <ListenView locale="en" />;
}
