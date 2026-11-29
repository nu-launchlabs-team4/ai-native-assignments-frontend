"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

import { assignmentSetupRoute } from "@/lib/constants";

import { MOCK_COURSE_ID } from "../mock-draft";
import type { SetupAssignment } from "../types";
import { uploadPdf } from "../upload-pdf";
import { AssignmentSetup } from "./AssignmentSetup";
import { PdfUpload } from "./PdfUpload";
import { SetupTopBar } from "./SetupTopBar";

/** Setting up a new assignment: choose the PDF, then review the draft made from it. */
export function NewAssignment({ courseId }: { courseId: string }) {
  const router = useRouter();
  // The sample course's draft stays in the browser; a real one already exists on the backend.
  const [sampleDraft, setSampleDraft] = useState<SetupAssignment | null>(null);

  if (sampleDraft) {
    return <AssignmentSetup initialAssignment={sampleDraft} />;
  }

  async function upload(file: File) {
    const draft = await uploadPdf(courseId, file);
    if (courseId === MOCK_COURSE_ID) {
      setSampleDraft(draft);
    } else {
      // The draft has its own address, so a reload or a bookmark finds it.
      router.replace(assignmentSetupRoute(draft.id));
    }
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-8 sm:px-8 sm:py-10">
      <SetupTopBar />
      <header className="flex flex-col gap-2">
        <p className="text-callout text-muted">Set up assignment</p>
        <h1 className="text-large-title">Upload your assignment PDF</h1>
        <p className="text-body text-muted">
          We find each question and its answer type. You review and edit everything before students see it.
        </p>
      </header>
      <PdfUpload onUpload={upload} />
    </main>
  );
}
