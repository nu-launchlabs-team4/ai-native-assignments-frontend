import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { getMockOverview } from "../mock-analytics";
import type { AssignmentOverview } from "../types";
import { AssignmentOverviewView } from "./AssignmentOverviewView";

const SAMPLE = getMockOverview("sample-1") as AssignmentOverview;
const NOW = Date.parse("2026-11-29T23:59:00Z");

describe("AssignmentOverviewView", () => {
  it("leads with how many haven't started and when it's due", () => {
    render(<AssignmentOverviewView overview={SAMPLE} now={NOW} />);

    expect(screen.getByText("4 of 24 not started · due in 2 days")).toBeDefined();
  });

  it("says when no student has joined yet, instead of 0 of 0", () => {
    const empty = { enrolled: 0, started: 0, attempt_done: 0, revised: 0, submitted: 0 };
    render(<AssignmentOverviewView overview={{ ...SAMPLE, due_at: null, funnel: empty }} now={NOW} />);

    expect(screen.getByText("No students have joined the course yet")).toBeDefined();
  });

  it("shows progress as text, so the bars are never the only way to read it", () => {
    render(<AssignmentOverviewView overview={SAMPLE} now={NOW} />);

    const progress = within(screen.getByRole("list", { name: "How far students have got" })).getAllByRole("listitem");
    expect(progress.map((row) => row.textContent)).toEqual([
      "Started20 of 24",
      "Finished the attempt17 of 24",
      "Revised12 of 24",
      "Submitted9 of 24",
    ]);
    expect(screen.getByText(/Working now: Attempt 3 · Feedback 2/)).toBeDefined();
  });

  it("counts summaries by review priority, most urgent first, and on time vs late", () => {
    render(<AssignmentOverviewView overview={SAMPLE} now={NOW} />);

    const rows = within(screen.getByRole("list", { name: "Summaries by review priority" })).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual(["Needs a conversation1", "Worth reviewing3", "Routine5"]);
    expect(screen.getByText("Submitted on time: 8 · late: 1")).toBeDefined();
  });

  it("gives each question's numbers in a table", () => {
    render(<AssignmentOverviewView overview={SAMPLE} now={NOW} />);

    const table = screen.getByRole("table", { name: "Each question across the class" });
    expect(within(table).getByRole("row", { name: "Question 1 72% 58% 31" })).toBeDefined();
    expect(within(table).getByRole("row", { name: "Question 2 No tests 33% 9" })).toBeDefined();
    expect(within(screen.getByRole("table", { name: "Median time per step" })).getByRole("row", { name: "Attempt 41 min" })).toBeDefined();
  });

  it("hides numbers behind fewer than 5 students, and says why", () => {
    render(
      <AssignmentOverviewView
        overview={{
          ...SAMPLE,
          review_priority: null,
          timing: null,
          median_seconds_per_step: null,
          questions: [{ ...SAMPLE.questions[0], changed_in_revision: null }],
        }}
        now={NOW}
      />,
    );

    expect(
      screen.getByText(
        "Review priority and median time per step show once 5 or more students have work in, so no one student can be picked out.",
      ),
    ).toBeDefined();
    expect(screen.queryByRole("region", { name: "Median time per step" })).toBeNull();
    expect(screen.queryByText(/Submitted on time/)).toBeNull();
    expect(screen.getByRole("row", { name: "Question 1 72% Under 5 31" })).toBeDefined();
  });
});
