import { describe, expect, it } from "vitest";

import { AnswerType, DEFAULT_CODE_LANGUAGE, DEFAULT_LINK_LABELS } from "@/lib/constants";

import {
  draftProblem,
  isPromptMissing,
  linkLabelsProblem,
  newQuestion,
  rubricProblem,
  starterFilesProblem,
  withAnswerType,
} from "./questions";
import type { SetupQuestion } from "./types";

const TEXT_QUESTION: SetupQuestion = {
  id: "q1",
  position: 1,
  prompt: "Explain your loop.",
  answer_type: AnswerType.TEXT,
  language: null,
  starter_code: null,
  link_labels: null,
  starter_files: null,
  rubric: null,
};

describe("withAnswerType", () => {
  it("gives a question switched to code the default language", () => {
    const code = withAnswerType(TEXT_QUESTION, AnswerType.CODE);
    expect(code.answer_type).toBe(AnswerType.CODE);
    expect(code.language).toBe(DEFAULT_CODE_LANGUAGE);
  });

  it("keeps the language a code question already has", () => {
    const java = { ...TEXT_QUESTION, answer_type: AnswerType.CODE, language: "java" };
    expect(withAnswerType(java, AnswerType.CODE).language).toBe("java");
  });

  it("clears the language when a code question becomes math", () => {
    const code = withAnswerType(TEXT_QUESTION, AnswerType.CODE);
    const math = withAnswerType(code, AnswerType.MATH);
    expect(math.answer_type).toBe(AnswerType.MATH);
    expect(math.language).toBeNull();
  });
});

describe("isPromptMissing", () => {
  it("treats blank text as missing", () => {
    expect(isPromptMissing({ ...TEXT_QUESTION, prompt: "   " })).toBe(true);
    expect(isPromptMissing(TEXT_QUESTION)).toBe(false);
  });
});

describe("draftProblem", () => {
  const question = { ...newQuestion(1), prompt: "Explain a loop." };

  it("accepts a titled draft whose questions all have text", () => {
    expect(draftProblem({ title: "Week 4", questions: [question] })).toBeNull();
  });

  it("names the first thing to fix", () => {
    expect(draftProblem({ title: "  ", questions: [question] })).toBe("Give the assignment a title.");
    expect(draftProblem({ title: "Week 4", questions: [] })).toBe("Add at least one question.");
    expect(draftProblem({ title: "Week 4", questions: [question, newQuestion(2)] })).toBe(
      "Fill in the text of every question.",
    );
  });
});

describe("newQuestion", () => {
  it("makes an empty written question with its own id", () => {
    const first = newQuestion(3);

    expect(first).toMatchObject({ position: 3, prompt: "", answer_type: "text", language: null, starter_code: null });
    expect(first.id).not.toBe(newQuestion(3).id);
  });
});

describe("link questions", () => {
  const links = withAnswerType(TEXT_QUESTION, AnswerType.LINK);

  it("start with the default links and no language", () => {
    expect(links.link_labels).toEqual([...DEFAULT_LINK_LABELS]);
    expect(links.language).toBeNull();
  });

  it("drop their links when switched to another type", () => {
    expect(withAnswerType(links, AnswerType.TEXT).link_labels).toBeNull();
    expect(withAnswerType(links, AnswerType.CODE).link_labels).toBeNull();
  });

  it("need named, different links before the draft can be saved", () => {
    expect(linkLabelsProblem(links)).toBeNull();
    expect(linkLabelsProblem({ ...links, link_labels: [] })).toBe("Add at least one link, such as Deployed app.");
    expect(linkLabelsProblem({ ...links, link_labels: ["App", " "] })).toBe("Name every link.");
    expect(linkLabelsProblem({ ...links, link_labels: ["App", "app "] })).toBe("Give each link a different name.");
    expect(draftProblem({ title: "A3", questions: [{ ...links, link_labels: [] }] })).toBe(
      "Name every link a question asks for, each one different.",
    );
  });
});

describe("rubricProblem", () => {
  const graded = (title: string, points: number | null) => ({ ...TEXT_QUESTION, rubric: [{ title, description: "", points }] });

  it("accepts no rubric and a complete one", () => {
    expect(rubricProblem(TEXT_QUESTION)).toBeNull();
    expect(rubricProblem(graded("Graph correct", 4))).toBeNull();
  });

  it("needs a title and whole points from 0 to 1000", () => {
    expect(rubricProblem(graded(" ", 4))).toBe("Give every criterion a title.");
    expect(rubricProblem(graded("Graph", null))).toBe("Points are whole numbers from 0 to 1000.");
    expect(rubricProblem(graded("Graph", 2.5))).toBe("Points are whole numbers from 0 to 1000.");
    expect(rubricProblem(graded("Graph", 1001))).toBe("Points are whole numbers from 0 to 1000.");
    expect(draftProblem({ title: "HW 10", questions: [graded("", 1)] })).toBe(
      "Give every rubric criterion a title and whole points from 0 to 1000.",
    );
  });
});

describe("code project questions", () => {
  const project = withAnswerType(TEXT_QUESTION, AnswerType.CODE_PROJECT);

  it("get a language and an empty set of starter files, which other types drop", () => {
    expect(project.language).toBe(DEFAULT_CODE_LANGUAGE);
    expect(project.starter_files).toEqual([]);
    expect(withAnswerType(project, AnswerType.TEXT).starter_files).toBeNull();
  });

  it("need safe, different starter paths", () => {
    const file = (path: string) => ({ path, content: "", read_only: false });
    expect(starterFilesProblem({ ...project, starter_files: [file("jsontree/JsonNode.java")] })).toBeNull();
    expect(starterFilesProblem({ ...project, starter_files: [file("../x.java")] })).toContain("letters, digits");
    expect(starterFilesProblem({ ...project, starter_files: [file("A.java"), file("A.java")] })).toBe("There's already a file called A.java.");
  });
});
