import type { AnswerType, Step } from "@/lib/constants";

interface QuestionBase {
  id: string;
  /** The question text, as paragraphs. */
  prompt: readonly string[];
  /** Pre-filled answer, such as starter code. Usually empty. */
  starterAnswer: string;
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

export type WorkspaceQuestion = CodeQuestion | TextQuestion | MathQuestion | LinkQuestion;

/** What the workspace panes show. Built from the backend's SubmissionOut by map-submission.ts. */
export interface WorkspaceAssignment {
  id: string;
  title: string;
  /** Overview paragraphs shown above the question list. */
  instructions: readonly string[];
  questions: readonly WorkspaceQuestion[];
  currentStep: Step;
}

/** The student's answers, keyed by question id. */
export type Answers = Readonly<Record<string, string>>;
