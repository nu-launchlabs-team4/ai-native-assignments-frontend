"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";

import { buttonClassName } from "@/components/ui/Button";
import { ROUTES } from "@/lib/constants";

interface WellDoneDialogProps {
  assignmentTitle: string;
  /** How many answers the student changed in the revision. */
  revisedCount: number;
  onClose: () => void;
}

/**
 * The moment after the final submit: a check that draws itself, what the student did, and the
 * way back to their assignments. A real dialog, so focus moves into it and Escape closes it. It
 * shows no score: students never see one. Under "reduce motion" nothing moves.
 */
export function WellDoneDialog({ assignmentTitle, revisedCount, onClose }: WellDoneDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // Open once. No close() on cleanup: in development React runs this effect twice, and close()
  // fires the dialog's close event, which would tell the workspace the student dismissed it.
  // Leaving the page takes the dialog down without that event.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const revised =
    revisedCount === 0
      ? "You kept your answers after weighing the feedback."
      : `You revised ${revisedCount} ${revisedCount === 1 ? "answer" : "answers"} after the feedback.`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="well-done-title"
      onClose={onClose}
      className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-2xl border border-line bg-surface p-0 text-foreground shadow-xl backdrop:bg-black/40 motion-safe:animate-settle"
    >
      <div className="flex flex-col items-center gap-4 p-6 text-center">
        <span aria-hidden="true" className="flex size-16 items-center justify-center rounded-full bg-brand-soft">
          <svg viewBox="0 0 24 24" className="size-9 text-brand-text" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="24" className="motion-safe:animate-draw" />
          </svg>
        </span>
        <div className="flex flex-col gap-1">
          <h2 id="well-done-title" className="font-serif text-title">
            Well done!
          </h2>
          <p className="text-callout text-muted">You submitted {assignmentTitle}.</p>
        </div>
        <ul className="flex w-full flex-col gap-1.5 rounded-xl bg-surface-muted px-4 py-3 text-left text-callout">
          <li>You worked through all five steps.</li>
          <li>{revised}</li>
          <li>Your professor will see how you reasoned, not just your answers.</li>
        </ul>
        <div className="flex w-full flex-col gap-2 sm:flex-row-reverse">
          <Link href={ROUTES.STUDENT} className={buttonClassName({ variant: "filled", className: "flex-1" })}>
            Back to my assignments
          </Link>
          <form method="dialog" className="flex-1">
            <button type="submit" className={buttonClassName({ variant: "tinted", className: "w-full" })}>
              Stay here
            </button>
          </form>
        </div>
      </div>
    </dialog>
  );
}
