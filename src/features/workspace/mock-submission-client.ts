import { ApiError } from "@/lib/api";
import type { AnswerMap, SubmissionOut } from "@/lib/api-types";
import type { ChatMessage } from "@/features/chat/types";
import { ChatRole, Step, SubmissionStatus } from "@/lib/constants";

import { hasText } from "./map-submission";
import { getMockAssignment } from "./mock-assignment";
import type { SubmissionClient } from "./submission-client";

// Same messages and status codes as app/submissions/service.py, so the UI is
// exercised exactly as the real backend would exercise it.
const SUBMISSION_NOT_FOUND = "Submission not found";
const ASSIGNMENT_NOT_FOUND = "Assignment not found";
const UNANSWERED = "Answer every question before moving on";
const UNKNOWN_QUESTION = "An answer is for a question that isn't in this assignment";
const ALREADY_SUBMITTED = "This submission is already submitted";
const TESTS_OFF = "Running tests is off for this assignment";

// Stand-ins for backend #11's generated questions, written for the demo assignment.
const SAMPLE_INTERVIEW_QUESTIONS = [
  "Walk through what your count_vowels function does with the input \"Sky!\". What does it return, and why?",
  "What changed between your attempt and your revision, and what made you change it?",
  "Your T(n) simplifies to 5n + 5. What would the work look like if the function also counted consonants?",
];
const MOCK_DELAY_MS = 300;

// TODO(dineshbachchani1234): drop once backend #85 sends real locations (#101).
// One tutor reply in the sample, so clickable feedback can be tried without the backend.
const SAMPLE_FEEDBACK: ChatMessage = {
  id: "sample-feedback",
  role: ChatRole.ASSISTANT,
  content:
    "Good start. In **Question 1**, what does your function return for `\"Hello World\"` right now? " +
    "Then look at Question 3: how many steps does your loop take for a string of $n$ letters?",
  created_at: "2026-11-20T00:00:00Z",
  locations: [
    { question_id: "q1", start_line: 2, end_line: 3, note: "What does the function return here, before it counts anything?" },
    { question_id: "q1", start_line: 6, end_line: 6, note: "Run this line in your head: what should it print?" },
  ],
};

/** Kept for the browser tab's lifetime, like a real submission between page visits. */
const submissions = new Map<string, SubmissionOut>();
/** The sample's attached files: path to a browser-only object URL. */
const sampleFiles = new Map<string, string>();
let sampleFileCount = 0;

function delay(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
}

function notInStep(step: Step): ApiError {
  return new ApiError(`Not allowed in the ${step} step`, 409, "conflict", null);
}

function getOwned(submissionId: string): SubmissionOut {
  const submission = submissions.get(submissionId);
  if (!submission) {
    throw new ApiError(SUBMISSION_NOT_FOUND, 404, "not_found", null);
  }
  return submission;
}

function requireStep(submission: SubmissionOut, ...steps: Step[]): void {
  if (submission.status === SubmissionStatus.SUBMITTED) {
    throw new ApiError(ALREADY_SUBMITTED, 409, "conflict", null);
  }
  if (!steps.includes(submission.current_step)) {
    throw notInStep(submission.current_step);
  }
}

function requireKnownQuestions(submission: SubmissionOut, answers: AnswerMap): void {
  const questionIds = new Set(submission.assignment.questions.map((q) => q.id));
  if (Object.keys(answers).some((id) => !questionIds.has(id))) {
    throw new ApiError(UNKNOWN_QUESTION, 422, "validation_error", null);
  }
}

function requireEveryAnswered(submission: SubmissionOut, answers: AnswerMap): void {
  if (!submission.assignment.questions.every((q) => hasText(answers[q.id]))) {
    throw new ApiError(UNANSWERED, 422, "validation_error", null);
  }
}

function update(submission: SubmissionOut): SubmissionOut {
  const updated = { ...submission, updated_at: new Date().toISOString() };
  submissions.set(updated.id, updated);
  return updated;
}

