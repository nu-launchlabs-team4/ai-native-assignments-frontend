"use client";

import { useCallback } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { useReviewData } from "@/features/submissions-review/use-review-data";

import { analyticsClient } from "../analytics-client";
import { AssignmentOverviewView } from "./AssignmentOverviewView";

/** Loads one assignment's overview (backend #87). Left out until the backend has it. */
export function AssignmentOverviewSection({ assignmentId }: { assignmentId: string }) {
  const load = useCallback(() => analyticsClient.overview(assignmentId), [assignmentId]);
  const { state, reload } = useReviewData(load, "Couldn't load the overview.");

  switch (state.kind) {
    case "not-found":
      return null;
    case "loading":
      return (
        <div className="flex flex-col gap-3">
          <p role="status" className="sr-only">
            Loading the overview…
          </p>
          <div className="h-40 rounded-lg bg-line motion-safe:animate-pulse" />
        </div>
      );
    case "error":
      return (
        <div role="alert" className="flex flex-wrap items-center gap-3">
          <ErrorMessage className="text-callout">{state.message}</ErrorMessage>
          <Button variant="tinted" size="small" onClick={reload}>
            Try again
          </Button>
        </div>
      );
    case "ready":
      return <AssignmentOverviewView overview={state.data} />;
  }
}
