import { MOCK_REVIEW_ASSIGNMENT_ID, MOCK_REVIEW_ASSIGNMENT_TITLE } from "@/features/submissions-review/mock-submissions";

import type { AssignmentOverview } from "./types";

// TODO(dineshbachchani1234): keep for the sample only once backend #87 has the real numbers (#102).
// The sample assignment's analytics, so the screens can be shown without a course. A class of 24.
const SAMPLE_OVERVIEW: AssignmentOverview = {
  assignment_id: MOCK_REVIEW_ASSIGNMENT_ID,
  title: MOCK_REVIEW_ASSIGNMENT_TITLE,
  due_at: "2026-12-01T23:59:00Z",
  funnel: { enrolled: 24, started: 20, attempt_done: 17, revised: 12, submitted: 9 },
  on_step: { attempt: 3, feedback: 2, evaluate: 3, revise: 3, explain: 0 },
  review_priority: { routine: 5, worth_reviewing: 3, needs_conversation: 1 },
  timing: { on_time: 8, late: 1 },
  questions: [
    { question_id: "q1", position: 1, test_pass_rate: 0.72, changed_in_revision: 0.58, tutor_mentions: 31 },
    { question_id: "q2", position: 2, test_pass_rate: null, changed_in_revision: 0.33, tutor_mentions: 9 },
    { question_id: "q3", position: 3, test_pass_rate: null, changed_in_revision: 0.67, tutor_mentions: 22 },
  ],
  median_seconds_per_step: { attempt: 2460, feedback: 540, evaluate: 300, revise: 1320, explain: 600 },
};

/** The sample assignment's overview, or null for any other assignment. */
export function getMockOverview(assignmentId: string): AssignmentOverview | null {
  return assignmentId === MOCK_REVIEW_ASSIGNMENT_ID ? SAMPLE_OVERVIEW : null;
}
