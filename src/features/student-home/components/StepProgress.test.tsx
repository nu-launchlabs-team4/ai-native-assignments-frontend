import { describe, expect, it } from "vitest";

import type { StudentAssignmentOut } from "@/lib/api-types";
import { Step, SubmissionStatus } from "@/lib/constants";

import { stepStates } from "./StepProgress";

const BASE: StudentAssignmentOut = {
  id: "a1",
  title: "Week 3",
  course_id: "c1",
  course_title: "Intro",
  published_at: "2026-11-20T00:00:00Z",
  submission_id: null,
  status: null,
  current_step: null,
  due_at: null,
  points: null,
};

describe("stepStates", () => {
  it("has every step to come before the student starts", () => {
    expect(stepStates(BASE)).toEqual(["todo", "todo", "todo", "todo", "todo"]);
  });

  it("marks the steps before the current one done", () => {
    expect(stepStates({ ...BASE, status: SubmissionStatus.IN_PROGRESS, current_step: Step.EVALUATE })).toEqual([
      "done",
      "done",
      "current",
      "todo",
      "todo",
    ]);
  });

  it("has every step done once it's submitted", () => {
    expect(stepStates({ ...BASE, status: SubmissionStatus.SUBMITTED, current_step: Step.EXPLAIN })).toEqual([
      "done",
      "done",
      "done",
      "done",
      "done",
    ]);
  });
});
