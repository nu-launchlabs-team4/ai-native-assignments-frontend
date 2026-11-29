"use client";

import { useCallback } from "react";

import { submissionSummaryRoute } from "@/lib/constants";

import { reviewClient } from "../review-client";
import { useReviewData } from "../use-review-data";
import { ReviewLayout } from "./ReviewLayout";
import { ReviewLoading } from "./ReviewLoading";
import { ReviewProblem } from "./ReviewProblem";
import { SessionTimeline } from "./SessionTimeline";

/** Loads a submission's work sessions in the browser (backend #14), then shows the timeline. */
export function SessionsLoader({ submissionId }: { submissionId: string }) {
  const load = useCallback(() => reviewClient.sessions(submissionId), [submissionId]);
  const { state, reload } = useReviewData(load, "Couldn't load the work sessions.");

  if (state.kind === "loading") return <ReviewLoading />;
  if (state.kind !== "ready") {
    return (
      <ReviewProblem
        eyebrow="Work sessions"
        problem={state.kind === "not-found" ? { kind: "not-found", title: "Submission not found" } : state}
        onRetry={reload}
      />
    );
  }
  const { data } = state;
  return (
    <ReviewLayout
      backHref={submissionSummaryRoute(data.submission_id)}
      backLabel="Reasoning summary"
      eyebrow={`Work sessions · ${data.assignment_title}`}
      title={data.student_name}
    >
      <SessionTimeline sessions={data.sessions} />
    </ReviewLayout>
  );
}
