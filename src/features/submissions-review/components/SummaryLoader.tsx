"use client";

import { useCallback } from "react";

import { assignmentSubmissionsRoute, SubmissionStatus } from "@/lib/constants";

import { reviewClient } from "../review-client";
import { useReviewData } from "../use-review-data";
import { ReasoningSummaryView } from "./ReasoningSummaryView";
import { ReviewLayout } from "./ReviewLayout";
import { ReviewLoading } from "./ReviewLoading";
import { ReviewProblem } from "./ReviewProblem";

/** Loads one submission and its reasoning summary (backend #12 and #13), then the summary. */
export function SummaryLoader({ submissionId }: { submissionId: string }) {
  const load = useCallback(() => reviewClient.review(submissionId), [submissionId]);
  const { state, reload, replace } = useReviewData(load, "Couldn't load the submission.");

  if (state.kind === "loading") return <ReviewLoading />;
  if (state.kind !== "ready") {
    return (
      <ReviewProblem
        eyebrow="Reasoning summary"
        problem={state.kind === "not-found" ? { kind: "not-found", title: "Submission not found" } : state}
        onRetry={reload}
      />
    );
  }
  const { data } = state;
  return (
    <ReviewLayout
      backHref={assignmentSubmissionsRoute(data.assignment_id)}
      backLabel="All submissions"
      eyebrow={data.assignment_title}
      title={data.student_name}
    >
      <ReasoningSummaryView
        submissionId={data.id}
        studentName={data.student_name}
        summary={data.summary}
        onWriteSummary={
          data.status === SubmissionStatus.SUBMITTED
            ? async () => replace(await reviewClient.writeSummary(data.id))
            : undefined
        }
      />
    </ReviewLayout>
  );
}
