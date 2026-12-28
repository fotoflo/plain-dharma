import Link from "next/link";

import { doneForToday } from "@/lib/donation-card";

/** Asks once a day, and never stands in the way: the question field stays open under it. */
export function DonateCard({ onKeep }: { onKeep: () => void }) {
  return (
    <section aria-label="Donate" className="mt-8 rounded-2xl border border-divider bg-sheet p-5 sm:p-6">
      <h3 className="font-serif text-xl leading-tight text-ink">Ask is free. Would you help keep it going?</h3>
      <p className="mt-2 font-serif text-base leading-relaxed text-ink/80">
        Donations support more translations and printed copies, and keep the site online. You can
        carry on asking either way.
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          href="/download/donate?ref=ask"
          onClick={doneForToday}
          className="rounded-full bg-accent-strong px-6 py-2.5 font-sans text-sm font-medium text-white no-underline hover:no-underline hover:opacity-90"
        >
          Donate
        </Link>
        <button
          type="button"
          onClick={() => {
            doneForToday();
            onKeep();
          }}
          className="rounded-full border border-divider px-6 py-2.5 font-sans text-sm font-medium text-ink hover:border-accent"
        >
          Keep asking
        </button>
      </div>
    </section>
  );
}
