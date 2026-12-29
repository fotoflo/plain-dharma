"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

import type { Passage } from "@/lib/ask";
import { setWordsFor } from "@/lib/words";

/** Opens a passage on this site, at its own words. */
export function useOpenPassage() {
  const router = useRouter();
  return useCallback(
    (p: Passage) => {
      setWordsFor(p.path, p.quote);
      router.push(p.path);
    },
    [router],
  );
}
