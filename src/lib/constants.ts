// Must stay in sync with app/core/constants.py in the backend repo
// (nu-launchlabs-team4/ai-native-assignments-backend). Change both together.

export const Step = {
  ATTEMPT: "attempt",
  FEEDBACK: "feedback",
  EVALUATE: "evaluate",
  REVISE: "revise",
  EXPLAIN: "explain"
} as const;
export type Step = typeof Step[keyof typeof Step];

/** The five steps in the order a student works through them. */
export const STEP_ORDER: readonly Step[] = [
  Step.ATTEMPT,
  Step.FEEDBACK,
  Step.EVALUATE,
  Step.REVISE,
  Step.EXPLAIN
];

export const STEP_LABELS: Record<Step, string> = {
  [Step.ATTEMPT]: "Attempt",
  [Step.FEEDBACK]: "Feedback",
  [Step.EVALUATE]: "Evaluate",
  [Step.REVISE]: "Revise",
  [Step.EXPLAIN]: "Explain"
};

/** How a question is answered. The PDF parser detects it, and the professor can correct it. */
export const AnswerType = {
  CODE: "code",
  TEXT: "text",
  MATH: "math",
  // One or more labelled links, such as a deployed app and its source repository.
  LINK: "link",
  // Files the student attaches: a photo of a diagram, a PDF of their working, a screenshot.
  FILE: "file",
  // A directed graph drawn in the browser: a precedence graph or a waits-for graph.
  GRAPH: "graph",
  // Several code files in one answer, such as a package of classes and their tests.
  CODE_PROJECT: "code_project"
} as const;
export type AnswerType = typeof AnswerType[keyof typeof AnswerType];

export const ANSWER_TYPE_LABELS: Record<AnswerType, string> = {
  [AnswerType.CODE]: "Code",
  [AnswerType.TEXT]: "Written",
  [AnswerType.MATH]: "Math",
  [AnswerType.LINK]: "Links",
  [AnswerType.FILE]: "Files",
  [AnswerType.GRAPH]: "Graph",
  [AnswerType.CODE_PROJECT]: "Project"
};

