import type { Metadata } from "next";
import { Suspense } from "react";

import { CourseMaterialsLoader } from "@/features/materials/components/CourseMaterialsLoader";
import { ReviewLoading } from "@/features/submissions-review/components/ReviewLoading";

export const metadata: Metadata = { title: "Course materials" };

type MaterialsPageProps = PageProps<"/professor/courses/[courseId]/materials">;

export default function CourseMaterialsPage({ params }: MaterialsPageProps) {
  return (
    <Suspense fallback={<ReviewLoading />}>
      <MaterialsParams params={params} />
    </Suspense>
  );
}

async function MaterialsParams({ params }: Pick<MaterialsPageProps, "params">) {
  const { courseId } = await params;
  return <CourseMaterialsLoader courseId={courseId} />;
}
