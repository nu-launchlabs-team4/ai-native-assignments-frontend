import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ChatRole, Step, SubmissionStatus } from "@/lib/constants";

import type { ActivityClient } from "../activity-client";
import type { SubmissionClient } from "../submission-client";
import { buildSubmission } from "../testing";
import { Workspace } from "./Workspace";
import { PANELS_STORAGE_KEY } from "./WorkspaceShell";

// Monaco and MathLive can't run in jsdom, so stand in plain fields with the same accessible names.
// vi.hoisted makes the fake available to vi.mock, which runs before the rest of the file.
const { FakeEditor } = vi.hoisted(() => ({
  FakeEditor: ({
    value,
    ariaLabel,
    onChange,
    readOnly,
  }: {
    value: string;
    ariaLabel: string;
    onChange?: (value: string) => void;
    readOnly?: boolean;
  }) => (
    <textarea
      aria-label={ariaLabel}
      value={value}
      readOnly={readOnly}
      onChange={(event) => onChange?.(event.target.value)}
    />
  ),
}));
vi.mock("./CodeEditor", () => ({ CodeEditor: FakeEditor }));
vi.mock("./MathAnswer", () => ({ MathAnswer: FakeEditor }));

// The AI tutor panel uses the router, which only exists inside the Next.js app.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/student/assignments/sample-1",
}));

const submission = buildSubmission();
// The demo assignment's question ids.
const [Q1, Q2, Q3] = ["q1", "q2", "q3"];
const QUESTIONS = ["Why a loop?", "What changed in your revision?", "What would T(n) be for consonants?"];

const FIRST_FEEDBACK = {
  id: "fb-1",
  role: ChatRole.ASSISTANT,
  content: "Question 1 returns 0 for every word. What should it count?",
  created_at: "2026-12-05T12:00:05Z",
  locations: [],
};
const ATTEMPT_IN = "2026-12-05T12:00:00Z";

function fakeClient(): SubmissionClient {
  return {
    start: vi.fn(),
    saveAttemptAnswers: vi.fn().mockResolvedValue(submission),
    finishAttempt: vi
      .fn()
      .mockResolvedValue(buildSubmission({ current_step: Step.FEEDBACK, attempt_submitted_at: ATTEMPT_IN })),
    saveEvaluation: vi.fn(),
    saveRevisionAnswers: vi.fn(),
    startRevision: vi.fn(),
    finishRevision: vi.fn(),
    requestFirstFeedback: vi.fn().mockResolvedValue(FIRST_FEEDBACK),
    getChatHistory: vi.fn().mockResolvedValue([]),
    uploadAnswerFile: vi.fn(),
    getFileLink: vi.fn(),
    runTests: vi.fn(),
    listTestRuns: vi.fn().mockResolvedValue([]),
    getInterviewQuestions: vi.fn().mockResolvedValue(QUESTIONS),
    saveExplanation: vi.fn(),
  };
}

function fakeActivityClient(): ActivityClient {
  return {
    startSession: vi.fn().mockResolvedValue({ id: "w-1", submission_id: "sub-1", started_at: "", ended_at: null }),
    sendEvents: vi.fn().mockResolvedValue(undefined),
    endSession: vi.fn().mockResolvedValue(undefined),
  };
}

function renderWorkspace(client = fakeClient(), activityClient = fakeActivityClient(), initial = submission) {
  render(<Workspace client={client} activityClient={activityClient} initialSubmission={initial} />);
  return client;
}

function openQuestion(number: number) {
  const list = screen.getByRole("navigation", { name: "Questions" });
  fireEvent.click(within(list).getByRole("button", { name: new RegExp(`^Question ${number}`) }));
}

function answer(number: number, value: string) {
  openQuestion(number);
  fireEvent.change(screen.getByLabelText(`Your answer to question ${number}`), { target: { value } });
}

