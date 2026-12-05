import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ChatRole, Step } from "@/lib/constants";

import { getMockTrail } from "../mock-trail";
import { TrailEntryKind } from "../types";
import { LONG_REPLY_CHARS } from "./TrailConversation";
import { TrailTimeline } from "./TrailTimeline";

function renderTrail(submissionId: string) {
  render(<TrailTimeline entries={getMockTrail(submissionId)?.entries ?? []} />);
}

const step = (name: string) => screen.getByRole("region", { name });

describe("TrailTimeline", () => {
  it("lays the trail out as the five steps, each saying what it means", () => {
    renderTrail("sub-1");

    const steps = within(screen.getByRole("list", { name: "The five steps" })).getAllByRole("heading", { level: 2 });
    expect(steps.map((heading) => heading.textContent)).toEqual(["Attempt", "Feedback", "Evaluate", "Revise", "Explain"]);
    expect(step("Evaluate").textContent).toContain("whether they agree with the tutor's feedback");
    const menu = screen.getByRole("navigation", { name: "Jump to a step" });
    expect(within(menu).getByRole("link", { name: /Explain/ }).getAttribute("href")).toBe("#trail-step-explain");
  });

  it("puts each piece of work under its step, in plain words", () => {
    renderTrail("sub-1");

    expect(within(step("Attempt")).getByRole("article", { name: "Answered on their own" })).toBeDefined();
    expect(within(step("Feedback")).getByRole("region", { name: "Conversation with the AI tutor" })).toBeDefined();
    expect(within(step("Evaluate")).getByRole("article", { name: "What they made of the feedback" })).toBeDefined();
    expect(within(step("Revise")).getByRole("article", { name: "Changed their answers" })).toBeDefined();
    const explain = step("Explain");
    expect(within(explain).getByRole("region", { name: "Follow-up interview" }).textContent).toContain("Question 3 of 3");
    expect(within(explain).getByRole("article", { name: "What they say the AI contributed" })).toBeDefined();
  });

  it("sums up the trail at a glance", () => {
    renderTrail("sub-1");

    const glance = screen.getByRole("region", { name: "At a glance" });
    const tiles = [...glance.querySelectorAll("dt")].map((term) => `${term.textContent}: ${term.nextElementSibling?.textContent}`);
    expect(tiles.slice(0, 5)).toEqual([
      "Confidence before feedback: 4 of 5",
      "Questions to the AI tutor: 1",
      "Agreed with the feedback: Partly",
      "Answers revised: 1",
      "Interview questions answered: 3",
    ]);
    expect(tiles[5]).toMatch(/^Time in the trail: 2 h 25 min/);
  });

  it("shows the student's confidence, verdict and test case", () => {
    renderTrail("sub-1");

    expect(screen.getByRole("article", { name: "Answered on their own" }).textContent).toContain(
      "Confidence before any feedback: 4 of 5",
    );
    const evaluation = screen.getByRole("article", { name: "What they made of the feedback" });
    expect(evaluation.textContent).toContain("Agreed with the tutor:Partly");
    expect(evaluation.textContent).toContain('count_vowels("") == 0');
  });

  it("marks questions asked before the attempt, when the tutor could only explain the question", () => {
    const chat = { kind: TrailEntryKind.CHAT, step: Step.ATTEMPT, created_at: "2026-11-20T16:00:00Z" } as const;
    render(
      <TrailTimeline
        entries={[
          { ...chat, id: "c1", role: ChatRole.STUDENT, content: "Summarize Question 1" },
          { ...chat, id: "c2", role: ChatRole.ASSISTANT, content: "It asks for a count of vowels." },
        ]}
      />,
    );

    const before = within(step("Attempt")).getByRole("region", { name: "Questions before the attempt" });
    expect(before.textContent).toContain("could only explain what the questions ask");
    expect(within(step("Feedback")).getByText("The student hasn't reached this step.")).toBeDefined();
  });

  it("formats the tutor's Markdown and math, and keeps the student's words as typed", () => {
    const chat = { kind: TrailEntryKind.CHAT, step: Step.FEEDBACK, created_at: "2026-11-20T16:00:00Z" } as const;
    render(
      <TrailTimeline
        entries={[
          { ...chat, id: "c1", role: ChatRole.STUDENT, content: "is **this** right?" },
          {
            ...chat,
            id: "c2",
            role: ChatRole.ASSISTANT,
            content: "**Mean:** divide by $n$.\n\n- one\n- two\n\n| Term | Meaning |\n|---|---|\n| Outlier | far away |",
          },
        ]}
      />,
    );

    const conversation = screen.getByRole("region", { name: "Conversation with the AI tutor" });
    expect(within(conversation).getByText("Mean:").tagName).toBe("STRONG");
    expect(within(conversation).getByRole("table")).toBeDefined();
    expect(conversation.querySelector(".katex")).not.toBeNull();
    expect(within(conversation).getByText("is **this** right?")).toBeDefined();
  });

  it("folds a long tutor reply until the professor opens it", () => {
    const chat = { kind: TrailEntryKind.CHAT, step: Step.FEEDBACK, created_at: "2026-11-20T16:00:00Z" } as const;
    render(
      <TrailTimeline entries={[{ ...chat, id: "c1", role: ChatRole.ASSISTANT, content: "Long. ".repeat(LONG_REPLY_CHARS) }]} />,
    );

    const toggle = screen.getByRole("button", { name: "Show full reply" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(screen.getByRole("button", { name: "Show less" }).getAttribute("aria-expanded")).toBe("true");
  });

  it("marks what the revision added and removed", () => {
    renderTrail("sub-2");

    const revision = screen.getByRole("article", { name: "Changed their answers" });
    const removed = within(revision).getAllByRole("deletion").map((line) => line.textContent);
    const added = within(revision).getAllByRole("insertion").map((line) => line.textContent);
    expect(removed).toContain("−    for ch in text:");
    expect(added).toContain("+    for ch in text.lower():");
  });

  it("shows why the student changed each revised answer", () => {
    const trail = getMockTrail("sub-2")?.entries ?? [];
    const entries = trail.map((entry) =>
      entry.kind === TrailEntryKind.REVISION
        ? { ...entry, answers: entry.answers.map((answer) => ({ ...answer, reason: "Only a and e were counted." })) }
        : entry,
    );
    render(<TrailTimeline entries={entries} />);

    const revision = screen.getByRole("article", { name: "Changed their answers" });
    expect(revision.textContent).toContain("Why they changed it: Only a and e were counted.");
  });

  it("labels the tutor's automatic feedback on the attempt", () => {
    const chat = { kind: TrailEntryKind.CHAT, step: Step.FEEDBACK, created_at: "2026-11-20T16:00:00Z" } as const;
    render(
      <TrailTimeline
        entries={[
          { ...chat, id: "c1", role: ChatRole.ASSISTANT, content: "Look at Question 1 again." },
          { ...chat, id: "c2", role: ChatRole.STUDENT, content: "Why?" },
          { ...chat, id: "c3", role: ChatRole.ASSISTANT, content: "Try an empty string." },
        ]}
      />,
    );

    const conversation = screen.getByRole("region", { name: "Conversation with the AI tutor" });
    expect(within(conversation).getAllByText(/^AI tutor/).map((label) => label.textContent)).toEqual([
      "AI tutor, feedback on the attempt",
      "AI tutor",
    ]);
  });

  it("shows an empty state before any work is saved", () => {
    renderTrail("sub-3");

    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.getByText(/No work saved yet/)).toBeDefined();
  });
});
