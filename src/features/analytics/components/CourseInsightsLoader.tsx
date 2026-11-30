"use client";

import { useCallback } from "react";

import { ReviewLayout } from "@/features/submissions-review/components/ReviewLayout";
import { ROUTES } from "@/lib/constants";

import { analyticsClient } from "../analytics-client";
import { AnalyticsSection } from "./AnalyticsSection";
import { ClassInsightsView } from "./ClassInsightsView";

/** The class insights across one course (backend #87), on their own page. */
export function CourseInsightsLoader({ courseId }: { courseId: string }) {
  const load = useCallback(() => analyticsClient.insights("course", courseId), [courseId]);

  return (
    <AnalyticsSection
      load={load}
      errorMessage="Couldn't load the class insights."
      loadingLabel="Loading the class insights…"
      notFound={
        <ReviewLayout backHref={ROUTES.PROFESSOR} backLabel="Professor dashboard" eyebrow="Class insights" title="Not ready yet">
          <p className="text-body text-muted">
            Class insights appear here once your students&apos; reasoning summaries are written.
          </p>
        </ReviewLayout>
      }
    >
      {(insights) => (
        <ReviewLayout backHref={ROUTES.PROFESSOR} backLabel="Professor dashboard" eyebrow="Class insights" title={insights.title}>
          <ClassInsightsView insights={insights} />
        </ReviewLayout>
      )}
    </AnalyticsSection>
  );
}
