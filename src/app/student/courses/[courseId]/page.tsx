import type { Metadata } from "next";
import { Suspense } from "react";

import { StudentCourseMaterialsLoader } from "@/features/materials/components/StudentCourseMaterialsLoader";
import { ReviewLoading } from "@/features/submissions-review/components/ReviewLoading";

export const metadata: Metadata = { title: "Course materials" };

type CoursePageProps = PageProps<"/student/courses/[courseId]">;

export default function StudentCoursePage({ params }: CoursePageProps) {
  return (
    <Suspense fallback={<ReviewLoading />}>
      <CourseParams params={params} />
    </Suspense>
  );
}

async function CourseParams({ params }: Pick<CoursePageProps, "params">) {
  const { courseId } = await params;
  return <StudentCourseMaterialsLoader courseId={courseId} />;
}
