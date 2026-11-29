import type { Metadata } from "next";

import { ShellPage } from "@/features/app-shell/components/ShellPage";
import { ProfessorDashboard } from "@/features/professor-dashboard/components/ProfessorDashboard";

export const metadata: Metadata = { title: "Professor" };

export default function ProfessorPage() {
  return (
    <ShellPage
      title="Courses"
      description="Add a course, upload an assignment PDF into it, and come back to your drafts. Published assignments open their submissions."
    >
      <ProfessorDashboard />
    </ShellPage>
  );
}
