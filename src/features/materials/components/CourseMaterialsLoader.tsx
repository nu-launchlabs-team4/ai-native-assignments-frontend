"use client";

import { useCallback } from "react";

import { AnalyticsSection } from "@/features/analytics/components/AnalyticsSection";
import { ReviewLayout } from "@/features/submissions-review/components/ReviewLayout";
import { ROUTES } from "@/lib/constants";

import { materialsClient } from "../materials-client";
import { CourseMaterials } from "./CourseMaterials";

/** Loads one of the professor's courses and its materials in the browser, then shows them. */
export function CourseMaterialsLoader({ courseId }: { courseId: string }) {
  const load = useCallback(
    () => Promise.all([materialsClient.course(courseId), materialsClient.list(courseId)]),
    [courseId],
  );

  return (
    <AnalyticsSection
      load={load}
      errorMessage="Couldn't load this course's materials."
      loadingLabel="Loading the course materials…"
      notFound={
        <ReviewLayout backHref={ROUTES.PROFESSOR} backLabel="Professor dashboard" eyebrow="Course materials" title="Course not found">
          <p className="text-body text-muted">It may have been deleted, or it belongs to another professor.</p>
        </ReviewLayout>
      }
    >
      {([course, materials]) => (
        <ReviewLayout backHref={ROUTES.PROFESSOR} backLabel="Professor dashboard" eyebrow={course.title} title="Course materials">
          <CourseMaterials courseId={courseId} materials={materials} client={materialsClient} />
        </ReviewLayout>
      )}
    </AnalyticsSection>
  );
}
