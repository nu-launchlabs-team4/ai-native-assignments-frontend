"use client";

import Link from "next/link";
import { useCallback } from "react";

import { buttonClassName } from "@/components/ui/Button";

import { AssignmentAnalytics } from "@/features/analytics/components/AssignmentAnalytics";
import { assignmentSetupRoute, ROUTES } from "@/lib/constants";

import { reviewClient } from "../review-client";
import { useReviewData } from "../use-review-data";
import { ReviewLayout } from "./ReviewLayout";
import { ReviewLoading } from "./ReviewLoading";
import { ReviewProblem } from "./ReviewProblem";
import { SubmissionsTable } from "./SubmissionsTable";

/** Loads the submissions to one of the professor's assignments (backend #13), then the table. */
export function SubmissionsLoader({ assignmentId }: { assignmentId: string }) {
  const load = useCallback(() => reviewClient.submissions(assignmentId), [assignmentId]);
  const { state, reload } = useReviewData(load, "Couldn't load the submissions.");

  if (state.kind === "loading") return <ReviewLoading />;
  if (state.kind !== "ready") {
    return (
      <ReviewProblem
        eyebrow="Submissions"
        problem={state.kind === "not-found" ? { kind: "not-found", title: "Assignment not found" } : state}
        onRetry={reload}
      />
    );
  }
  const { data } = state;
  return (
    <ReviewLayout
      backHref={ROUTES.PROFESSOR}
      backLabel="Professor dashboard"
      eyebrow="Submissions"
      title={data.assignment_title}
      // The assignment's own page: its questions and settings, and where it can be deleted.
      actions={
        <Link href={assignmentSetupRoute(assignmentId)} className={buttonClassName({ variant: "tinted" })}>
          Assignment details
        </Link>
      }
    >
      {/* The students first: reviewing them is why the professor came. The class numbers follow. */}
      <section aria-labelledby="students-heading" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id="students-heading" className="text-title">
            Students
          </h2>
          <p className="text-callout text-muted">
            {data.submissions.length} {data.submissions.length === 1 ? "has" : "have"} started
          </p>
        </div>
        {data.submissions.length > 0 ? (
          <SubmissionsTable submissions={data.submissions} />
        ) : (
          <p className="rounded-lg border border-line bg-surface p-4 text-body text-muted">
            No student has started this assignment yet.
          </p>
        )}
      </section>
      <AssignmentAnalytics assignmentId={assignmentId} />
    </ReviewLayout>
  );
}
