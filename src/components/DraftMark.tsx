import { DRAFT_STATUS } from "@/lib/drafts";

/** The mark every draft carries, on the list and on the page. */
export function DraftMark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-block rounded-full border border-accent/50 px-3 py-0.5 font-sans text-xs uppercase tracking-wider text-accent ${className}`}
    >
      {DRAFT_STATUS}
    </span>
  );
}
