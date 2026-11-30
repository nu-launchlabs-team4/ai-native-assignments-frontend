import type { components } from "@/lib/api-schema";

// The professor analytics (backend #87), generated from the backend's schema. Class-level
// numbers only, except the attention list. Anything computed from fewer than MIN_STUDENTS
// students comes back null, and the screens say so. No cheating score, no ranking of students.

type Schemas = components["schemas"];

/** Aggregates over fewer students than this are hidden (the backend's MIN_STUDENTS_FOR_AGGREGATES). */
export const MIN_STUDENTS = 5;

/** A submission whose reasoning summary asks for a look, with the summary's reasons. */
export type ReviewAttention = Schemas["ReviewAttention"];

/** A published assignment due within 48 hours that some enrolled students haven't started. */
export type DueSoonAttention = Schemas["DueSoonAttention"];

/** An assignment still in draft, so students can't see it. */
export type DraftAttention = Schemas["DraftAttention"];

/** Submitted work whose reasoning summary couldn't be written (the model was down). */
export type SummaryFailedAttention = Schemas["SummaryFailedAttention"];

/** GET /professor/attention: across the professor's courses, most urgent first. */
export type AttentionOut = Schemas["AttentionOut"];

export type AttentionItem = AttentionOut["items"][number];

/** GET /assignments/{id}/overview: progress, review priority, timing, each question, time per step. */
export type AssignmentOverview = Schemas["AssignmentOverviewOut"];

/** One question across the class. `test_pass_rate` and `changed_in_revision` are 0 to 1, or null. */
export type QuestionOverview = Schemas["QuestionOverview"];

/** GET /courses/{id}/insights and GET /assignments/{id}/insights. */
export type ClassInsights = Schemas["ClassInsightsOut"];

/** A misconception several students shared, with the submissions behind it. */
export type Misconception = Schemas["MisconceptionOut"];

/** How the class used the AI: suggestions, verdicts, and tutor messages per student. */
export type AIUse = Schemas["AIUseOut"];

/** Students at one confidence level (1 to 5), by the review priority their summary got. */
export type ConfidenceRow = Schemas["ConfidenceRow"];
