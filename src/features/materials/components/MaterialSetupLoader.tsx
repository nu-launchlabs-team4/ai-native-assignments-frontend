"use client";

import { useCallback } from "react";

import { AnalyticsSection } from "@/features/analytics/components/AnalyticsSection";
import { ReviewLayout } from "@/features/submissions-review/components/ReviewLayout";
import { ROUTES } from "@/lib/constants";

import { materialsClient } from "../materials-client";
import { MaterialSetup } from "./MaterialSetup";

/** Loads one of the professor's materials in the browser, then shows its review page. */
export function MaterialSetupLoader({ materialId }: { materialId: string }) {
  const load = useCallback(() => materialsClient.get(materialId), [materialId]);

  return (
    <AnalyticsSection
      load={load}
      errorMessage="Couldn't load this material."
      loadingLabel="Loading the material…"
      notFound={
        <ReviewLayout backHref={ROUTES.PROFESSOR} backLabel="Professor dashboard" eyebrow="Course material" title="Material not found">
          <p className="text-body text-muted">It may have been deleted, or it belongs to another professor.</p>
        </ReviewLayout>
      }
    >
      {(material) => <MaterialSetup initialMaterial={material} client={materialsClient} />}
    </AnalyticsSection>
  );
}
