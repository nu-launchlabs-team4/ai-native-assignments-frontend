import { describe, expect, it } from "vitest";

import { mentionedQuestions, questionFromHref } from "./question-mentions";

describe("mentionedQuestions", () => {
  it("finds each question named in prose, once, in order", () => {
    expect(mentionedQuestions("In Question 3, check the loop. question 1 is fine. Q 3 again, then Q2.", 3)).toEqual([
      1, 2, 3,
    ]);
  });

  it("ignores numbers that aren't questions in this assignment", () => {
    expect(mentionedQuestions("Question 0 and Question 4 don't exist.", 3)).toEqual([]);
  });

  it("ignores names inside code and math", () => {
    expect(mentionedQuestions("Look at `Q2_total` and $Q 2$.\n\n```\nQuestion 3\n```", 3)).toEqual([]);
  });

  it("doesn't match a word that only starts with Q", () => {
    expect(mentionedQuestions("Queue 2 and Questions 2", 3)).toEqual([]);
  });
});

describe("questionFromHref", () => {
  it("reads the question number from a mention link and nothing else", () => {
    expect(questionFromHref("#question-2")).toBe(2);
    expect(questionFromHref("#question-x")).toBeNull();
    expect(questionFromHref("https://example.com")).toBeNull();
    expect(questionFromHref(undefined)).toBeNull();
  });
});
