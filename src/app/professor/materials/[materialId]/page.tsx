import type { Metadata } from "next";
import { Suspense } from "react";

import { MaterialSetupLoader } from "@/features/materials/components/MaterialSetupLoader";
import { ReviewLoading } from "@/features/submissions-review/components/ReviewLoading";

export const metadata: Metadata = { title: "Review course material" };

type MaterialPageProps = PageProps<"/professor/materials/[materialId]">;

export default function MaterialPage({ params }: MaterialPageProps) {
  // Reading params happens at request time, so it streams in behind Suspense.
  return (
    <Suspense fallback={<ReviewLoading />}>
      <MaterialParams params={params} />
    </Suspense>
  );
}

async function MaterialParams({ params }: Pick<MaterialPageProps, "params">) {
  const { materialId } = await params;
  return <MaterialSetupLoader materialId={materialId} />;
}
