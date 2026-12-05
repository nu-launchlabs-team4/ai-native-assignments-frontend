import type { FeedbackLocation } from "@/features/chat/types";
import type { TestRunOut } from "@/lib/api-types";
import type { AnswerType, Step } from "@/lib/constants";

import type { StarterFile } from "./project";

interface QuestionBase {
  id: string;
  /** The question text, as Markdown (formatted by the PDF reader, or typed by the professor). */
  prompt: string;
  /** Pre-filled answer, such as starter code. Usually empty. */
  starterAnswer: string;
  /** What the professor grades. Points are null when the professor hides them. */
  rubric?: readonly RubricCriterion[];
}

export interface RubricCriterion {
  title: string;
  description: string;
  points: number | null;
}

export interface CodeQuestion extends QuestionBase {
  answerType: typeof AnswerType.CODE;
  /** Monaco language id, such as "python". */
  language: string;
  /** Shown on the editor tab, such as "solution.py". */
  fileName: string;
}

export interface TextQuestion extends QuestionBase {
  answerType: typeof AnswerType.TEXT;
}

/** Math answers are LaTeX, one line per step of working, separated by "\n". */
export interface MathQuestion extends QuestionBase {
  answerType: typeof AnswerType.MATH;
}

/** Link answers are a JSON object of label to URL, such as {"Deployed app": "https://…"}. */
export interface LinkQuestion extends QuestionBase {
  answerType: typeof AnswerType.LINK;
  /** What each link is, in order, such as "Deployed app" and "Source repository". */
  linkLabels: readonly string[];
}

/** File answers are a JSON list of uploaded files: [{"path", "name", "caption"}]. */
export interface FileQuestion extends QuestionBase {
  answerType: typeof AnswerType.FILE;
}

/** Graph answers are a directed graph: {"nodes": [{"id", "label"}], "edges": [{"from", "to", "label"}]}. */
export interface GraphQuestion extends QuestionBase {
  answerType: typeof AnswerType.GRAPH;
}

/** Code project answers are their files: {"jsontree/JsonNode.java": "…"}. */
export interface CodeProjectQuestion extends QuestionBase {
  answerType: typeof AnswerType.CODE_PROJECT;
  /** The main Monaco language, for files whose extension doesn't say. */
  language: string;
  /** The files the project starts with. Read-only ones can't be edited, renamed or deleted. */
  starterFiles: readonly StarterFile[];
  /** Whether the student can run the project's tests: on for the assignment, and Java or Python. */
  canRunTests: boolean;
}

export type WorkspaceQuestion =
  | CodeQuestion
  | TextQuestion
  | MathQuestion
  | LinkQuestion
  | FileQuestion
  | GraphQuestion
  | CodeProjectQuestion;

/** What a file answer needs from the workspace: storing a file, and a link to open one. */
export interface AnswerFileActions {
  upload: (questionId: string, file: File) => Promise<{ path: string; name: string }>;
  link: (path: string) => Promise<string>;
}

/** What a code project needs from the workspace to run its tests. */
export interface AnswerTestActions {
  /** Save the answer, then run its tests. Rejects with a message to show. */
  run: (questionId: string) => Promise<TestRunOut>;
  /** The question's most recent run, or null if its tests haven't run yet. */
  latest: (questionId: string) => Promise<TestRunOut | null>;
}

/**
 * The tutor's latest pointers into this question's code (frontend #101): the locations still
 * highlighted, and asking the editor to show one.
 */
export interface AnswerFeedback {
  locations: readonly FeedbackLocation[];
  /** The student edited a highlighted range, so that highlight goes. */
  onEdited: (key: string) => void;
  /** The location to scroll to, from a click in the chat or the pointer list. */
  reveal: { location: FeedbackLocation; request: number } | null;
  onReveal: (location: FeedbackLocation) => void;
}

/** What the workspace panes show. Built from the backend's SubmissionOut by map-submission.ts. */
export interface WorkspaceAssignment {
  id: string;
  title: string;
  /** The overview shown above the question list, as Markdown. */
  instructions: string;
  questions: readonly WorkspaceQuestion[];
  currentStep: Step;
  /** When it's due (ISO, with its zone) and what it's worth. Null when the professor didn't say. */
  dueAt: string | null;
  points: number | null;
  /** Whether the tutor explains the questions before the attempt (it can't see the work then). */
  questionHelp: boolean;
  /** Whether the student says what they make of the feedback before revising (step 3). */
  evaluateStep: boolean;
}

/** The student's answers, keyed by question id. */
export type Answers = Readonly<Record<string, string>>;
