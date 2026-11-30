"use client";

import { useCallback } from "react";

import { analyticsClient } from "../analytics-client";
import { AnalyticsSection } from "./AnalyticsSection";
import { AssignmentOverviewView } from "./AssignmentOverviewView";
import { ClassInsightsView } from "./ClassInsightsView";

/** Above an assignment's submissions: its overview, then its class insights (backend #87). */
export function AssignmentAnalytics({ assignmentId }: { assignmentId: string }) {
  const loadOverview = useCallback(() => analyticsClient.overview(assignmentId), [assignmentId]);
  const loadInsights = useCallback(() => analyticsClient.insights("assignment", assignmentId), [assignmentId]);

  return (
    <>
      <AnalyticsSection load={loadOverview} errorMessage="Couldn't load the overview." loadingLabel="Loading the overview…">
        {(overview) => <AssignmentOverviewView overview={overview} />}
      </AnalyticsSection>
      <AnalyticsSection
        load={loadInsights}
        errorMessage="Couldn't load the class insights."
        loadingLabel="Loading the class insights…"
      >
        {(insights) => <ClassInsightsView insights={insights} />}
      </AnalyticsSection>
    </>
  );
}
