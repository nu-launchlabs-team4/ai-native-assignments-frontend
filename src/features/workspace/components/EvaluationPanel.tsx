"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { type Segment, SegmentedControl } from "@/components/ui/SegmentedControl";
import { EvaluationVerdict, MAX_TEST_CASE_CHARS } from "@/lib/constants";

// Short answers to "Do you agree with the tutor?", so they fit the narrow side panel.
// The professor's screens show the longer EVALUATION_VERDICT_LABELS for the same values.
const VERDICTS: readonly Segment<EvaluationVerdict>[] = [
  { value: EvaluationVerdict.CORRECT, label: "Yes" },
  { value: EvaluationVerdict.PARTLY_CORRECT, label: "Partly" },
  { value: EvaluationVerdict.INCORRECT, label: "No" },
];

interface EvaluationPanelProps {
  isSubmitting: boolean;
  submitError: string | null;
  onSubmit: (verdict: EvaluationVerdict, testCase: string) => void;
}

/** Step 3, under the question list: what the student makes of the tutor's feedback, and what they'll change. */
export function EvaluationPanel({ isSubmitting, submitError, onSubmit }: EvaluationPanelProps) {
  const [verdict, setVerdict] = useState<EvaluationVerdict | null>(null);
  const [testCase, setTestCase] = useState("");
  const reasonId = useId();
  const hintId = useId();
  const canSubmit = verdict !== null && testCase.trim() !== "" && !isSubmitting;

  return (
    <section aria-labelledby="evaluate-feedback" className="flex flex-col gap-4 border-t border-line p-4">
      <div className="flex flex-col gap-1">
        <h3 id="evaluate-feedback" className="text-sm font-semibold">
          What do you make of the feedback?
        </h3>
        {/* A plan, not a review of the tutor: deciding what to change is where students think it
            through, and it still means weighing the feedback instead of copying it. */}
        <p className="text-xs text-muted">
          Read the tutor&apos;s feedback on the right. Then say whether you agree, and what you&apos;ll do about it.
        </p>
      </div>

      <SegmentedControl
        legend="Do you agree with the tutor?"
        segments={VERDICTS}
        value={verdict}
        onChange={setVerdict}
        disabled={isSubmitting}
      />

      <div className="flex flex-col gap-1">
        <label htmlFor={reasonId} className="text-sm font-medium">
          What will you change, or why will you keep your answer?
        </label>
        <p id={hintId} className="text-xs text-muted">
          Point to something specific: a part of your answer, an example or a test case. For example: &ldquo;I&apos;ll
          handle the empty list, since my function crashes on [].&rdquo;
        </p>
        <textarea
          id={reasonId}
          aria-describedby={hintId}
          value={testCase}
          onChange={(event) => setTestCase(event.target.value)}
          maxLength={MAX_TEST_CASE_CHARS}
          rows={4}
          disabled={isSubmitting}
          placeholder="What you'll change, and why"
          className="resize-none rounded-md border border-field bg-surface px-3 py-2 text-sm placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        />
        <p className="text-right text-xs text-muted">
          {testCase.length} / {MAX_TEST_CASE_CHARS}
        </p>
      </div>

      {submitError && (
        <ErrorMessage role="alert" className="text-sm">
          {submitError}
        </ErrorMessage>
      )}

      <Button
        disabled={!canSubmit}
        onClick={() => verdict !== null && onSubmit(verdict, testCase)}
        className="w-full"
      >
        {isSubmitting ? "Saving…" : "Continue to revising"}
      </Button>
      <p className="-mt-2 text-xs text-muted">Next, you revise your answers. Your attempt is kept as it was.</p>
    </section>
  );
}
