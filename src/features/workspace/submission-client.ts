import { loadChatHistory, requestFirstFeedback } from "@/features/chat/api";
import type { ChatMessage } from "@/features/chat/types";
import { apiFetch } from "@/lib/api";
import type {
  AnswerMap,
  FileLinkOut,
  InterviewAnswer,
  SubmissionOut,
  TestRunOut,
  UploadedFileOut,
} from "@/lib/api-types";
import { API_PATHS, type EvaluationVerdict } from "@/lib/constants";

import { MOCK_ASSIGNMENT_ID } from "./mock-assignment";
import { mockSubmissionClient } from "./mock-submission-client";

export interface FinishAttemptBody {
  confidence: number;
  approach_note: string;
}

export interface EvaluationBody {
  verdict: EvaluationVerdict;
  /** A test case or example that backs up the verdict. */
  test_case: string;
}

export interface ExplanationBody {
  interview_answers: InterviewAnswer[];
  ai_declaration: string;
}

type SaveOptions = { keepalive?: boolean };

/** The submission calls the workspace makes. Every call returns the updated submission. */
export interface SubmissionClient {
  /** Start the student's submission, or get the one they already have. */
  start(assignmentId: string): Promise<SubmissionOut>;
  /** Save draft answers. Only the questions sent change. */
  saveAttemptAnswers(submissionId: string, answers: AnswerMap, options?: SaveOptions): Promise<SubmissionOut>;
  /** Submit the attempt: moves the submission to the feedback step. */
  finishAttempt(submissionId: string, body: FinishAttemptBody): Promise<SubmissionOut>;
  /** Judge the AI feedback. The revision starts as a copy of the attempt, in the revise step. */
  saveEvaluation(submissionId: string, body: EvaluationBody): Promise<SubmissionOut>;
  /** Save draft revision answers. Only the questions sent change; the attempt stays as it was. */
  saveRevisionAnswers(submissionId: string, answers: AnswerMap, options?: SaveOptions): Promise<SubmissionOut>;
  /** Go from the feedback straight to revising, when the professor turned the evaluate step off. */
  startRevision(submissionId: string): Promise<SubmissionOut>;
  /** Hand in the revision, with why each changed answer changed: moves to the explain step. */
  finishRevision(submissionId: string, reasons: Readonly<Record<string, string>>): Promise<SubmissionOut>;
  /** The tutor's first feedback on the attempt. Written once; asking again returns the same reply. */
  requestFirstFeedback(submissionId: string): Promise<ChatMessage>;
  /** The conversation with the AI tutor so far, oldest first. */
  getChatHistory(submissionId: string): Promise<ChatMessage[]>;
  /** Store a PDF, PNG or JPEG for a file question. The answer lists it afterwards. */
  uploadAnswerFile(submissionId: string, questionId: string, file: File): Promise<UploadedFileOut>;
  /** A link that opens one of the submission's files for a few minutes. */
  getFileLink(submissionId: string, path: string): Promise<string>;
  /** Run a saved code project's tests in the sandbox. Save the answer first. */
  runTests(submissionId: string, questionId: string): Promise<TestRunOut>;
  /** The submission's test runs, newest first. */
  listTestRuns(submissionId: string): Promise<TestRunOut[]>;
  /** Step 5's follow-up questions, generated from the student's own work. */
  getInterviewQuestions(submissionId: string): Promise<string[]>;
  /** Answer the follow-up questions and declare AI use. This submits the submission for good. */
  saveExplanation(submissionId: string, body: ExplanationBody): Promise<SubmissionOut>;
}

function submissionPath(submissionId: string, ...rest: string[]): string {
  return [API_PATHS.SUBMISSIONS, encodeURIComponent(submissionId), ...rest].join("/");
}

/** Talks to the backend's /submissions endpoints. */
export const apiSubmissionClient: SubmissionClient = {
  start: (assignmentId) =>
    apiFetch<SubmissionOut>(API_PATHS.SUBMISSIONS, {
      method: "POST",
      body: { assignment_id: assignmentId },
    }),
  saveAttemptAnswers: (submissionId, answers, options) =>
    apiFetch<SubmissionOut>(submissionPath(submissionId, "attempt", "answers"), {
      method: "PUT",
      body: { answers },
      // Lets the save finish even when the student closes the tab.
      keepalive: options?.keepalive,
    }),
  finishAttempt: (submissionId, body) =>
    apiFetch<SubmissionOut>(submissionPath(submissionId, "attempt"), { method: "POST", body }),
  saveEvaluation: (submissionId, body) =>
    apiFetch<SubmissionOut>(submissionPath(submissionId, "evaluation"), { method: "POST", body }),
  saveRevisionAnswers: (submissionId, answers, options) =>
    apiFetch<SubmissionOut>(submissionPath(submissionId, "revision", "answers"), {
      method: "PUT",
      body: { answers },
      keepalive: options?.keepalive,
    }),
  startRevision: (submissionId) =>
    apiFetch<SubmissionOut>(submissionPath(submissionId, "revision", "start"), { method: "POST" }),
  finishRevision: (submissionId, reasons) =>
    apiFetch<SubmissionOut>(submissionPath(submissionId, "revision"), { method: "POST", body: { reasons } }),
  requestFirstFeedback,
  getChatHistory: loadChatHistory,
  uploadAnswerFile: (submissionId, questionId, file) => {
    const form = new FormData();
    form.append("question_id", questionId);
    form.append("file", file);
    return apiFetch<UploadedFileOut>(submissionPath(submissionId, "files"), { method: "POST", body: form });
  },
  getFileLink: async (submissionId, path) =>
    (await apiFetch<FileLinkOut>(`${submissionPath(submissionId, "files", "link")}?path=${encodeURIComponent(path)}`)).url,
  runTests: (submissionId, questionId) =>
    apiFetch<TestRunOut>(submissionPath(submissionId, "test-runs"), {
      method: "POST",
      body: { question_id: questionId },
    }),
  listTestRuns: (submissionId) => apiFetch<TestRunOut[]>(submissionPath(submissionId, "test-runs")),
  // TODO(akashshetty1997): confirm this path and shape with backend #11 (interview questions).
  getInterviewQuestions: async (submissionId) =>
    (await apiFetch<{ questions: string[] }>(submissionPath(submissionId, "interview-questions"))).questions,
  saveExplanation: (submissionId, body) =>
    apiFetch<SubmissionOut>(submissionPath(submissionId, "explanation"), { method: "POST", body }),
};

/** The demo assignment runs in the browser. Every real assignment uses the backend. */
export function submissionClientFor(assignmentId: string): SubmissionClient {
  return assignmentId === MOCK_ASSIGNMENT_ID ? mockSubmissionClient : apiSubmissionClient;
}
