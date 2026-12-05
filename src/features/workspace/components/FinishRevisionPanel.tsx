"use client";

import { useState } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";

import type { SaveStatus } from "../use-answers";
import { SaveStatusLine } from "./SaveStatusLine";

/** The backend's limit for one reason (MAX_REVISION_REASON_CHARS). */
export const MAX_REASON_CHARS = 1000;

/** A question whose revised answer differs from the attempt. */
export interface ChangedQuestion {
  id: string;
  number: number;
}

interface FinishRevisionPanelProps {
  answeredCount: number;
  questionCount: number;
  /** The questions whose answer changed since the attempt, in order. */
  changedQuestions: readonly ChangedQuestion[];
  saveStatus: SaveStatus;
  lastSavedAt: Date | null;
  isSubmitting: boolean;
  submitError: string | null;
  /** Hands in the revision with a reason for each changed question, by question id. */
  onFinish: (reasons: Record<string, string>) => void;
}

/**
 * Step 4, under the question list: progress, why each changed answer changed, the save status
 * and Submit revision. The reasons are the student's own account of what the feedback changed.
 */
export function FinishRevisionPanel({
  answeredCount,
  questionCount,
  changedQuestions,
  saveStatus,
  lastSavedAt,
  isSubmitting,
  submitError,
  onFinish,
}: FinishRevisionPanelProps) {
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const allAnswered = answeredCount === questionCount;
  const allExplained = changedQuestions.every((question) => (reasons[question.id] ?? "").trim() !== "");

  function finish() {
    onFinish(
      Object.fromEntries(changedQuestions.map((question) => [question.id, (reasons[question.id] ?? "").trim()])),
    );
  }

  return (
    <section aria-labelledby="finish-revision" className="flex flex-col gap-4 border-t border-line p-4">
      <div className="flex flex-col gap-1">
        <div className="flex items-baseline justify-between gap-2">
          <h3 id="finish-revision" className="text-sm font-semibold">
            Revise your answers
          </h3>
          <p className={`text-xs ${allAnswered ? "text-success" : "text-muted"}`}>
            {answeredCount} of {questionCount} answered
          </p>
        </div>
        <p className="text-xs text-muted">
          Use what you learned from the feedback. Your attempt is kept as it was, under Original attempt.
        </p>
      </div>

      {changedQuestions.length > 0 && (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-sm font-medium">Why did you change these answers?</legend>
          {changedQuestions.map((question) => (
            <label key={question.id} className="flex flex-col gap-1">
              <span className="text-xs font-medium">Why did you change question {question.number}?</span>
              <textarea
                value={reasons[question.id] ?? ""}
                onChange={(event) => setReasons((current) => ({ ...current, [question.id]: event.target.value }))}
                maxLength={MAX_REASON_CHARS}
                rows={2}
                disabled={isSubmitting}
                placeholder="What the feedback made you see, in a line or two"
                className="resize-none rounded-md border border-field bg-surface px-3 py-2 text-sm placeholder:text-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
              />
            </label>
          ))}
        </fieldset>
      )}

      {submitError && (
        <ErrorMessage role="alert" className="text-sm">
          {submitError}
        </ErrorMessage>
      )}

      <Button disabled={!allAnswered || !allExplained || isSubmitting} onClick={finish} className="w-full">
        {isSubmitting ? "Submitting…" : "Submit revision"}
      </Button>
      {!allAnswered ? (
        <p className="-mt-2 text-xs text-muted">Answer every question to submit.</p>
      ) : (
        !allExplained && <p className="-mt-2 text-xs text-muted">Say why you changed each answer to submit.</p>
      )}

      <SaveStatusLine status={saveStatus} lastSavedAt={lastSavedAt} />
    </section>
  );
}
