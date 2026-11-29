import { apiFetch } from "@/lib/api";
import { API_PATHS } from "@/lib/constants";

import { getMockSessions } from "./mock-sessions";
import { getMockSubmission, getMockSubmissions } from "./mock-submissions";
import { getMockTrail } from "./mock-trail";
import type { SubmissionSessions } from "./session-types";
import type { AssignmentSubmissions, SubmissionDetail, SubmissionTrail } from "./types";

function submissionPath(submissionId: string, ...rest: string[]): string {
  return [API_PATHS.SUBMISSIONS, encodeURIComponent(submissionId), ...rest].join("/");
}

/**
 * The professor's review calls (backend #12, #13 and #14). The sample assignment's data stays
 * in the browser, so the screens can be shown without a course; every real id uses the backend.
 */
export const reviewClient = {
  submissions: (assignmentId: string): Promise<AssignmentSubmissions> =>
    sampleOr(getMockSubmissions(assignmentId), () =>
      apiFetch<AssignmentSubmissions>(
        `${API_PATHS.ASSIGNMENTS}/${encodeURIComponent(assignmentId)}${API_PATHS.SUBMISSIONS}`,
      ),
    ),
  review: (submissionId: string): Promise<SubmissionDetail> =>
    sampleOr(getMockSubmission(submissionId), () => apiFetch<SubmissionDetail>(submissionPath(submissionId, "review"))),
  trail: (submissionId: string): Promise<SubmissionTrail> =>
    sampleOr(getMockTrail(submissionId), () => apiFetch<SubmissionTrail>(submissionPath(submissionId, "trail"))),
  sessions: (submissionId: string): Promise<SubmissionSessions> =>
    sampleOr(getMockSessions(submissionId), () =>
      apiFetch<SubmissionSessions>(submissionPath(submissionId).concat(API_PATHS.SESSIONS)),
    ),
  /** Write the reasoning summary again, such as when the model was down at submission. */
  writeSummary: (submissionId: string): Promise<SubmissionDetail> =>
    apiFetch<SubmissionDetail>(submissionPath(submissionId, "summary"), { method: "POST" }),
};

function sampleOr<T>(sample: T | null | undefined, load: () => Promise<T>): Promise<T> {
  return sample ? Promise.resolve(sample) : load();
}
