import { describe, expect, it } from "vitest";

import { ChatRole, EvaluationVerdict, Step } from "@/lib/constants";

import { getMockTrail } from "./mock-trail";
import { groupTrail, spanLabel, summarizeTrail } from "./trail";
import { TrailEntryKind } from "./types";

const entries = getMockTrail("sub-1")?.entries ?? [];

describe("groupTrail", () => {
  it("puts every entry under its step, with back-to-back chat messages as one conversation", () => {
    const steps = groupTrail(entries);

    expect(steps.map((step) => step.step)).toEqual([Step.ATTEMPT, Step.FEEDBACK, Step.EVALUATE, Step.REVISE, Step.EXPLAIN]);
    expect(steps.map((step) => step.blocks.map((block) => block.type))).toEqual([
      ["work"],
      ["conversation"],
      ["work"],
      ["work"],
      ["interview", "work"],
    ]);
    const [conversation] = steps[1].blocks;
    expect(conversation.type === "conversation" && conversation.messages.map((message) => message.id)).toEqual(["e2", "e3"]);
  });

  it("keeps questions asked before the attempt in the attempt step, ahead of the attempt", () => {
    const chat = { kind: TrailEntryKind.CHAT, step: Step.ATTEMPT, created_at: "2026-11-20T16:00:00Z" } as const;
    const [attemptStep] = groupTrail([
      { ...chat, id: "c1", role: ChatRole.STUDENT, content: "What does question 1 ask?" },
      { ...chat, id: "c2", role: ChatRole.ASSISTANT, content: "It asks for a count of vowels." },
      ...entries.slice(0, 1),
    ]);

    expect(attemptStep.blocks.map((block) => block.type)).toEqual(["conversation", "work"]);
  });

  it("leaves a step empty when the student hasn't reached it", () => {
    const steps = groupTrail(entries.slice(0, 1));

    expect(steps.filter((step) => step.blocks.length === 0).map((step) => step.step)).toEqual([
      Step.FEEDBACK,
      Step.EVALUATE,
      Step.REVISE,
      Step.EXPLAIN,
    ]);
  });
});

describe("summarizeTrail", () => {
  it("adds up the headline numbers", () => {
    expect(summarizeTrail(entries)).toEqual({
      confidence: 4,
      questionsToTutor: 1,
      verdict: EvaluationVerdict.PARTLY_CORRECT,
      questionsRevised: 1,
      interviewAnswers: 3,
      startedAt: "2026-11-20T16:05:00Z",
      lastAt: "2026-11-20T18:30:00Z",
    });
  });

  it("has nothing to report before any work", () => {
    expect(summarizeTrail([])).toMatchObject({ confidence: null, verdict: null, questionsRevised: null, startedAt: null });
  });
});

describe("spanLabel", () => {
  it.each([
    ["2026-11-20T16:00:00Z", "2026-11-20T16:00:20Z", "under a minute"],
    ["2026-11-20T16:00:00Z", "2026-11-20T16:05:00Z", "5 min"],
    ["2026-11-20T16:00:00Z", "2026-11-20T18:00:00Z", "2 h"],
    ["2026-11-20T16:05:00Z", "2026-11-20T18:30:00Z", "2 h 25 min"],
  ])("from %s to %s is %s", (start, end, label) => {
    expect(spanLabel(start, end)).toBe(label);
  });
});
