import { apiFetch } from "@/lib/api";
import { API_PATHS } from "@/lib/constants";

import { MOCK_COURSE_ID, MOCK_DRAFT } from "./mock-draft";
import type { SetupAssignment } from "./types";

const MOCK_PARSE_DELAY_MS = 1200;

/**
 * Read the professor's PDF into a new draft with its questions. For a real course the backend
 * stores the PDF, finds each question and its answer type, and creates the draft
 * (POST /assignments/pdf, backend #8). The sample course runs a demo parse in the browser.
 */
export async function uploadPdf(courseId: string, file: File): Promise<SetupAssignment> {
  if (courseId === MOCK_COURSE_ID) {
    await new Promise((resolve) => setTimeout(resolve, MOCK_PARSE_DELAY_MS));
    return { ...MOCK_DRAFT, course_id: courseId, source_pdf: file.name };
  }
  const form = new FormData();
  form.append("course_id", courseId);
  form.append("file", file);
  return apiFetch<SetupAssignment>(`${API_PATHS.ASSIGNMENTS}/pdf`, { method: "POST", body: form });
}
