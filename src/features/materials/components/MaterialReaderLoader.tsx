"use client";

import { useCallback } from "react";

import { AnalyticsSection } from "@/features/analytics/components/AnalyticsSection";
import { ReviewLayout } from "@/features/submissions-review/components/ReviewLayout";
import { ROUTES } from "@/lib/constants";

import { studentMaterialsClient } from "../materials-client";
import { MaterialReader } from "./MaterialReader";

/** Loads a published material in the browser, then opens the reader. */
export function MaterialReaderLoader({ materialId }: { materialId: string }) {
  const load = useCallback(() => studentMaterialsClient.get(materialId), [materialId]);

  return (
    <AnalyticsSection
      load={load}
      errorMessage="Couldn't load this material."
      loadingLabel="Loading the material…"
      notFound={
        <ReviewLayout backHref={ROUTES.STUDENT} backLabel="Home" eyebrow="Course material" title="Material not found">
          <p className="text-body text-muted">
            It may have been removed, or it&apos;s in a course you haven&apos;t joined.
          </p>
        </ReviewLayout>
      }
    >
      {(material) => <MaterialReader material={material} client={studentMaterialsClient} />}
    </AnalyticsSection>
  );
}
