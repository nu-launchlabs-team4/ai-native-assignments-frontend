/** Step 2 while the tutor reads the attempt: says what's happening and what comes next. */
export function WaitingForFeedback() {
  return (
    <section aria-labelledby="waiting-for-feedback" className="flex flex-col gap-1 border-t border-line p-4">
      <h3 id="waiting-for-feedback" className="text-sm font-semibold">
        Your attempt is in
      </h3>
      <p className="text-xs text-muted">
        The AI tutor is reading it now. Its feedback appears in the tutor panel; then you&apos;ll decide what to
        change.
      </p>
    </section>
  );
}
