import type { Metadata } from "next";
import { Suspense } from "react";

import { SuttaReader } from "@/components/ask/SuttaReader";

/**
 * Any sutta we haven't put in our own words, from our saved copy: /sutta?uid=mn21. The
 * text is Bhikkhu Sujato's and is on SuttaCentral, so search engines are kept off it.
 */
export const metadata: Metadata = {
  title: "Sutta",
  robots: { index: false },
};

export default function Page() {
  return (
    <Suspense>
      <SuttaReader />
    </Suspense>
  );
}
