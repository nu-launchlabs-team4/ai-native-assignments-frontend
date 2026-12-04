"use client";

import { useCallback } from "react";

import { submissionSummaryRoute } from "@/lib/constants";

import { reviewClient } from "../review-client";
import { useReviewData } from "../use-review-data";
import { ReviewLayout } from "./ReviewLayout";
import { ReviewLoading } from "./ReviewLoading";
import { ReviewProblem } from "./ReviewProblem";
import { TrailTimeline } from "./TrailTimeline";

/** Loads everything the student did (backend #13), then the full trail. */
export function TrailLoader({ submissionId }: { submissionId: string }) {
  const load = useCallback(() => reviewClient.trail(submissionId), [submissionId]);
  const { state, reload } = useReviewData(load, "Couldn't load the trail.");

  if (state.kind === "loading") return <ReviewLoading />;
  if (state.kind !== "ready") {
    return (
      <ReviewProblem
        eyebrow="Full trail"
        problem={state.kind === "not-found" ? { kind: "not-found", title: "Submission not found" } : state}
        onRetry={reload}
      />
    );
  }
  const { data } = state;
  return (
    <ReviewLayout
      wide
      backHref={submissionSummaryRoute(data.submission_id)}
      backLabel="Reasoning summary"
      eyebrow={`Full trail · ${data.assignment_title}`}
      title={data.student_name}
    >
      <TrailTimeline entries={data.entries} />
    </ReviewLayout>
  );
}
