import { MOCK_REVIEW_ASSIGNMENT_ID, MOCK_REVIEW_ASSIGNMENT_TITLE } from "@/features/submissions-review/mock-submissions";

import type { AssignmentOverview, ClassInsights } from "./types";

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

const SAMPLE_INSIGHTS: ClassInsights = {
  scope: "assignment",
  id: MOCK_REVIEW_ASSIGNMENT_ID,
  title: MOCK_REVIEW_ASSIGNMENT_TITLE,
  students: 9,
  misconceptions: [
    { label: "Thought uppercase vowels don't count", count: 5, of: 9, submission_ids: ["sub-1", "sub-2", "sub-3"] },
    { label: "Counted y as a vowel", count: 3, of: 9, submission_ids: ["sub-2"] },
    { label: "Expected an empty string to raise an error", count: 2, of: 9, submission_ids: ["sub-1"] },
  ],
  ai_use: {
    suggestions: { accepted: 14, changed: 9, rejected: 4 },
    verdicts: { correct: 4, partly_correct: 4, incorrect: 1 },
    messages_per_student: [
      { label: "0", students: 1 },
      { label: "1–5", students: 4 },
      { label: "6–15", students: 3 },
      { label: "16+", students: 1 },
    ],
  },
  confidence: [
    { confidence: 1, priority: { routine: 0, worth_reviewing: 1, needs_conversation: 0 } },
    { confidence: 2, priority: { routine: 1, worth_reviewing: 1, needs_conversation: 0 } },
    { confidence: 3, priority: { routine: 2, worth_reviewing: 0, needs_conversation: 0 } },
    { confidence: 4, priority: { routine: 1, worth_reviewing: 1, needs_conversation: 0 } },
    { confidence: 5, priority: { routine: 1, worth_reviewing: 0, needs_conversation: 1 } },
  ],
};

/** The sample assignment's class insights, or null for anything else. */
export function getMockInsights(scope: ClassInsights["scope"], id: string): ClassInsights | null {
  return scope === "assignment" && id === MOCK_REVIEW_ASSIGNMENT_ID ? SAMPLE_INSIGHTS : null;
}
