import type {
  AssignmentSubmissionsOut,
  ReasoningSummaryOut,
  SubmissionReviewOut,
  SubmissionTrailOut,
} from "@/lib/api-types";

// The review screens' shapes, generated from the backend's schema (backend #12 and #13).

/** What the student did with one AI suggestion. */
export const SuggestionJudgment = {
  ACCEPTED: "accepted",
  CHANGED: "changed",
  REJECTED: "rejected",
} as const;
export type SuggestionJudgment = (typeof SuggestionJudgment)[keyof typeof SuggestionJudgment];

export const SUGGESTION_JUDGMENT_LABELS: Record<SuggestionJudgment, string> = {
  [SuggestionJudgment.ACCEPTED]: "Accepted",
  [SuggestionJudgment.CHANGED]: "Changed",
  [SuggestionJudgment.REJECTED]: "Rejected",
};

/** The submissions table for one assignment. */
export type AssignmentSubmissions = AssignmentSubmissionsOut;

/** One row of the submissions table. `review_priority` is null until the summary is written. */
export type SubmissionListItem = AssignmentSubmissionsOut["submissions"][number];

/** The one-screen reasoning summary from the design doc. Never holds a cheating score. */
export type ReasoningSummary = ReasoningSummaryOut;

export type ConceptSuggestions = ReasoningSummary["ai_suggestions"][number];

export type AISuggestion = ConceptSuggestions["suggestions"][number];

/** One submission for its professor, with the summary once it's written. */
export type SubmissionDetail = SubmissionReviewOut;

export const TrailEntryKind = {
  ATTEMPT: "attempt",
  CHAT: "chat",
  EVALUATION: "evaluation",
  REVISION: "revision",
  INTERVIEW: "interview",
  DECLARATION: "declaration",
} as const;
export type TrailEntryKind = (typeof TrailEntryKind)[keyof typeof TrailEntryKind];

/** The full trail (#12): everything the student did, oldest first. */
export type SubmissionTrail = SubmissionTrailOut;

/** One entry in the trail, told apart by `kind`. */
export type TrailEntry = SubmissionTrail["entries"][number];

/** One answer as saved: code as written, written answers as text, math as LaTeX lines. */
export type TrailAnswer = Extract<TrailEntry, { kind: "attempt" }>["answers"][number];

export type RevisedAnswer = Extract<TrailEntry, { kind: "revision" }>["answers"][number];
