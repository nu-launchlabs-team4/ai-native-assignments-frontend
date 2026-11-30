"use client";

import type { ReactNode } from "react";

import { Button } from "@/components/ui/Button";
import { ErrorMessage } from "@/components/ui/ErrorMessage";
import { useReviewData } from "@/features/submissions-review/use-review-data";

interface AnalyticsSectionProps<T> {
  /** Must keep its identity between renders (useCallback), or it loads again each time. */
  load: () => Promise<T>;
  errorMessage: string;
  loadingLabel: string;
  children: (data: T) => ReactNode;
  /** Shown when the backend answers 404 (not this professor's): by default nothing, since the page around it says so. */
  notFound?: ReactNode;
}

/** Loads one analytics section in the browser and shows it, with loading and retry states. */
export function AnalyticsSection<T>({ load, errorMessage, loadingLabel, children, notFound = null }: AnalyticsSectionProps<T>) {
  const { state, reload } = useReviewData(load, errorMessage);

  switch (state.kind) {
    case "not-found":
      return notFound;
    case "loading":
      return (
        <div className="flex flex-col gap-3">
          <p role="status" className="sr-only">
            {loadingLabel}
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
      return children(state.data);
  }
}
