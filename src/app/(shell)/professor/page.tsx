import type { Metadata } from "next";
import { Suspense } from "react";

import { ShellPage } from "@/features/app-shell/components/ShellPage";
import { ProfessorDashboard } from "@/features/professor-dashboard/components/ProfessorDashboard";

export const metadata: Metadata = { title: "Professor" };

export default function ProfessorPage() {
  return (
    <ShellPage
      wide
      title="Dashboard"
      description="Everything on the overview, or one section at a time. Drafts open their setup; published assignments open their submissions."
    >
      {/* The dashboard reads ?tab= from the address bar, which is only known in the browser. */}
      <Suspense fallback={<div className="h-96 rounded-lg bg-line motion-safe:animate-pulse" />}>
        <ProfessorDashboard />
      </Suspense>
    </ShellPage>
  );
}
