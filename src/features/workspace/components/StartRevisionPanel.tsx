"use client";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";

interface StartRevisionPanelProps {
  isSubmitting: boolean;
  submitError: string | null;
  onStart: () => void;
}

/** After the feedback, when the professor turned the evaluate step off: on to revising. */
export function StartRevisionPanel({ isSubmitting, submitError, onStart }: StartRevisionPanelProps) {
  return (
    <section aria-labelledby="start-revision" className="flex flex-col gap-4 border-t border-line p-4">
      <div className="flex flex-col gap-1">
        <h3 id="start-revision" className="text-sm font-semibold">
          Read the feedback, then revise
        </h3>
        <p className="text-xs text-muted">
          Ask the tutor about anything that isn&apos;t clear. When you&apos;re ready, start revising your answers.
        </p>
      </div>
      {submitError && (
        <ErrorMessage role="alert" className="text-sm">
          {submitError}
        </ErrorMessage>
      )}
      <Button disabled={isSubmitting} onClick={onStart} className="w-full">
        {isSubmitting ? "Starting…" : "Start revising"}
      </Button>
      <p className="-mt-2 text-xs text-muted">Your attempt is kept as it was.</p>
    </section>
  );
}
