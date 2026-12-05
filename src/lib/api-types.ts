import type { components } from "./api-schema";

// The backend's response schemas, generated from its OpenAPI schema into api-schema.ts
// (run `npm run api-types` after the backend changes). Feature code imports these names,
// so a renamed or removed field fails the type check instead of breaking a page.

type Schemas = components["schemas"];

/** A course as its professor sees it, with the code students join with. */
export type CourseOut = Schemas["CourseOut"];

/** One question. `position` is 1-based; `language` is a Monaco id, set only for code questions. */
export type QuestionOut = Schemas["QuestionOut"];

/** An assignment with its questions. `published_at` is null while it's a draft. */
export type AssignmentOut = Schemas["AssignmentOut"];

/** An assignment in its course's list, with how many students are working on it and have submitted. */
export type AssignmentListItem = Schemas["AssignmentListItem"];

/** The settings a professor chooses for an assignment: AI use, rubric points and running tests. */
export type AssignmentSettings = Pick<
  AssignmentOut,
  | "ai_policy"
  | "help_level"
  | "final_check"
  | "rubric_points_visible"
  | "test_runs_enabled"
  | "question_help"
  | "evaluate_step"
>;

/** One rubric criterion. `points` is null for students when the professor hides points. */
export type RubricCriterionOut = Schemas["RubricCriterionOut"];

/** One follow-up question and the student's answer (step 5). */
export type InterviewAnswer = Schemas["InterviewAnswer"];

/** A published assignment in one of the student's courses, with their progress (null until opened). */
export type StudentAssignmentOut = Schemas["StudentAssignmentOut"];

/** The course a student just joined. It never includes the join code. */
export type EnrollmentOut = Schemas["EnrollmentOut"];

/** A student's submission, with the assignment and its questions so the workspace needs one request. */
export type SubmissionOut = Schemas["SubmissionOut"];

/** Answers keyed by question id. Math answers are LaTeX lines separated by "\n". */
export type AnswerMap = SubmissionOut["attempt_answers"];

/** The signed-in account. The role comes from the backend, never from the client. */
export type UserOut = Schemas["UserOut"];

/** The sign-up result. `user` is null while the email waits to be confirmed. */
export type SignupOut = Schemas["SignupOut"];

/** A file just uploaded for a file question. Add it to the answer to keep it. */
export type UploadedFileOut = Schemas["UploadedFileOut"];

/** A link that opens a private answer file for a few minutes. */
export type FileLinkOut = Schemas["FileLinkOut"];

/** One run of a code project's tests in the sandbox: each test's outcome and the output. */
export type TestRunOut = Schemas["TestRunOut"];

/** One test in a run, such as "JsonStringTest.equalStringsAreEqual()". */
export type CaseResultOut = Schemas["CaseResultOut"];

/** The submissions to one of the professor's assignments, for the review table. */
export type AssignmentSubmissionsOut = Schemas["AssignmentSubmissionsOut"];

/** One submission for its professor, with the reasoning summary once it's written. */
export type SubmissionReviewOut = Schemas["SubmissionReviewOut"];

/** Everything a student did on a submission, oldest first. */
export type SubmissionTrailOut = Schemas["SubmissionTrailOut"];

/** The one-screen reasoning summary: a review priority with reasons, never a score. */
export type ReasoningSummaryOut = Schemas["ReasoningSummary"];


/** A lecture PDF read into topics. `status` says whether it's still being read; `published_at` is null while it's a draft. */
export type MaterialListItem = Schemas["MaterialListItem"];

/** A course material with its topics, empty until the PDF has been read. */
export type MaterialOut = Schemas["MaterialOut"];

/** One topic of a material: Markdown content, its pages in the PDF and its practice questions. */
export type TopicOut = Schemas["TopicOut"];

/** A question students can check themselves with, and its short answer. */
export type PracticeQuestion = Schemas["PracticeQuestion"];

/** The professor's edits to a material: its title and every topic, in order. */
export type MaterialUpdate = Schemas["MaterialUpdate"];

/** A short-lived link to a material's original PDF. */
export type PdfLinkOut = Schemas["PdfLinkOut"];

/** One of the student's courses, with how many materials are published in it. */
export type StudentCourseOut = Schemas["StudentCourseOut"];

/** What a student sends the materials tutor: the question, the passage they selected and its topic. */
export type MaterialChatIn = Schemas["MaterialChatIn"];

/** The materials tutor's reply. */
export type MaterialChatOut = Schemas["MaterialChatOut"];

/** One message in a student's conversation about a material. Student messages keep their quote. */
export type MaterialChatMessageOut = Schemas["MaterialChatMessageOut"];

/** The student's own conversation about a material, oldest first. */
export type MaterialChatHistoryOut = Schemas["MaterialChatHistoryOut"];
