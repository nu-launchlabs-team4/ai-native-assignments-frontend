import type { Metadata } from "next";
import { Suspense } from "react";

import { CourseInsightsLoader } from "@/features/analytics/components/CourseInsightsLoader";
import { ReviewLoading } from "@/features/submissions-review/components/ReviewLoading";

export const metadata: Metadata = { title: "Class insights" };

type InsightsPageProps = PageProps<"/professor/courses/[courseId]/insights">;

export default function CourseInsightsPage({ params }: InsightsPageProps) {
  return (
    <Suspense fallback={<ReviewLoading />}>
      <InsightsParams params={params} />
    </Suspense>
  );
}

async function InsightsParams({ params }: Pick<InsightsPageProps, "params">) {
  const { courseId } = await params;
  return <CourseInsightsLoader courseId={courseId} />;
}
