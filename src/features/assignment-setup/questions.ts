import { pathProblem } from "@/features/workspace/project";
import { AnswerType, DEFAULT_CODE_LANGUAGE, DEFAULT_LINK_LABELS, MAX_RUBRIC_POINTS } from "@/lib/constants";

import type { SetupQuestion } from "./types";

/**
 * Change a question's answer type. The backend requires a language on code questions
 * and rejects one on any other type, so the language is set or cleared to match.
 */
export function withAnswerType(question: SetupQuestion, answerType: AnswerType): SetupQuestion {
  // Only link questions have link labels, so they're set or cleared to match too.
  const linkLabels = answerType === AnswerType.LINK ? (question.link_labels ?? [...DEFAULT_LINK_LABELS]) : null;
  // Only code projects have starter files.
  const starterFiles = answerType === AnswerType.CODE_PROJECT ? (question.starter_files ?? []) : null;
  if (answerType === AnswerType.CODE || answerType === AnswerType.CODE_PROJECT) {
    return {
      ...question,
      answer_type: answerType,
      language: question.language ?? DEFAULT_CODE_LANGUAGE,
      link_labels: linkLabels,
      starter_files: starterFiles,
    };
  }
  return { ...question, answer_type: answerType, language: null, link_labels: linkLabels, starter_files: starterFiles };
}

/** What's wrong with a link question's labels, in words for the professor, or `null`. */
export function linkLabelsProblem(question: SetupQuestion): string | null {
  if (question.answer_type !== AnswerType.LINK) return null;
  const labels = (question.link_labels ?? []).map((label) => label.trim());
  if (labels.length === 0) return "Add at least one link, such as Deployed app.";
  if (labels.some((label) => label === "")) return "Name every link.";
  if (new Set(labels.map((label) => label.toLowerCase())).size !== labels.length) {
    return "Give each link a different name.";
  }
  return null;
}

/** True when the question text is empty, which the backend would reject. */
export function isPromptMissing(question: SetupQuestion): boolean {
  return question.prompt.trim() === "";
}

/**
 * An empty written question for the professor to fill in. The id is only for the page:
 * the backend gives every question a new id when the assignment is saved.
 */
export function newQuestion(position: number): SetupQuestion {
  return {
    id: `new-${crypto.randomUUID()}`,
    position,
    prompt: "",
    answer_type: AnswerType.TEXT,
    language: null,
    starter_code: null,
    link_labels: null,
    starter_files: null,
    rubric: null,
  };
}

/** Why the draft can't be saved yet, in words for the professor, or `null` if it can. */
export function draftProblem(assignment: { title: string; questions: readonly SetupQuestion[] }): string | null {
  if (assignment.title.trim() === "") {
    return "Give the assignment a title.";
  }
  if (assignment.questions.length === 0) {
    return "Add at least one question.";
  }
  if (assignment.questions.some(isPromptMissing)) {
    return "Fill in the text of every question.";
  }
  if (assignment.questions.some((question) => linkLabelsProblem(question) !== null)) {
    return "Name every link a question asks for, each one different.";
  }
  if (assignment.questions.some((question) => starterFilesProblem(question) !== null)) {
    return "Give every starter file a different path, such as jsontree/JsonNode.java.";
  }
  if (assignment.questions.some((question) => rubricProblem(question) !== null)) {
    return "Give every rubric criterion a title and whole points from 0 to 1000.";
  }
  return null;
}

/** What's wrong with a question's rubric, in words for the professor, or `null`. */
export function rubricProblem(question: SetupQuestion): string | null {
  for (const criterion of question.rubric ?? []) {
    if (criterion.title.trim() === "") return "Give every criterion a title.";
    const points = criterion.points;
    if (points === null || !Number.isInteger(points) || points < 0 || points > MAX_RUBRIC_POINTS) {
      return `Points are whole numbers from 0 to ${MAX_RUBRIC_POINTS}.`;
    }
  }
  return null;
}

/** What's wrong with a code project's starter files, in words for the professor, or `null`. */
export function starterFilesProblem(question: SetupQuestion): string | null {
  const seen: Record<string, string> = {};
  for (const file of question.starter_files ?? []) {
    const problem = pathProblem(seen, file.path);
    if (problem) return problem;
    seen[file.path.trim()] = "";
  }
  return null;
}