/** In-browser stand-in for the backend, used only by the demo assignment. */
export const mockSubmissionClient: SubmissionClient = {
  async start(assignmentId) {
    await delay();
    const assignment = getMockAssignment(assignmentId);
    if (!assignment) {
      throw new ApiError(ASSIGNMENT_NOT_FOUND, 404, "not_found", null);
    }
    const existing = [...submissions.values()].find((s) => s.assignment_id === assignmentId);
    if (existing) {
      return existing;
    }
    const now = new Date().toISOString();
    return update({
      id: `mock-submission-${assignmentId}`,
      assignment_id: assignmentId,
      status: SubmissionStatus.IN_PROGRESS,
      current_step: Step.ATTEMPT,
      confidence: null,
      approach_note: null,
      attempt_submitted_at: null,
      evaluation_verdict: null,
      evaluation_test_case: null,
      interview_answers: null,
      ai_declaration: null,
      submitted_at: null,
      created_at: now,
      updated_at: now,
      attempt_answers: {},
      revision_answers: {},
      assignment,
    });
  },

  async saveAttemptAnswers(submissionId, answers) {
    await delay();
    const submission = getOwned(submissionId);
    requireStep(submission, Step.ATTEMPT);
    requireKnownQuestions(submission, answers);
    return update({ ...submission, attempt_answers: { ...submission.attempt_answers, ...answers } });
  },

  async finishAttempt(submissionId, body) {
    await delay();
    const submission = getOwned(submissionId);
    requireStep(submission, Step.ATTEMPT);
    requireEveryAnswered(submission, submission.attempt_answers);
    return update({
      ...submission,
      confidence: body.confidence,
      approach_note: body.approach_note,
      attempt_submitted_at: new Date().toISOString(),
      current_step: Step.FEEDBACK,
    });
  },

  async saveEvaluation(submissionId, body) {
    await delay();
    const submission = getOwned(submissionId);
    requireStep(submission, Step.FEEDBACK, Step.EVALUATE);
    return update({
      ...submission,
      evaluation_verdict: body.verdict,
      evaluation_test_case: body.test_case,
      // The revision starts as a copy of the attempt. The attempt itself stays as it was.
      revision_answers: { ...submission.attempt_answers },
      current_step: Step.REVISE,
    });
  },

  async saveRevisionAnswers(submissionId, answers) {
    await delay();
    const submission = getOwned(submissionId);
    requireStep(submission, Step.REVISE);
    requireKnownQuestions(submission, answers);
    return update({ ...submission, revision_answers: { ...submission.revision_answers, ...answers } });
  },

  async startRevision(submissionId) {
    await delay();
    const submission = getOwned(submissionId);
    requireStep(submission, Step.FEEDBACK, Step.EVALUATE);
    if (submission.assignment.evaluate_step) {
      throw new ApiError("This assignment asks you to check the tutor's feedback before revising", 409, "conflict", null);
    }
    return update({ ...submission, revision_answers: { ...submission.attempt_answers }, current_step: Step.REVISE });
  },

  async finishRevision(submissionId, reasons) {
    await delay();
    const submission = getOwned(submissionId);
    requireStep(submission, Step.REVISE);
    requireEveryAnswered(submission, submission.revision_answers);
    return update({ ...submission, revision_reasons: { ...reasons }, current_step: Step.EXPLAIN });
  },

  async requestFirstFeedback() {
    await delay();
    return { ...SAMPLE_FEEDBACK, created_at: new Date().toISOString() };
  },

  async getChatHistory(submissionId) {
    await delay();
    const submission = getOwned(submissionId);
    // The sample keeps no real conversation: after the attempt it shows one example reply.
    return submission.current_step === Step.ATTEMPT ? [] : [SAMPLE_FEEDBACK];
  },

  // The sample keeps attached files in the browser, so it works without the backend.
  async uploadAnswerFile(submissionId, questionId, file) {
    await delay();
    getOwned(submissionId);
    const extension = file.type === "application/pdf" ? "pdf" : file.type === "image/png" ? "png" : "jpg";
    const path = `${submissionId}/${questionId}/sample-${++sampleFileCount}.${extension}`;
    sampleFiles.set(path, typeof URL.createObjectURL === "function" ? URL.createObjectURL(file) : "");
    return { path, name: file.name, content_type: file.type || "application/octet-stream", size: file.size };
  },

  async getFileLink(submissionId, path) {
    getOwned(submissionId);
    const url = sampleFiles.get(path);
    if (!url) throw new ApiError("File not found", 404, "not_found", null);
    return url;
  },

  // The sample assignment has no code project, so like the backend it refuses to run tests.
  async runTests(submissionId) {
    await delay();
    const submission = getOwned(submissionId);
    if (submission.status === SubmissionStatus.SUBMITTED) {
      throw new ApiError(ALREADY_SUBMITTED, 409, "conflict", null);
    }
    throw new ApiError(TESTS_OFF, 409, "conflict", null);
  },

  async listTestRuns(submissionId) {
    getOwned(submissionId);
    return [];
  },

  async getInterviewQuestions(submissionId) {
    await delay();
    getOwned(submissionId);
    return [...SAMPLE_INTERVIEW_QUESTIONS];
  },

  async saveExplanation(submissionId, body) {
    await delay();
    const submission = getOwned(submissionId);
    requireStep(submission, Step.EXPLAIN);
    return update({
      ...submission,
      interview_answers: body.interview_answers,
      ai_declaration: body.ai_declaration,
      status: SubmissionStatus.SUBMITTED,
      submitted_at: new Date().toISOString(),
    });
  },
};

/** Clears the demo's saved submissions. For tests. */
export function resetMockSubmissions(): void {
  submissions.clear();
}
