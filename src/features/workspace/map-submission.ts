import type { AnswerMap, QuestionOut, SubmissionOut } from "@/lib/api-types";
import { AnswerType, Step, TEST_RUN_LANGUAGES } from "@/lib/constants";

import { parseFiles } from "./files";
import { parseGraph } from "./graph";
import { projectChanged, type StarterFile, starterProject } from "./project";
import { allLinksGiven } from "./links";
import type { Answers, WorkspaceAssignment, WorkspaceQuestion } from "./types";

// The backend doesn't store a file name, so the editor tab is named from the language.
const FILE_EXTENSIONS: Readonly<Record<string, string>> = {
  python: "py",
  java: "java",
  javascript: "js",
  typescript: "ts",
  c: "c",
  cpp: "cpp",
};

/** Split text into paragraphs on blank lines, dropping empty ones. Single line breaks stay in
 * their paragraph, and the workspace shows them (whitespace-pre-line). */
export function toParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== "");
}

/** The editor tab name for a code question, such as "solution.py". */
export function fileNameFor(language: string): string {
  return `solution.${FILE_EXTENSIONS[language] ?? "txt"}`;
}

/** A code project question's starter files, in the workspace's shape. */
function starterFilesOf(question: QuestionOut): StarterFile[] {
  return (question.starter_files ?? []).map((file) => ({
    path: file.path,
    content: file.content ?? "",
    readOnly: file.read_only ?? false,
  }));
}

/** What a question's answer starts as: its starter code, or a project's starter files. */
function starterAnswerOf(question: QuestionOut): string {
  return question.answer_type === AnswerType.CODE_PROJECT
    ? starterProject(starterFilesOf(question))
    : (question.starter_code ?? "");
}

function toWorkspaceQuestion(question: QuestionOut, testRunsEnabled: boolean): WorkspaceQuestion {
  const base = {
    id: question.id,
    prompt: toParagraphs(question.prompt),
    starterAnswer: starterAnswerOf(question),
    rubric: question.rubric ?? [],
  };
  if (question.answer_type === AnswerType.CODE) {
    const language = question.language ?? "plaintext";
    return { ...base, answerType: AnswerType.CODE, language, fileName: fileNameFor(language) };
  }
  if (question.answer_type === AnswerType.LINK) {
    return { ...base, answerType: AnswerType.LINK, linkLabels: question.link_labels ?? [] };
  }
  if (question.answer_type === AnswerType.CODE_PROJECT) {
    return {
      ...base,
      answerType: AnswerType.CODE_PROJECT,
      language: question.language ?? "plaintext",
      starterFiles: starterFilesOf(question),
      canRunTests: testRunsEnabled && TEST_RUN_LANGUAGES.includes(question.language ?? ""),
    };
  }
  return { ...base, answerType: question.answer_type };
}

/** Turn the backend's submission into what the workspace panes show. */
export function toWorkspaceAssignment(submission: SubmissionOut): WorkspaceAssignment {
  const { assignment } = submission;
  return {
    id: assignment.id,
    title: assignment.title,
    instructions: toParagraphs(assignment.instructions),
    questions: [...assignment.questions]
      .sort((a, b) => a.position - b.position)
      .map((question) => toWorkspaceQuestion(question, assignment.test_runs_enabled)),
    currentStep: submission.current_step,
  };
}

/** Saved attempt answers, falling back to starter code for questions not answered yet. */
/** Whether a step shows the revision (steps 4 and 5) rather than the attempt. */
export function showsRevision(step: Step): boolean {
  return step === Step.REVISE || step === Step.EXPLAIN;
}

function answersFrom(submission: SubmissionOut, saved: AnswerMap): Answers {
  return Object.fromEntries(
    submission.assignment.questions.map((question) => [
      question.id,
      saved[question.id] ?? starterAnswerOf(question),
    ]),
  );
}

/**
 * The answers the workspace shows for the submission's step: the attempt in steps 1 to 3,
 * the revision in steps 4 and 5. Starter code fills any question without a saved answer.
 */
export function initialAnswers(submission: SubmissionOut): Answers {
  return answersFrom(
    submission,
    showsRevision(submission.current_step) ? submission.revision_answers : submission.attempt_answers,
  );
}

/** The step 1 answers, which stay as they were once the revision starts. */
export function attemptAnswers(submission: SubmissionOut): Answers {
  return answersFrom(submission, submission.attempt_answers);
}

/** The backend's rule for "answered": more than whitespace. */
export function hasText(answer: string | undefined): boolean {
  return (answer ?? "").trim() !== "";
}

/**
 * Whether the student has answered a question, by the backend's rules. Untouched starter
 * code doesn't count, so Submit only enables once every question holds the student's own
 * work. A link question needs every link, a file question a file, a graph question a node.
 */
export function isAnswered(question: WorkspaceQuestion, answer: string | undefined): boolean {
  if (question.answerType === AnswerType.LINK) {
    return allLinksGiven(question.linkLabels, answer ?? "");
  }
  if (question.answerType === AnswerType.FILE) {
    return parseFiles(answer ?? "").length > 0;
  }
  if (question.answerType === AnswerType.GRAPH) {
    return parseGraph(answer ?? "").nodes.length > 0;
  }
  if (question.answerType === AnswerType.CODE_PROJECT) {
    return projectChanged(answer ?? "", question.starterFiles);
  }
  return hasText(answer) && (answer ?? "").trim() !== question.starterAnswer.trim();
}
