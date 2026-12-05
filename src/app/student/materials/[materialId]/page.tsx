import type { Metadata } from "next";
import { Suspense } from "react";

import { MaterialReaderLoader } from "@/features/materials/components/MaterialReaderLoader";
import { ReviewLoading } from "@/features/submissions-review/components/ReviewLoading";

export const metadata: Metadata = { title: "Course material" };

type MaterialPageProps = PageProps<"/student/materials/[materialId]">;

export default function StudentMaterialPage({ params }: MaterialPageProps) {
  // Reading params happens at request time, so it streams in behind Suspense.
  return (
    <Suspense fallback={<ReviewLoading />}>
      <MaterialParams params={params} />
    </Suspense>
  );
}

async function MaterialParams({ params }: Pick<MaterialPageProps, "params">) {
  const { materialId } = await params;
  return <MaterialReaderLoader materialId={materialId} />;
}