/** The links a new link question asks for, which the professor can rename. */
export const DEFAULT_LINK_LABELS = ["Deployed app", "Source repository"] as const;
/** The backend's limits for link questions (MAX_LINKS_PER_QUESTION, MAX_LINK_LABEL_CHARS, MAX_URL_CHARS). */
export const MAX_LINKS_PER_QUESTION = 5;
export const MAX_LINK_LABEL_CHARS = 60;
export const MAX_URL_CHARS = 2000;
/** The backend's limits for file questions (MAX_FILES_PER_ANSWER, MAX_FILE_CAPTION_CHARS); each file up to MAX_PDF_MB. */
export const MAX_FILES_PER_ANSWER = 5;
export const MAX_FILE_CAPTION_CHARS = 300;
/** The backend's limits for graph questions (MAX_GRAPH_NODES, MAX_GRAPH_EDGES and the label lengths). */
export const MAX_GRAPH_NODES = 26;
export const MAX_GRAPH_EDGES = 100;
export const MAX_GRAPH_NODE_LABEL_CHARS = 20;
export const MAX_GRAPH_EDGE_LABEL_CHARS = 40;
/** The backend's limits for code projects (MAX_PROJECT_FILES, MAX_PROJECT_PATH_CHARS). */
export const MAX_PROJECT_FILES = 50;
export const MAX_PROJECT_PATH_CHARS = 200;
/** The backend's PROJECT_PATH_PATTERN: names of letters, digits, - and _ joined by single dots, / between folders. */
export const PROJECT_PATH_PATTERN = /^[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*(?:\/[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*)*$/;
/** The code project languages whose tests can run in the sandbox (backend TEST_RUN_LANGUAGES). */
export const TEST_RUN_LANGUAGES: readonly string[] = ["java", "python"];

/** How a run of the student's tests ended (backend RunStatus). */
export const RunStatus = {
  PASSED: "passed",
  FAILED: "failed",
  NO_TESTS: "no_tests",
  ERROR: "error",
  TIMED_OUT: "timed_out",
} as const;
export type RunStatus = typeof RunStatus[keyof typeof RunStatus];

/** One test's result in a run (backend CaseOutcome). */
export const CaseOutcome = {
  PASSED: "passed",
  FAILED: "failed",
  SKIPPED: "skipped",
} as const;
export type CaseOutcome = typeof CaseOutcome[keyof typeof CaseOutcome];

/** The most points an assignment can be worth (backend MAX_ASSIGNMENT_POINTS). */
export const MAX_ASSIGNMENT_POINTS = 10_000;

/** The backend's limits for a question's rubric (MAX_RUBRIC_*). */
export const MAX_RUBRIC_CRITERIA = 20;
export const MAX_RUBRIC_TITLE_CHARS = 120;
export const MAX_RUBRIC_DESCRIPTION_CHARS = 1000;
export const MAX_RUBRIC_POINTS = 1000;
/** What the file picker offers. The backend checks the file's content, not this. */
export const ANSWER_FILE_ACCEPT = "application/pdf,image/png,image/jpeg,.pdf,.png,.jpg,.jpeg";

export const AIPolicy = {
  PROHIBITED: "prohibited",
  PERMITTED: "permitted",
  EXPECTED: "expected"
} as const;
export type AIPolicy = typeof AIPolicy[keyof typeof AIPolicy];

export const HelpLevel = {
  HINTS: "hints",
  APPROACH: "approach",
  CONCEPTS: "concepts"
} as const;
export type HelpLevel = typeof HelpLevel[keyof typeof HelpLevel];

export const FinalCheck = {
  AI_INTERVIEW: "ai_interview",
  QUESTIONNAIRE: "questionnaire"
} as const;
export type FinalCheck = typeof FinalCheck[keyof typeof FinalCheck];

export const ReviewPriority = {
  ROUTINE: "routine",
  WORTH_REVIEWING: "worth_reviewing",
  NEEDS_CONVERSATION: "needs_conversation"
} as const;
export type ReviewPriority = typeof ReviewPriority[keyof typeof ReviewPriority];

/** Largest PDF a professor can upload, in megabytes. */
export const MAX_PDF_MB = 10;

/** The backend's limits on an assignment (app/assignments/schemas.py). */
export const MAX_ASSIGNMENT_TITLE_CHARS = 200;
export const MAX_QUESTIONS = 100;

/** Where a course material is: being read into topics, ready to review, or reading failed. */
export const MaterialStatus = {
  PROCESSING: "processing",
  READY: "ready",
  FAILED: "failed"
} as const;
export type MaterialStatus = typeof MaterialStatus[keyof typeof MaterialStatus];

/** The backend's limits on a course material (app/core/constants.py, app/materials/schemas.py). */
export const MATERIAL_MAX_PAGES = 100;
/** The backend reads a PDF this many pages at a time, so progress moves in these steps. */
export const MATERIAL_PAGES_PER_CHUNK = 8;
export const MAX_MATERIAL_TITLE_CHARS = 200;
export const MAX_MATERIAL_TOPICS = 60;
export const MAX_MATERIAL_TOPIC_CHARS = 20_000;
export const MAX_PRACTICE_PER_TOPIC = 3;
export const MAX_PRACTICE_CHARS = 1000;
/** The longest passage a student can ask the tutor about at once (MAX_QUOTE_CHARS). */
export const MAX_QUOTE_CHARS = 2000;

/** How often the material page checks on a PDF being read into topics. */
export const MATERIAL_POLL_INTERVAL_MS = 3000;

export const Role = {
  STUDENT: "student",
  PROFESSOR: "professor"
} as const;
export type Role = typeof Role[keyof typeof Role];

export const SubmissionStatus = {
  IN_PROGRESS: "in_progress",
  SUBMITTED: "submitted"
} as const;
export type SubmissionStatus = typeof SubmissionStatus[keyof typeof SubmissionStatus];

/** How the student judged the AI's feedback in the evaluate step. */
export const EvaluationVerdict = {
  CORRECT: "correct",
  PARTLY_CORRECT: "partly_correct",
  INCORRECT: "incorrect"
} as const;
export type EvaluationVerdict = typeof EvaluationVerdict[keyof typeof EvaluationVerdict];

/** The student's confidence in their attempt, from 1 (not sure) to 5 (very sure). */
export const CONFIDENCE_MIN = 1;
export const CONFIDENCE_MAX = 5;

export const MAX_APPROACH_NOTE_CHARS = 1000;
/** Mirrors MAX_TEST_CASE_CHARS in the backend's app/submissions/schemas.py: the evaluate step's reason. */
export const MAX_TEST_CASE_CHARS = 10_000;
/** Mirrors the backend's limits for step 5: one interview answer, and the AI use declaration. */
export const MAX_INTERVIEW_ANSWER_CHARS = 10_000;
export const MAX_AI_DECLARATION_CHARS = 5_000;

// Frontend-only values below.

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  [SubmissionStatus.IN_PROGRESS]: "In progress",
  [SubmissionStatus.SUBMITTED]: "Submitted"
};

export const EVALUATION_VERDICT_LABELS: Record<EvaluationVerdict, string> = {
  [EvaluationVerdict.CORRECT]: "Correct",
  [EvaluationVerdict.PARTLY_CORRECT]: "Partly correct",
  [EvaluationVerdict.INCORRECT]: "Incorrect"
};

export const REVIEW_PRIORITY_LABELS: Record<ReviewPriority, string> = {
  [ReviewPriority.ROUTINE]: "Routine",
  [ReviewPriority.WORTH_REVIEWING]: "Worth reviewing",
  [ReviewPriority.NEEDS_CONVERSATION]: "Needs a conversation"
};

export const AI_POLICY_LABELS: Record<AIPolicy, string> = {
  [AIPolicy.PROHIBITED]: "Prohibited",
  [AIPolicy.PERMITTED]: "Permitted",
  [AIPolicy.EXPECTED]: "Expected"
};

export const HELP_LEVEL_LABELS: Record<HelpLevel, string> = {
  [HelpLevel.HINTS]: "Hints only",
  [HelpLevel.APPROACH]: "Feedback on approach",
  [HelpLevel.CONCEPTS]: "Concept explanations"
};

export const FINAL_CHECK_LABELS: Record<FinalCheck, string> = {
  [FinalCheck.AI_INTERVIEW]: "AI follow-up interview",
  [FinalCheck.QUESTIONNAIRE]: "Fixed questionnaire"
};

/** Languages a professor can pick for a code question. Ids are Monaco language ids. */
export const CODE_LANGUAGES = [
  { id: "python", label: "Python" },
  { id: "java", label: "Java" },
  { id: "javascript", label: "JavaScript" },
  { id: "typescript", label: "TypeScript" },
  { id: "c", label: "C" },
  { id: "cpp", label: "C++" }
] as const;

/** Language a question gets when the professor switches it to code. */
export const DEFAULT_CODE_LANGUAGE = "python";

export const ROUTES = {
  HOME: "/",
  LOGIN: "/login",
  SIGNUP: "/signup",
  FORGOT_PASSWORD: "/forgot-password",
  // The reset email's link opens this page (set in Supabase's Reset Password email template).
  RESET_PASSWORD: "/reset-password",
  STUDENT: "/student",
  PROFESSOR: "/professor",
  PROFESSOR_NEW_ASSIGNMENT: "/professor/assignments/new",
  PROFILE: "/profile",
  STATUS: "/status",
} as const;

/** The professor dashboard's tabs. The open one is kept in `?tab=`; the overview has none. */
export const DashboardTab = {
  OVERVIEW: "overview",
  ASSIGNMENTS: "assignments",
  COURSES: "courses",
  ATTENTION: "attention",
} as const;
export type DashboardTab = (typeof DashboardTab)[keyof typeof DashboardTab];

export const DASHBOARD_TAB_PARAM = "tab";

/** A dashboard tab's address: "/professor?tab=courses", or "/professor" for the overview. */
export function professorDashboardRoute(tab: DashboardTab): string {
  return tab === DashboardTab.OVERVIEW ? ROUTES.PROFESSOR : `${ROUTES.PROFESSOR}?${DASHBOARD_TAB_PARAM}=${tab}`;
}

/** Where a role lands after logging in. */
export function homeRouteFor(role: Role): string {
  return role === Role.PROFESSOR ? ROUTES.PROFESSOR : ROUTES.STUDENT;
}

/** The login page, returning to `next` afterwards. */
export function loginRoute(next?: string): string {
  return next ? `${ROUTES.LOGIN}?next=${encodeURIComponent(next)}` : ROUTES.LOGIN;
}

/** URL of the student workspace for one assignment. */
export function studentAssignmentRoute(assignmentId: string): string {
  return `${ROUTES.STUDENT}/assignments/${encodeURIComponent(assignmentId)}`;
}

/** URL of the submissions table for one of the professor's assignments. */
export function assignmentSubmissionsRoute(assignmentId: string): string {
  return `${ROUTES.PROFESSOR}/assignments/${encodeURIComponent(
    assignmentId
  )}/submissions`;
}

/** URL of the reasoning summary for one submission. */
export function submissionSummaryRoute(submissionId: string): string {
  return `${ROUTES.PROFESSOR}/submissions/${encodeURIComponent(submissionId)}`;
}

/** URL of the full trail for one submission. */
export function submissionTrailRoute(submissionId: string): string {
  return `${submissionSummaryRoute(submissionId)}/trail`;
}

/** URL of one of the professor's assignments: a draft's setup, or a published one's details. */
export function assignmentSetupRoute(assignmentId: string): string {
  return `${ROUTES.PROFESSOR}/assignments/${encodeURIComponent(assignmentId)}`;
}

/** URL of the PDF upload that starts a new assignment in one course. */
export function newAssignmentRoute(courseId: string): string {
  return `${ROUTES.PROFESSOR_NEW_ASSIGNMENT}?course=${encodeURIComponent(courseId)}`;
}

/** URL of the class insights across one of the professor's courses. */
export function courseInsightsRoute(courseId: string): string {
  return `${ROUTES.PROFESSOR}/courses/${encodeURIComponent(courseId)}/insights`;
}

/** URL of one course's materials: the lecture PDFs read into topics. */
export function courseMaterialsRoute(courseId: string): string {
  return `${ROUTES.PROFESSOR}/courses/${encodeURIComponent(courseId)}/materials`;
}

/** URL of the professor's review page for one course material. */
export function materialSetupRoute(materialId: string): string {
  return `${ROUTES.PROFESSOR}/materials/${encodeURIComponent(materialId)}`;
}

/** URL of one of the student's courses: its published materials. */
export function studentCourseRoute(courseId: string): string {
  return `${ROUTES.STUDENT}/courses/${encodeURIComponent(courseId)}`;
}

/** URL of the reader for one course material, with the AI tutor beside it. */
export function studentMaterialRoute(materialId: string): string {
  return `${ROUTES.STUDENT}/materials/${encodeURIComponent(materialId)}`;
}

/** URL of the work sessions timeline for one submission. */
export function submissionSessionsRoute(submissionId: string): string {
  return `${submissionSummaryRoute(submissionId)}/sessions`;
}

/** How often the workspace saves changed answers. */
export const AUTOSAVE_INTERVAL_MS = 30_000;

export const API_PATHS = {
  HEALTH: "/health",
  ASSIGNMENTS: "/assignments",
  COURSES: "/courses",
  SUBMISSIONS: "/submissions",
  STUDENT_ASSIGNMENTS: "/student/assignments",
  COURSES_JOIN: "/courses/join",
  SESSIONS: "/sessions",
  AUTH_SIGNUP: "/auth/signup",
  AUTH_LOGIN: "/auth/login",
  AUTH_LOGOUT: "/auth/logout",
  AUTH_REFRESH: "/auth/refresh",
  AUTH_ME: "/auth/me",
  AUTH_FORGOT_PASSWORD: "/auth/forgot-password",
  AUTH_RESET_PASSWORD: "/auth/reset-password",
  AUTH_RESEND_CONFIRMATION: "/auth/resend-confirmation",
  // The tutor chat is per submission: POST /ai/submissions/{id}/chat (see features/chat/api.ts).
  AI_SUBMISSIONS: "/ai/submissions",
  // Analytics (backend #87): the attention list, then /assignments/{id}/overview and
  // /courses/{id}/insights (or /assignments/{id}/insights) through analytics-client.ts.
  PROFESSOR_ATTENTION: "/professor/attention",
  OVERVIEW: "/overview",
  INSIGHTS: "/insights",
  // Course materials: GET/POST /courses/{id}/materials, then /materials/{id} and its actions.
  MATERIALS: "/materials",
  STUDENT_COURSES: "/student/courses",
} as const;

export const ChatRole = {
  STUDENT: "student",
  ASSISTANT: "assistant"
} as const;
export type ChatRole = typeof ChatRole[keyof typeof ChatRole];

export const CHAT_MAX_MESSAGE_LENGTH = 4000;

// Names of the httpOnly cookies the backend sets (backend issue #4). The
// frontend only checks that one exists. It never reads or verifies the value.
export const SESSION_COOKIES = ["access_token", "refresh_token"] as const;

/** localStorage key that remembers a light or dark choice. Absent means "follow the device". */
export const THEME_STORAGE_KEY = "theme";

export const DARK_SCHEME_QUERY = "(prefers-color-scheme: dark)";
