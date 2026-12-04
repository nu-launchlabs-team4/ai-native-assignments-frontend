"use client";

import { useId, useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { type Segment, SegmentedControl } from "@/components/ui/SegmentedControl";
import { EvaluationVerdict, MAX_TEST_CASE_CHARS } from "@/lib/constants";

// Short answers to "Is the feedback right?", so they fit the narrow side panel.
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

/** Step 3, under the question list: was the AI tutor's feedback right, and why. */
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
          Check the tutor&apos;s feedback
        </h3>
        {/* Why this step exists: students tend to trust whatever the AI says. */}
        <p className="text-xs text-muted">
          AI tutors can be wrong. Before you change anything, decide if this feedback is actually right.
        </p>
      </div>

      <SegmentedControl
        legend="Is the feedback right?"
        segments={VERDICTS}
        value={verdict}
        onChange={setVerdict}
        disabled={isSubmitting}
      />

      <div className="flex flex-col gap-1">
        <label htmlFor={reasonId} className="text-sm font-medium">
          Show how you know
        </label>
        <p id={hintId} className="text-xs text-muted">
          Try an example or a test case: an input, the right answer, and whether the feedback matches. For example:
          &ldquo;For an empty list my function returns 0, which is right, so the feedback that it crashes is wrong.&rdquo;
        </p>
        <textarea
          id={reasonId}
          aria-describedby={hintId}
          value={testCase}
          onChange={(event) => setTestCase(event.target.value)}
          maxLength={MAX_TEST_CASE_CHARS}
          rows={4}
          disabled={isSubmitting}
          placeholder="Your example or test case"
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
        {isSubmitting ? "Submitting…" : "Submit evaluation"}
      </Button>
      <p className="-mt-2 text-xs text-muted">Next, you revise your answers. Your attempt is kept as it was.</p>
    </section>
  );
}
