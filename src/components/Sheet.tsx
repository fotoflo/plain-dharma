"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * One panel over the page: at the foot of a phone's screen, in the middle of a bigger one.
 * It is the browser's own <dialog>, so focus stays inside and Escape closes it.
 */
export function Sheet({
  open,
  onClose,
  label,
  closeLabel,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  closeLabel: string;
  /** Shown beside the close button, where the content has no heading of its own. */
  title?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      data-mn-ui
      aria-label={label}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="sheet fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-y-auto overscroll-contain rounded-t-2xl border border-divider bg-sheet p-0 text-ink shadow-xl sm:inset-0 sm:m-auto sm:h-fit sm:max-w-md sm:rounded-2xl"
    >
      {open && (
        <div className="px-6 pb-7 pt-3">
          <div className="sticky top-0 z-10 -mx-6 -mt-3 flex items-start bg-sheet pb-1 pl-6 pr-3 pt-2">
            {title && <h2 className="pt-1.5 font-serif text-xl font-bold leading-tight text-ink">{title}</h2>}
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-ink/70 hover:bg-accent/10 hover:text-ink"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 fill-none stroke-current" strokeWidth="2" strokeLinecap="round">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}
