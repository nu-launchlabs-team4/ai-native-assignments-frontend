"use client";

import { useCallback } from "react";

import { AnalyticsSection } from "@/features/analytics/components/AnalyticsSection";
import { ReviewLayout } from "@/features/submissions-review/components/ReviewLayout";
import { ROUTES } from "@/lib/constants";

import { studentMaterialsClient } from "../materials-client";
import { StudentCourseMaterials } from "./StudentCourseMaterials";

/** Loads one of the student's courses and its published materials in the browser. */
export function StudentCourseMaterialsLoader({ courseId }: { courseId: string }) {
  const load = useCallback(
    () => Promise.all([studentMaterialsClient.course(courseId), studentMaterialsClient.list(courseId)]),
    [courseId],
  );

  return (
    <AnalyticsSection
      load={load}
      errorMessage="Couldn't load this course's materials."
      loadingLabel="Loading the course materials…"
      notFound={
        <ReviewLayout backHref={ROUTES.STUDENT} backLabel="Home" eyebrow="Course materials" title="Course not found">
          <p className="text-body text-muted">Join it with the code from your professor first.</p>
        </ReviewLayout>
      }
    >
      {([course, materials]) => (
        <ReviewLayout backHref={ROUTES.STUDENT} backLabel="Home" eyebrow={course.title} title="Course materials">
          <StudentCourseMaterials materials={materials} />
        </ReviewLayout>
      )}
    </AnalyticsSection>
  );
}
