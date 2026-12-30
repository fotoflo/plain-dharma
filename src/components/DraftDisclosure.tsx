import Link from "next/link";
import { DraftMark } from "@/components/DraftMark";

/**
 * The standard AI disclosure, on every draft: who wrote it, that nobody has checked it,
 * and where the story of how these were made is.
 */
export function DraftDisclosure({ className = "" }: { className?: string }) {
  return (
    <aside
      role="note"
      className={`rounded-lg border border-accent/40 px-5 py-4 font-sans text-sm leading-relaxed text-ink/80 ${className}`}
    >
      <DraftMark />
      <p className="mt-3">
        An AI wrote this from the Pāli and Bhikkhu Sujato&apos;s English. No person has checked it
        yet, so it can be wrong. Read it as a first draft.{" "}
        <Link href="/how-it-was-made" className="text-link underline-offset-2 hover:text-accent hover:underline">
          How these were made
        </Link>
        .
      </p>
    </aside>
  );
}
