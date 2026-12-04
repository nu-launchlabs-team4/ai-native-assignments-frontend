import { describe, expect, it } from "vitest";

import type { StudentAssignmentOut } from "@/lib/api-types";
import { Step, SubmissionStatus } from "@/lib/constants";

import { progressLabel, splitByProgress } from "./progress";

const BASE: StudentAssignmentOut = {
  id: "a1",
  title: "Week 3",
  course_id: "c1",
  course_title: "Intro to Programming",
  published_at: "2026-11-20T00:00:00Z",
  submission_id: null,
  status: null,
  current_step: null,
  due_at: null,
  points: null,
};

describe("progressLabel", () => {
  it("says not started before the student opens it", () => {
    expect(progressLabel(BASE)).toBe("Not started");
  });

  it("names the step while it's in progress", () => {
    const evaluating = { ...BASE, submission_id: "s1", status: SubmissionStatus.IN_PROGRESS, current_step: Step.EVALUATE };
    expect(progressLabel(evaluating)).toBe("Step 3 of 5: Evaluate");
  });

  it("says submitted once handed in", () => {
    const done = { ...BASE, submission_id: "s1", status: SubmissionStatus.SUBMITTED, current_step: Step.EXPLAIN };
    expect(progressLabel(done)).toBe("Submitted");
  });
});

describe("splitByProgress", () => {
  it("puts what's left soonest due first, undated last, and keeps handed-in work apart", () => {
    const later = { ...BASE, id: "later", due_at: "2026-12-20T00:00:00Z" };
    const sooner = { ...BASE, id: "sooner", due_at: "2026-12-05T00:00:00Z" };
    const undated = { ...BASE, id: "undated" };
    const done = { ...BASE, id: "done", status: SubmissionStatus.SUBMITTED, current_step: Step.EXPLAIN };

    const { toDo, submitted } = splitByProgress([undated, later, done, sooner]);

    expect(toDo.map((a) => a.id)).toEqual(["sooner", "later", "undated"]);
    expect(submitted.map((a) => a.id)).toEqual(["done"]);
  });

  it("puts started work first when the due dates tie", () => {
    const fresh = { ...BASE, id: "fresh" };
    const begun = { ...BASE, id: "begun", status: SubmissionStatus.IN_PROGRESS, current_step: Step.REVISE };

    expect(splitByProgress([fresh, begun]).toDo.map((a) => a.id)).toEqual(["begun", "fresh"]);
  });
});
