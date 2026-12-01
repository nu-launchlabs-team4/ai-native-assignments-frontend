import type { Metadata } from "next";

import { ShellPage } from "@/features/app-shell/components/ShellPage";
import { StudentHome } from "@/features/student-home/components/StudentHome";

export const metadata: Metadata = { title: "Student" };

export default function StudentPage() {
  return (
    <ShellPage wide title="Assignments" description="Pick up where you left off. Everything due soonest comes first.">
      <StudentHome />
    </ShellPage>
  );
}
