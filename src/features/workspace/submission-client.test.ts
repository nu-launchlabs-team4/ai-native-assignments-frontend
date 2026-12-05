import { beforeEach, describe, expect, it, vi } from "vitest";

import { apiFetch } from "@/lib/api";

import { MOCK_ASSIGNMENT_ID } from "./mock-assignment";
import { mockSubmissionClient } from "./mock-submission-client";
import { apiSubmissionClient, submissionClientFor } from "./submission-client";

vi.mock("@/lib/api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/api")>()),
  apiFetch: vi.fn().mockResolvedValue({}),
}));

beforeEach(() => {
  vi.mocked(apiFetch).mockClear();
});

describe("apiSubmissionClient", () => {
  it("starts a submission with POST /submissions", async () => {
    await apiSubmissionClient.start("a-1");

    expect(apiFetch).toHaveBeenCalledWith("/submissions", {
      method: "POST",
      body: { assignment_id: "a-1" },
    });
  });

  it("saves draft answers with PUT and passes keepalive through", async () => {
    await apiSubmissionClient.saveAttemptAnswers("s-1", { q1: "x" }, { keepalive: true });

    expect(apiFetch).toHaveBeenCalledWith("/submissions/s-1/attempt/answers", {
      method: "PUT",
      body: { answers: { q1: "x" } },
      keepalive: true,
    });
  });

  it("finishes the attempt with POST", async () => {
    await apiSubmissionClient.finishAttempt("s-1", { confidence: 3, approach_note: "Plan" });

    expect(apiFetch).toHaveBeenCalledWith("/submissions/s-1/attempt", {
      method: "POST",
      body: { confidence: 3, approach_note: "Plan" },
    });
  });

  it("saves the evaluation with POST", async () => {
    await apiSubmissionClient.saveEvaluation("s-1", { verdict: "correct", test_case: "f(1) is 1" });

    expect(apiFetch).toHaveBeenCalledWith("/submissions/s-1/evaluation", {
      method: "POST",
      body: { verdict: "correct", test_case: "f(1) is 1" },
    });
  });

  it("saves revision answers with PUT and passes keepalive through", async () => {
    await apiSubmissionClient.saveRevisionAnswers("s-1", { q2: "y" }, { keepalive: true });

    expect(apiFetch).toHaveBeenCalledWith("/submissions/s-1/revision/answers", {
      method: "PUT",
      body: { answers: { q2: "y" } },
      keepalive: true,
    });
  });

  it("gets the follow-up questions", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({ questions: ["Why?"] });

    await expect(apiSubmissionClient.getInterviewQuestions("s-1")).resolves.toEqual(["Why?"]);
    expect(apiFetch).toHaveBeenCalledWith("/submissions/s-1/interview-questions");
  });

  it("submits the explanation with POST", async () => {
    const body = { interview_answers: [{ question: "Why?", answer: "Because." }], ai_declaration: "Only the tutor." };
    await apiSubmissionClient.saveExplanation("s-1", body);

    expect(apiFetch).toHaveBeenCalledWith("/submissions/s-1/explanation", { method: "POST", body });
  });

  it("hands in the revision with POST, with why each changed answer changed", async () => {
    await apiSubmissionClient.finishRevision("s-1", { q1: "I missed the empty list." });

    expect(apiFetch).toHaveBeenCalledWith("/submissions/s-1/revision", {
      method: "POST",
      body: { reasons: { q1: "I missed the empty list." } },
    });
  });

  it("goes straight to revising with POST", async () => {
    await apiSubmissionClient.startRevision("s-1");

    expect(apiFetch).toHaveBeenCalledWith("/submissions/s-1/revision/start", { method: "POST" });
  });
});

describe("submissionClientFor", () => {
  it("runs a question's tests with POST /submissions/{id}/test-runs", async () => {
    await apiSubmissionClient.runTests("s-1", "q1");

    expect(apiFetch).toHaveBeenCalledWith("/submissions/s-1/test-runs", {
      method: "POST",
      body: { question_id: "q1" },
    });
  });

  it("lists the test runs", async () => {
    await apiSubmissionClient.listTestRuns("s-1");

    expect(apiFetch).toHaveBeenCalledWith("/submissions/s-1/test-runs");
  });

  it("uses the in-browser mock only for the demo assignment", () => {
    expect(submissionClientFor(MOCK_ASSIGNMENT_ID)).toBe(mockSubmissionClient);
    expect(submissionClientFor("3f2a8c1e-0000-4000-8000-000000000000")).toBe(apiSubmissionClient);
  });
});

describe("answer files", () => {
  it("uploads a file for a question as multipart form data", async () => {
    const file = new File(["%PDF-"], "work.pdf", { type: "application/pdf" });

    await apiSubmissionClient.uploadAnswerFile("s-1", "q-1", file);

    const [path, init] = vi.mocked(apiFetch).mock.calls.at(-1) ?? [];
    expect(path).toBe("/submissions/s-1/files");
    expect(init?.method).toBe("POST");
    const form = init?.body as FormData;
    expect(form.get("question_id")).toBe("q-1");
    expect((form.get("file") as File).name).toBe("work.pdf");
  });

  it("asks for a short-lived link to a file by its path", async () => {
    vi.mocked(apiFetch).mockResolvedValueOnce({ url: "https://storage.test/signed", expires_in: 600 });

    const url = await apiSubmissionClient.getFileLink("s-1", "s-1/q-1/a b.png");

    expect(apiFetch).toHaveBeenLastCalledWith("/submissions/s-1/files/link?path=s-1%2Fq-1%2Fa%20b.png");
    expect(url).toBe("https://storage.test/signed");
  });
});