describe("Workspace", () => {
  it("shows the title, the steps and the three panes", () => {
    renderWorkspace();

    expect(screen.getByRole("heading", { level: 1, name: submission.assignment.title })).toBeDefined();
    expect(screen.getByRole("navigation", { name: "Assignment steps" })).toBeDefined();
    expect(screen.getByRole("region", { name: "Assignment" })).toBeDefined();
    expect(screen.getByRole("region", { name: "Question 1" })).toBeDefined();
    expect(screen.getByRole("region", { name: "AI tutor" })).toBeDefined();
  });

  it("opens the code question first, with its starter code and file name", () => {
    renderWorkspace();

    const editor = screen.getByLabelText("Your answer to question 1") as HTMLTextAreaElement;
    expect(editor.value).toContain("def count_vowels");
    expect(screen.getByText("solution.py")).toBeDefined();
    expect(screen.getByText("Question 1 of 3")).toBeDefined();
  });

  it("keeps each answer when switching between questions", () => {
    renderWorkspace();
    answer(2, "My explanation");

    openQuestion(1);
    openQuestion(2);

    expect((screen.getByLabelText("Your answer to question 2") as HTMLTextAreaElement).value).toBe("My explanation");
  });

  it("ticks questions off as they are answered, ignoring untouched starter code", () => {
    renderWorkspace();
    expect(screen.getByText("0 of 3 answered")).toBeDefined();

    answer(2, "It loops over each letter");

    expect(screen.getByText("1 of 3 answered")).toBeDefined();
    const list = screen.getByRole("navigation", { name: "Questions" });
    expect(within(list).getByRole("button", { name: /^Question 2/ }).textContent).toContain("answered");
  });

  it("opens the AI tutor for questions only during the attempt", async () => {
    renderWorkspace();
    await act(async () => {});

    expect(screen.getByRole("heading", { name: "Questions only, until your attempt" })).toBeDefined();
    expect(screen.getByLabelText("Message the AI tutor")).toBeDefined();
  });

  it("keeps the AI tutor locked during the attempt when the professor turned question help off", () => {
    const locked = buildSubmission({ assignment: { ...submission.assignment, question_help: false } });
    renderWorkspace(fakeClient(), fakeActivityClient(), locked);

    expect(screen.getByRole("heading", { name: "The tutor opens after your attempt" })).toBeDefined();
    expect(screen.queryByLabelText("Message the AI tutor")).toBeNull();
  });

  it("takes the student from the locked tutor to Submit attempt, showing the hidden Assignment panel", async () => {
    window.localStorage.setItem(PANELS_STORAGE_KEY, JSON.stringify({ instructions: false, ai: true }));
    renderWorkspace();
    expect(screen.getByRole("button", { name: "Show Assignment panel" })).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Go to Submit attempt" }));
    // Focus moves on the next frame, once the panel is on screen.
    await act(() => new Promise((resolve) => requestAnimationFrame(() => resolve(undefined))));

    expect(screen.getByRole("button", { name: "Hide Assignment panel" })).toBeDefined();
    expect(document.activeElement).toBe(screen.getByRole("region", { name: "Finish your attempt" }));
    window.localStorage.removeItem(PANELS_STORAGE_KEY);
  });

  it("submits the attempt, then makes answers read-only, unlocks the tutor and asks for an evaluation", async () => {
    const client = renderWorkspace();
    answer(1, "def count_vowels(text):\n    return 0");
    answer(2, "It loops over each letter.");
    answer(3, "5n+5");
    fireEvent.click(screen.getByRole("radio", { name: "4" }));
    fireEvent.change(screen.getByLabelText("How did you approach it?"), { target: { value: "Count in a loop." } });

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Submit attempt" }));
    });

    expect(client.saveAttemptAnswers).toHaveBeenCalled();
    expect(client.finishAttempt).toHaveBeenCalledWith("sub-1", { confidence: 4, approach_note: "Count in a loop." });
    // Handing in the attempt starts the tutor's feedback; the next step waits for it.
    expect(client.requestFirstFeedback).toHaveBeenCalledWith("sub-1");
    expect(await screen.findByText(/What should it count\?/)).toBeDefined();
    expect(screen.getByRole("heading", { name: "What do you make of the feedback?" })).toBeDefined();
    expect((screen.getByLabelText("Your answer to question 3") as HTMLTextAreaElement).readOnly).toBe(true);
    expect(screen.queryByText("AI tutor is locked")).toBeNull();
    expect(screen.getByLabelText("Message the AI tutor")).toBeDefined();
  });
  it("evaluates the feedback, revises with the attempt kept, then hands in the revision", async () => {
    const attempt = { [Q1]: "def count_vowels(text):\n    return 0", [Q2]: "Loop.", [Q3]: "5n+5" };
    const feedback = buildSubmission({ current_step: Step.FEEDBACK, attempt_answers: attempt });
    const revising = { ...feedback, current_step: Step.REVISE, revision_answers: { ...attempt } };
    const client = fakeClient();
    vi.mocked(client.saveEvaluation).mockResolvedValue(revising);
    vi.mocked(client.saveRevisionAnswers).mockResolvedValue(revising);
    vi.mocked(client.finishRevision).mockResolvedValue({ ...revising, current_step: Step.EXPLAIN });
    render(<Workspace client={client} activityClient={fakeActivityClient()} initialSubmission={feedback} />);

    fireEvent.click(screen.getByRole("radio", { name: "Partly" }));
    fireEvent.change(screen.getByLabelText("What will you change, or why will you keep your answer?"), {
      target: { value: "AEIOU should give 5." },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Continue to revising" }));
    });
    expect(client.saveEvaluation).toHaveBeenCalledWith("sub-1", { verdict: "partly_correct", test_case: "AEIOU should give 5." });

    // The revision starts as the attempt and can be edited; the original stays as it was.
    answer(2, "Loop over each letter and count vowels.");
    fireEvent.click(screen.getByRole("radio", { name: "Original attempt" }));
    const original = screen.getByLabelText("Your answer to question 2") as HTMLTextAreaElement;
    expect(original.value).toBe("Loop.");
    expect(original.readOnly).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: "Revision" }));
    expect((screen.getByLabelText("Your answer to question 2") as HTMLTextAreaElement).value).toBe(
      "Loop over each letter and count vowels.",
    );

    // A changed answer needs its reason before the revision can go in.
    expect(screen.getByRole("button", { name: "Submit revision" })).toHaveProperty("disabled", true);
    fireEvent.change(screen.getByLabelText("Why did you change question 2?"), {
      target: { value: "The tutor asked what my loop counts." },
    });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Submit revision" }));
    });
    expect(client.saveRevisionAnswers).toHaveBeenCalledWith(
      "sub-1",
      { [Q2]: "Loop over each letter and count vowels." },
      undefined,
    );
    expect(client.finishRevision).toHaveBeenCalledWith("sub-1", { [Q2]: "The tutor asked what my loop counts." });
    expect(screen.getByRole("heading", { name: "Explain your work" })).toBeDefined();
    expect((screen.getByLabelText("Your answer to question 2") as HTMLTextAreaElement).readOnly).toBe(true);
  });
  it("closes the tutor for step 5, then submits the follow-up answers and shows the summary", async () => {
    window.localStorage.clear();
    const answers = { [Q1]: "def f(): pass", [Q2]: "Loop.", [Q3]: "5n+5" };
    const explaining = buildSubmission({ current_step: Step.EXPLAIN, attempt_answers: answers, revision_answers: answers });
    const client = fakeClient();
    vi.mocked(client.saveExplanation).mockImplementation(async (_id, body) => ({
      ...explaining,
      ...body,
      status: SubmissionStatus.SUBMITTED,
      submitted_at: "2026-11-25T12:00:00Z",
    }));
    render(<Workspace client={client} activityClient={fakeActivityClient()} initialSubmission={explaining} />);

    expect(screen.queryByLabelText("Message the AI tutor")).toBeNull();
    for (const [index, question] of QUESTIONS.entries()) {
      fireEvent.change(await screen.findByLabelText(`${index + 1}. ${question}`), { target: { value: `Answer ${index + 1}` } });
    }
    fireEvent.click(screen.getByRole("radio", { name: "Only this app's AI tutor" }));
    fireEvent.click(screen.getByRole("button", { name: "Submit assignment" }));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Submit" }));
    });

    expect(client.saveExplanation).toHaveBeenCalledWith("sub-1", {
      interview_answers: QUESTIONS.map((question, index) => ({ question, answer: `Answer ${index + 1}` })),
      ai_declaration: "Used only this app's AI tutor.",
    });
    // A moment to mark finishing, with no score in it, then back to the summary.
    const wellDone = screen.getByRole("dialog", { name: "Well done!" });
    expect(within(wellDone).getByRole("link", { name: "Back to my assignments" }).getAttribute("href")).toBe("/student");
    expect(wellDone.textContent).not.toMatch(/score|grade|points/i);
    expect(screen.getByRole("heading", { name: "Your follow-up answers" })).toBeDefined();
    expect(screen.getByRole("heading", { name: "Submitted" })).toBeDefined();
    const steps = screen.getByRole("navigation", { name: "Assignment steps" });
    expect(within(steps).queryByText("(current step)")).toBeNull();
    expect(within(steps).getAllByText("(completed)")).toHaveLength(5);
    // Nothing is tracked after submitting, so the notice goes too.
    expect(screen.queryByRole("complementary", { name: /What your professor sees/ })).toBeNull();
  });

  it("goes from the feedback straight to revising when the professor turned the evaluate step off", async () => {
    const attempt = { [Q1]: "def count_vowels(text):\n    return 0", [Q2]: "Loop.", [Q3]: "5n+5" };
    const feedback = buildSubmission({ current_step: Step.FEEDBACK, attempt_answers: attempt });
    const noEvaluate = { ...feedback, assignment: { ...feedback.assignment, evaluate_step: false } };
    const client = fakeClient();
    vi.mocked(client.startRevision).mockResolvedValue({
      ...noEvaluate,
      current_step: Step.REVISE,
      revision_answers: { ...attempt },
    });
    render(<Workspace client={client} activityClient={fakeActivityClient()} initialSubmission={noEvaluate} />);

    expect(screen.queryByRole("heading", { name: "What do you make of the feedback?" })).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Start revising" }));
    });

    expect(client.startRevision).toHaveBeenCalledWith("sub-1");
    expect(screen.getByRole("heading", { name: "Revise your answers" })).toBeDefined();
  });

  it("says what the professor sees, until the student dismisses it", () => {
    renderWorkspace();

    const notice = screen.getByRole("complementary", { name: /What your professor sees/ });
    expect(notice.textContent).toContain("never the text");

    fireEvent.click(within(notice).getByRole("button", { name: "Got it" }));
    expect(screen.queryByRole("complementary", { name: /What your professor sees/ })).toBeNull();
  });

  it("starts a work session for the submission and records the size of a paste", async () => {
    vi.useFakeTimers();
    try {
      const activityClient = fakeActivityClient();
      renderWorkspace(fakeClient(), activityClient);
      await act(async () => {});
      expect(activityClient.startSession).toHaveBeenCalledWith(submission.id);

      fireEvent.paste(screen.getByLabelText("Your answer to question 1"), {
        clipboardData: { getData: () => "print('hi')" },
      });
      await act(async () => {
        vi.advanceTimersByTime(10_000);
      });

      expect(activityClient.sendEvents).toHaveBeenCalledWith(
        "w-1",
        [expect.objectContaining({ type: "paste", question_id: Q1, detail: { characters: 11 } })],
        { keepalive: false },
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it("welcomes the student back when they reopen work in progress", () => {
    const resumed = buildSubmission({ current_step: Step.EVALUATE, attempt_answers: { [Q1]: "def f(): pass" } });
    render(<Workspace client={fakeClient()} activityClient={fakeActivityClient()} initialSubmission={resumed} />);

    expect(screen.getByRole("complementary", { name: /Welcome back/ }).textContent).toContain("step 3 of 5: Evaluate");
    expect(screen.getByRole("button", { name: "Save and pause" })).toBeDefined();
  });

  it("starts a fresh submission without the welcome", () => {
    renderWorkspace();

    expect(screen.queryByRole("complementary", { name: /Welcome back/ })).toBeNull();
  });

  it("says when the answers start from the student's earlier assignment", () => {
    const carried = buildSubmission({ started_from_submission_id: "sub-a2", attempt_answers: { [Q2]: "Carried over." } });
    render(<Workspace client={fakeClient()} activityClient={fakeActivityClient()} initialSubmission={carried} />);

    // Carried-over answers aren't a return visit.
    expect(screen.queryByRole("complementary", { name: /Welcome back/ })).toBeNull();
    const note = screen.getByRole("complementary", { name: /Picking up from your last assignment/ });
    expect(note.textContent).toContain("your submitted answers are filled in");
    fireEvent.click(within(note).getByRole("button", { name: "Got it" }));
    expect(screen.queryByRole("complementary", { name: /Picking up/ })).toBeNull();
  });

  it("saves a code project, then runs its tests and shows the results", async () => {
    const project = {
      ...submission.assignment.questions[0],
      answer_type: "code_project" as const,
      language: "java",
      starter_code: null,
      starter_files: [{ path: "jsontree/JsonString.java", content: "class JsonString {}", read_only: false }],
    };
    const projectSubmission = buildSubmission({
      assignment: { ...submission.assignment, test_runs_enabled: true, questions: [project] },
      attempt_answers: {},
    });
    const client = fakeClient();
    vi.mocked(client.runTests).mockResolvedValue({
      id: "run-1",
      submission_id: projectSubmission.id,
      question_id: project.id,
      step: Step.ATTEMPT,
      status: "passed",
      passed: 2,
      failed: 0,
      skipped: 0,
      tests: [],
      output: "",
      duration_ms: 3000,
      created_at: "2026-11-28T10:00:00Z",
    });
    render(<Workspace client={client} activityClient={fakeActivityClient()} initialSubmission={projectSubmission} />);
    fireEvent.change(screen.getByLabelText("jsontree/JsonString.java, Your answer to question 1"), {
      target: { value: "class JsonString { int x; }" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Run tests" }));

    expect(await screen.findByText("All 2 tests passed in 3.0 s")).toBeDefined();
    expect(client.runTests).toHaveBeenCalledWith(projectSubmission.id, project.id);
    const saved = vi.mocked(client.saveAttemptAnswers).mock.invocationCallOrder[0];
    expect(saved).toBeLessThan(vi.mocked(client.runTests).mock.invocationCallOrder[0]);
  });

  it("shows the due date and points at the top of the assignment", () => {
    const due = buildSubmission({
      assignment: { ...submission.assignment, due_at: "2099-12-08T19:59:00Z", points: 5 },
    });
    render(<Workspace client={fakeClient()} activityClient={fakeActivityClient()} initialSubmission={due} />);

    const details = screen.getByRole("region", { name: "Assignment details" });
    expect(within(details).getByText("Due")).toBeDefined();
    expect(details.querySelector("time")?.getAttribute("dateTime")).toBe("2099-12-08T19:59:00Z");
    expect(details.textContent).toContain("In ");
    expect(within(details).getByText("Points")).toBeDefined();
    expect(within(details).getByText("5")).toBeDefined();
  });

  it("leaves the details out when the assignment has neither", () => {
    renderWorkspace();

    expect(screen.queryByRole("region", { name: "Assignment details" })).toBeNull();
  });

  it("opens the question the tutor's feedback names, and marks it in the list", async () => {
    const client = fakeClient();
    vi.mocked(client.getChatHistory).mockResolvedValue([
      { id: "m1", role: ChatRole.ASSISTANT, content: "Look again at Question 3.", created_at: "2026-11-20T00:00:00Z" },
    ]);
    render(
      <Workspace
        client={client}
        activityClient={fakeActivityClient()}
        initialSubmission={buildSubmission({ current_step: Step.FEEDBACK })}
      />,
    );
    await act(async () => {});

    const questions = screen.getByRole("navigation", { name: "Questions" });
    expect(within(questions).getByRole("button", { name: /Question 3.*mentioned in the tutor's latest feedback/ })).toBeDefined();
    expect(within(questions).getByRole("button", { name: /^Question 1/ }).textContent).not.toContain("In feedback");

    fireEvent.click(screen.getByRole("button", { name: "Open question 3" }));

    expect(screen.getByRole("heading", { name: "Question 3" })).toBeDefined();
  });

  it("lists the tutor's pointers for a question, from the chat", async () => {
    const client = fakeClient();
    const location = { question_id: Q1, start_line: 1, end_line: 2, note: "What happens with uppercase letters?" };
    vi.mocked(client.getChatHistory).mockResolvedValue([
      { id: "m1", role: ChatRole.ASSISTANT, content: "Look at your loop.", created_at: "2026-11-20T00:00:00Z", locations: [location] },
    ]);
    render(
      <Workspace
        client={client}
        activityClient={fakeActivityClient()}
        initialSubmission={buildSubmission({ current_step: Step.FEEDBACK })}
      />,
    );
    await act(async () => {});
    fireEvent.click(within(screen.getByRole("navigation", { name: "Questions" })).getByRole("button", { name: /^Question 2/ }));
    expect(screen.queryByRole("region", { name: "The tutor pointed to" })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Show Question 1, lines 1–2 in the editor" }));

    expect(screen.getByRole("heading", { name: "Question 1" })).toBeDefined();
    const pointers = screen.getByRole("region", { name: "The tutor pointed to" });
    expect(within(pointers).getByRole("button", { name: "lines 1–2, show in the editor" })).toBeDefined();
    expect(within(pointers).getByText(location.note)).toBeDefined();
  });

  it("hides and shows the side panels, and remembers the choice", () => {
    window.localStorage.removeItem(PANELS_STORAGE_KEY);
    const { unmount } = render(
      <Workspace client={fakeClient()} activityClient={fakeActivityClient()} initialSubmission={submission} />,
    );

    const hide = screen.getByRole("button", { name: "Hide Assignment panel" });
    expect(hide.getAttribute("aria-expanded")).toBe("true");
    expect(screen.getByRole("button", { name: "Hide AI tutor panel" })).toBeDefined();
    fireEvent.click(hide);

    const show = screen.getByRole("button", { name: "Show Assignment panel" });
    expect(show.getAttribute("aria-expanded")).toBe("false");
    expect(document.getElementById(show.getAttribute("aria-controls") ?? "")?.className).toContain("lg:hidden");
    expect(JSON.parse(window.localStorage.getItem(PANELS_STORAGE_KEY) ?? "{}")).toEqual({ instructions: false, ai: true });

    // Coming back to the workspace keeps it hidden.
    unmount();
    render(<Workspace client={fakeClient()} activityClient={fakeActivityClient()} initialSubmission={submission} />);
    fireEvent.click(screen.getByRole("button", { name: "Show Assignment panel" }));

    expect(screen.getByRole("button", { name: "Hide Assignment panel" })).toBeDefined();
    window.localStorage.removeItem(PANELS_STORAGE_KEY);
  });

  it("opens every panel when the browser can't store the choice", () => {
    const blocked = vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    renderWorkspace();

    expect(screen.getByRole("button", { name: "Hide Assignment panel" })).toBeDefined();
    expect(screen.getByRole("button", { name: "Hide AI tutor panel" })).toBeDefined();
    blocked.mockRestore();
  });
});

