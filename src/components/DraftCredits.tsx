import type { DraftCredits as Credits } from "@/lib/drafts";

const NONE = "No one yet";

/**
 * Who has really checked this draft. Each line stays empty until somebody has done it,
 * so an unchecked draft says so instead of leaving the question out.
 */
export function DraftCredits({ credits, className = "" }: { credits: Credits; className?: string }) {
  const read =
    credits.readBy > 0 ? `${credits.readBy} ${credits.readBy === 1 ? "person" : "people"}` : NONE;
  const edited = credits.editedBy.length > 0 ? credits.editedBy.join(", ") : NONE;
  const rows: [string, string, boolean][] = [
    ["Read by", read, credits.readBy > 0],
    ["Edited by", edited, credits.editedBy.length > 0],
    ["Approved by", credits.approvedBy ?? NONE, credits.approvedBy !== null],
  ];
  return (
    <dl
      className={`mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1 font-sans text-sm ${className}`}
      aria-label="Who has checked this draft"
    >
      {rows.map(([label, value, done]) => (
        <div key={label} className="contents">
          <dt className="text-ink/70">{label}</dt>
          <dd className={done ? "text-ink" : "text-ink/50"}>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
