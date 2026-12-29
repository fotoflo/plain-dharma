import type { Metadata } from "next";

import { altLanguages, ogBase } from "@/lib/og-meta";
import { ListenView } from "@/views/ListenView";
import { getStrings } from "@plain-dharma/content/strings";

const s = getStrings("zh");
const TITLE = s.app.listenToAll;
const DESCRIPTION = s.app.listenDescription;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: altLanguages("/listen", { current: "zh" }),
  openGraph: { ...ogBase("zh"), type: "website", url: "/zh/listen", title: TITLE, description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

export default function ZhListenPage() {
  return <ListenView locale="zh" />;
}
