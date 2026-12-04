import { STEP_ORDER, Step } from "@/lib/constants";

const SHORT_STEP_LABELS: Record<Step, string> = {
  [Step.ATTEMPT]: "Attempt",
  [Step.FEEDBACK]: "Feedback",
  [Step.EVALUATE]: "Evaluate",
  [Step.REVISE]: "Revise",
  [Step.EXPLAIN]: "Explain",
};
const CURRENT = Step.FEEDBACK;

/**
 * A still picture of the workspace: the student on the feedback step, asking the tutor if their
 * code is right, and the tutor pointing to what to check instead of fixing it. Made of plain
 * markup, so it stays sharp and follows light and dark.
 */
export function HeroPreview() {
  const current = STEP_ORDER.indexOf(CURRENT);

  return (
    <figure className="flex flex-col gap-3">
      <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface-muted p-4 shadow-xs sm:p-5">
        <ol aria-label="Steps" className="grid grid-cols-5 gap-1.5">
          {STEP_ORDER.map((step, index) => (
            <li key={step} className="flex flex-col gap-1.5">
              <span
                aria-hidden="true"
                className={`h-1.5 rounded-full ${index < current ? "bg-foreground/80" : index === current ? "bg-brand" : "bg-fill"}`}
              />
              <span className={`truncate text-caption ${index === current ? "font-semibold text-brand-text" : "text-muted"}`}>
                {SHORT_STEP_LABELS[step]}
              </span>
            </li>
          ))}
        </ol>

        <pre className="overflow-hidden rounded-lg border border-line bg-surface p-3 font-mono text-footnote leading-5 text-foreground">
          {'def count_vowels(text):\n    count = 0\n    for ch in text.lower():\n        if ch in "aeiou":\n            count += 1\n    return count'}
        </pre>

        <div className="flex flex-col gap-3" aria-label="Chat with the AI tutor" role="group">
          <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-accent-soft px-3.5 py-2 text-callout">
            Is my function right?
          </p>
          <div className="max-w-[90%] rounded-2xl rounded-bl-md border border-line bg-surface px-3.5 py-2.5 text-callout">
            <p className="mb-1 text-caption font-semibold text-muted">AI tutor</p>
            <p>
              I won&apos;t write the fix for you, but here&apos;s something to check: what does your function return
              for an <strong className="font-semibold">empty string</strong>? Try it, then tell me what you expected.
            </p>
          </div>
        </div>
      </div>
      <figcaption className="text-footnote text-muted">
        An example: the tutor points to what to check, never to the answer.
      </figcaption>
    </figure>
  );
}
