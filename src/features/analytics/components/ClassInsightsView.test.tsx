import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { getMockInsights } from "../mock-analytics";
import type { ClassInsights } from "../types";
import { ClassInsightsView } from "./ClassInsightsView";

const SAMPLE = getMockInsights("assignment", "sample-1") as ClassInsights;

describe("ClassInsightsView", () => {
  it("lists shared misconceptions with counts, each opening the summaries behind it", () => {
    render(<ClassInsightsView insights={SAMPLE} />);

    expect(screen.getByText("From 9 reasoning summaries")).toBeDefined();
    const first = screen.getByText("5 of 9").closest("li") as HTMLElement;
    expect(first.textContent).toContain("thought uppercase vowels don't count");
    fireEvent.click(within(first).getByText("Read the 3 summaries behind it"));
    expect(within(first).getByRole("link", { name: "Summary 1" }).getAttribute("href")).toBe("/professor/submissions/sub-1");
  });

  it("shows how the class uses the AI as text values", () => {
    render(<ClassInsightsView insights={SAMPLE} />);

    const suggestions = within(screen.getByRole("list", { name: "What students did with the tutor's suggestions" })).getAllByRole("listitem");
    expect(suggestions.map((row) => row.textContent)).toEqual(["Accepted14 of 27", "Changed9 of 27", "Rejected4 of 27"]);
    expect(within(screen.getByRole("list", { name: "Whether students agreed with the tutor's feedback" })).getByText("Partly correct")).toBeDefined();
    const messages = within(screen.getByRole("list", { name: "Students by how many tutor messages they sent" })).getAllByRole("listitem");
    expect(messages.map((row) => row.textContent)).toEqual([
      "0 messages1 student",
      "1–5 messages4 students",
      "6–15 messages3 students",
      "16+ messages1 student",
    ]);
  });

  it("tables confidence against review priority, without naming anyone", () => {
    render(<ClassInsightsView insights={SAMPLE} />);

    const table = screen.getByRole("table", { name: /Students at each confidence level/ });
    expect(within(table).getByRole("columnheader", { name: "Needs a conversation" })).toBeDefined();
    expect(within(table).getByRole("row", { name: "5 of 5 1 0 1" })).toBeDefined();
  });

  it("hides each part behind fewer than 5 students", () => {
    render(<ClassInsightsView insights={{ ...SAMPLE, misconceptions: null, ai_use: null, confidence: null }} />);

    expect(
      screen.getByText(
        "Common misconceptions, confidence against review priority, and how the class uses the AI show once 5 or more students have work in, so no one student can be picked out.",
      ),
    ).toBeDefined();
    expect(screen.queryByRole("region", { name: "Common misconceptions" })).toBeNull();
  });
});
