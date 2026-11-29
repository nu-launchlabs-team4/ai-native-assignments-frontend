import type { Metadata } from "next";
import { Suspense } from "react";

import { SummaryLoader } from "@/features/submissions-review/components/SummaryLoader";
import { ReviewLoading } from "@/features/submissions-review/components/ReviewLoading";

export const metadata: Metadata = { title: "Reasoning summary" };

type PageParams = PageProps<"/professor/submissions/[submissionId]">;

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
  const { submissionId } = await params;
  return <SummaryLoader submissionId={submissionId} />;
}
