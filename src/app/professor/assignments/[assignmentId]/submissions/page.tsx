import type { Metadata } from "next";
import { Suspense } from "react";

import { SubmissionsLoader } from "@/features/submissions-review/components/SubmissionsLoader";
import { ReviewLoading } from "@/features/submissions-review/components/ReviewLoading";

export const metadata: Metadata = { title: "Submissions" };

type PageParams = PageProps<"/professor/assignments/[assignmentId]/submissions">;

export default function Page({ params }: PageParams) {
  // Reading params happens at request time, so it streams in behind Suspense. The data
  // itself loads in the browser, where the professor's session cookie is.
  return (
    <Suspense fallback={<ReviewLoading />}>
      <Params params={params} />
    </Suspense>
  );
}

async function Params({ params }: Pick<PageParams, "params">) {
  const { assignmentId } = await params;
  return <SubmissionsLoader assignmentId={assignmentId} />;
}
