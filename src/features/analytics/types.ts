import type { EvaluationVerdict, ReviewPriority, Step } from "@/lib/constants";

// The professor analytics (frontend #102), as proposed for backend #87. Class-level numbers only,
// except the attention list. Anything computed from fewer than MIN_STUDENTS students comes back
// null, and the screens say so instead of showing it. No cheating score, no ranking of students.

/** Aggregates over fewer students than this are hidden (backend #87's rule). */
export const MIN_STUDENTS = 5;

/** A submission whose reasoning summary asks for a look, with the summary's reasons. */
export interface ReviewAttention {
  kind: "review";
  submission_id: string;
  student_name: string;
  assignment_id: string;
  assignment_title: string;
  review_priority: Exclude<ReviewPriority, "routine">;
  reasons: string[];
}

/** A published assignment due within 48 hours that some enrolled students haven't started. */
export interface DueSoonAttention {
  kind: "due_soon";
  assignment_id: string;
  assignment_title: string;
  course_title: string;
  due_at: string;
  enrolled: number;
  not_started: number;
}

/** An assignment still in draft, so students can't see it. */
export interface DraftAttention {
  kind: "draft";
  assignment_id: string;
  assignment_title: string;
  course_title: string;
}

/** Submitted work whose reasoning summary couldn't be written (the model was down). */
export interface SummaryFailedAttention {
  kind: "summary_failed";
  submission_id: string;
  student_name: string;
  assignment_id: string;
  assignment_title: string;
}

export type AttentionItem = ReviewAttention | DueSoonAttention | DraftAttention | SummaryFailedAttention;

/** GET /professor/attention: across the professor's courses, most urgent first. */
export interface AttentionOut {
  items: AttentionItem[];
}

/** How far students have got: counts of enrolled students who reached each point. */
export interface ProgressFunnel {
  enrolled: number;
  started: number;
  attempt_done: number;
  revised: number;
  submitted: number;
}

/** One question across the class. Each figure is null when too few students are behind it. */
export interface QuestionOverview {
  question_id: string;
  position: number;
  /** Share of test runs that passed, 0 to 1; null without tests. */
  test_pass_rate: number | null;
  /** Share of students whose answer changed in revision, 0 to 1. */
  changed_in_revision: number | null;
  /** How many tutor messages named this question. */
  tutor_mentions: number;
}

/** GET /assignments/{id}/overview. */
export interface AssignmentOverview {
  assignment_id: string;
  title: string;
  due_at: string | null;
  funnel: ProgressFunnel;
  /** Students currently on each step (not started students aren't counted). */
  on_step: Record<Step, number>;
  /** Review priority of written summaries. Null under MIN_STUDENTS. */
  review_priority: Record<ReviewPriority, number> | null;
  /** Submissions in on time and late, against due_at. Null without a due date or under MIN_STUDENTS. */
  timing: { on_time: number; late: number } | null;
  questions: QuestionOverview[];
  /** Median seconds spent in each step, from work sessions. Null under MIN_STUDENTS. */
  median_seconds_per_step: Record<Step, number> | null;
}

/** A misconception several students shared, grouped across their reasoning summaries. */
export interface Misconception {
  label: string;
  count: number;
  /** Students whose summaries were grouped. */
  of: number;
  /** The submissions behind it, so the professor can read them. */
  submission_ids: string[];
}

/** How the class used the AI. */
export interface AIUse {
  suggestions: { accepted: number; changed: number; rejected: number };
  verdicts: Record<EvaluationVerdict, number>;
  /** Tutor messages per student, as counts of students in buckets such as "0", "1–5", "6–15", "16+". */
  messages_per_student: { label: string; students: number }[];
}

/** Students at each confidence level (1 to 5), split by the review priority their summary got. */
export interface ConfidenceRow {
  confidence: number;
  priority: Record<ReviewPriority, number>;
}

/** GET /courses/{id}/insights and GET /assignments/{id}/insights. */
export interface ClassInsights {
  scope: "course" | "assignment";
  id: string;
  title: string;
  /** Students with a written summary: the numbers below come from them. */
  students: number;
  misconceptions: Misconception[] | null;
  ai_use: AIUse | null;
  confidence: ConfidenceRow[] | null;
}
