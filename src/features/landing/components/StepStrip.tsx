import { STEP_ORDER, Step } from "@/lib/constants";

// Longer than STEP_LABELS on purpose: here the labels describe the step to someone new.
const LANDING_STEPS: Record<Step, { label: string; text: string }> = {
  [Step.ATTEMPT]: { label: "Attempt", text: "Answer on your own first. The tutor can explain a question, not solve it." },
  [Step.FEEDBACK]: { label: "Get feedback", text: "The AI tutor points to what to look at again, never to the answer." },
  [Step.EVALUATE]: { label: "Evaluate", text: "Decide whether the feedback is right, and back it up with a test case." },
  [Step.REVISE]: { label: "Revise", text: "Improve your answers with what you learned." },
  [Step.EXPLAIN]: { label: "Explain", text: "Answer a few questions about your own work, in your own words." },
};

/** The five steps of an assignment, each with what it asks of the student. */
export function StepStrip() {
  return (
    <section aria-labelledby="landing-steps" className="flex flex-col gap-6">
      <div className="flex max-w-2xl flex-col gap-2">
        <h2 id="landing-steps" className="font-serif text-large-title">
          How every assignment works
        </h2>
        <p className="text-body text-muted">
          Five steps keep the student doing the thinking, with the AI as a coach rather than a ghostwriter.
        </p>
      </div>
      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {STEP_ORDER.map((step, index) => (
          // On a phone the number sits beside the text, so five steps don't make a long column of cards.
          <li key={step} className="flex gap-4 rounded-2xl border border-line bg-surface p-4 sm:flex-col sm:gap-3 sm:p-5">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand text-callout font-semibold text-brand-foreground">
              {index + 1}
            </span>
            <span className="flex flex-col gap-1 sm:gap-3">
              <span className="text-headline text-foreground">{LANDING_STEPS[step].label}</span>
              <span className="text-callout text-muted">{LANDING_STEPS[step].text}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
