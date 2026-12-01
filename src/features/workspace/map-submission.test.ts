import { describe, expect, it } from "vitest";

import { AIPolicy, AnswerType, Step } from "@/lib/constants";

import {
  attemptAnswers,
  fileNameFor,
  initialAnswers,
  isAnswered,
  toWorkspaceAssignment,
} from "./map-submission";
import type { WorkspaceQuestion } from "./types";
import { buildSubmission } from "./testing";

describe("toWorkspaceAssignment", () => {
  it("passes the text through as Markdown and keeps question order", () => {
    const submission = buildSubmission();
    const assignment = toWorkspaceAssignment(submission);

    expect(assignment.instructions).toBe(submission.assignment.instructions);
    expect(assignment.questions.map((q) => q.answerType)).toEqual([
      AnswerType.CODE,
      AnswerType.TEXT,
      AnswerType.MATH,
    ]);
    expect(assignment.questions[0].prompt).toBe(
      [...submission.assignment.questions].sort((a, b) => a.position - b.position)[0].prompt,
    );
    expect(assignment.currentStep).toBe(Step.ATTEMPT);
  });

  it("offers question help only when the professor allows it and the AI isn't prohibited", () => {
    const { assignment } = buildSubmission();
    const withPolicy = (overrides: Partial<typeof assignment>) =>
      toWorkspaceAssignment(buildSubmission({ assignment: { ...assignment, ...overrides } })).questionHelp;

    expect(withPolicy({})).toBe(true);
    expect(withPolicy({ question_help: false })).toBe(false);
    expect(withPolicy({ ai_policy: AIPolicy.PROHIBITED })).toBe(false);
  });

  it("names the code file from the language", () => {
    const [codeQuestion] = toWorkspaceAssignment(buildSubmission()).questions;
    expect(codeQuestion.answerType === AnswerType.CODE && codeQuestion.fileName).toBe("solution.py");
    expect(fileNameFor("java")).toBe("solution.java");
    expect(fileNameFor("cobol")).toBe("solution.txt");
  });
});

describe("initialAnswers", () => {
  it("shows the revision from the revise step on, and keeps the attempt available", () => {
    const submission = buildSubmission({
      current_step: Step.REVISE,
      attempt_answers: { q2: "first try" },
      revision_answers: { q2: "second try" },
    });

    expect(initialAnswers(submission).q2).toBe("second try");
    expect(initialAnswers({ ...submission, current_step: Step.EXPLAIN }).q2).toBe("second try");
    expect(initialAnswers({ ...submission, current_step: Step.FEEDBACK }).q2).toBe("first try");
    expect(attemptAnswers(submission).q2).toBe("first try");
  });


  it("prefers saved answers over starter code", () => {
    const answers = initialAnswers(buildSubmission({ attempt_answers: { q1: "def mine(): pass" } }));

    expect(answers.q1).toBe("def mine(): pass");
    expect(answers.q2).toBe("");
  });

  it("falls back to starter code when nothing is saved", () => {
    expect(initialAnswers(buildSubmission()).q1).toContain("def count_vowels");
  });
});

describe("isAnswered", () => {
  const text: WorkspaceQuestion = { id: "q", prompt: "", starterAnswer: "", answerType: AnswerType.TEXT };
  const code: WorkspaceQuestion = {
    id: "q",
    prompt: "",
    starterAnswer: "def f():\n  pass",
    answerType: AnswerType.CODE,
    language: "python",
    fileName: "solution.py",
  };
  const links: WorkspaceQuestion = {
    id: "q",
    prompt: "",
    starterAnswer: "",
    answerType: AnswerType.LINK,
    linkLabels: ["Deployed app", "Source repository"],
  };

  it("needs more than whitespace", () => {
    expect(isAnswered(text, "  \n ")).toBe(false);
    expect(isAnswered(text, "5n+5")).toBe(true);
  });

  it("doesn't count untouched starter code", () => {
    expect(isAnswered(code, "def f():\n  pass\n")).toBe(false);
    expect(isAnswered(code, "def f():\n  return 1")).toBe(true);
  });

  it("needs a file for a file question", () => {
    const files: WorkspaceQuestion = { id: "q", prompt: "", starterAnswer: "", answerType: AnswerType.FILE };
    expect(isAnswered(files, "[]")).toBe(false);
    expect(isAnswered(files, JSON.stringify([{ path: "s/q/a.png", name: "a.png", caption: "" }]))).toBe(true);
  });

  it("needs a node for a graph question", () => {
    const graph: WorkspaceQuestion = { id: "q", prompt: "", starterAnswer: "", answerType: AnswerType.GRAPH };
    expect(isAnswered(graph, JSON.stringify({ nodes: [], edges: [] }))).toBe(false);
    expect(isAnswered(graph, JSON.stringify({ nodes: [{ id: "a", label: "T1" }], edges: [] }))).toBe(true);
  });

  it("needs a change to a code project's starter files", () => {
    const project: WorkspaceQuestion = {
      id: "q",
      prompt: "",
      starterAnswer: "",
      answerType: AnswerType.CODE_PROJECT,
      language: "java",
      starterFiles: [{ path: "A.java", content: "class A {}", readOnly: false }],
      canRunTests: false,
    };
    expect(isAnswered(project, JSON.stringify({ "A.java": "class A {}" }))).toBe(false);
    expect(isAnswered(project, JSON.stringify({ "A.java": "class A { int x; }" }))).toBe(true);
  });

  it("needs every link of a link question", () => {
    expect(isAnswered(links, JSON.stringify({ "Deployed app": "https://a.vercel.app" }))).toBe(false);
    expect(
      isAnswered(links, JSON.stringify({ "Deployed app": "https://a.vercel.app", "Source repository": "https://github.com/a/b" })),
    ).toBe(true);
  });
});

describe("toWorkspaceAssignment with a link question", () => {
  it("keeps the question's link labels", () => {
    const submission = buildSubmission();
    const linkQuestion = {
      ...submission.assignment.questions[0],
      answer_type: AnswerType.LINK,
      language: null,
      starter_code: null,
      link_labels: ["Deployed app"],
    };
    const assignment = toWorkspaceAssignment({ ...submission, assignment: { ...submission.assignment, questions: [linkQuestion] } });

    expect(assignment.questions[0]).toMatchObject({ answerType: AnswerType.LINK, linkLabels: ["Deployed app"] });
  });
});

describe("toWorkspaceAssignment with a code project", () => {
  function projectAssignment(language: string, testRunsEnabled: boolean) {
    const submission = buildSubmission();
    const project = {
      ...submission.assignment.questions[0],
      answer_type: AnswerType.CODE_PROJECT,
      language,
      starter_code: null,
      starter_files: [],
    };
    return toWorkspaceAssignment({
      ...submission,
      assignment: { ...submission.assignment, test_runs_enabled: testRunsEnabled, questions: [project] },
    });
  }

  it("runs tests only for Java and Python projects, and only when the professor allows it", () => {
    expect(projectAssignment("java", true).questions[0]).toMatchObject({ canRunTests: true });
    expect(projectAssignment("python", true).questions[0]).toMatchObject({ canRunTests: true });
    expect(projectAssignment("javascript", true).questions[0]).toMatchObject({ canRunTests: false });
    expect(projectAssignment("java", false).questions[0]).toMatchObject({ canRunTests: false });
  });
});
