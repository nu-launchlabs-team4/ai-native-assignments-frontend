import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { getMockSessions } from "../mock-sessions";
import { SessionTimeline } from "./SessionTimeline";

function renderSessions(submissionId: string) {
  render(<SessionTimeline sessions={getMockSessions(submissionId)?.sessions ?? []} />);
}

describe("SessionTimeline", () => {
  it("shows the total time in each step, including steps not reached", () => {
    renderSessions("sub-3");

    const table = screen.getByRole("table", { name: "Time per step" });
    expect(within(table).getByRole("row", { name: "Attempt 12 min" })).toBeDefined();
    expect(within(table).getByRole("row", { name: "Explain Not reached" })).toBeDefined();
    expect(within(table).getByRole("row", { name: "Total 12 min" })).toBeDefined();
  });

  it("lists each session with its steps, and says when one is still open", () => {
    renderSessions("sub-1");

    const sessions = within(screen.getByRole("list", { name: "Sessions, oldest first" })).getAllByRole("article");
    expect(sessions.map((session) => within(session).getByRole("heading").textContent)).toEqual([
      "Session 1",
      "Session 2",
    ]);
    const steps = within(screen.getByRole("list", { name: "Steps in session 1" })).getAllByRole("listitem");
    // Each step also shows its number, as decoration beside the name.
    expect(steps.map((step) => step.textContent)).toEqual(["1Attempt 25 min", "2Feedback 15 min"]);
  });

  it("sums up pastes, time away from the tab and snapshots, with each time away a click away", () => {
    renderSessions("sub-2");

    const session = screen.getByRole("article", { name: "Session 1" });
    expect(session.textContent).toContain("610 characters in Attempt · 1:33 AM UTC");
    expect(session.textContent).toContain("2 times, about 10 min away in all");
    expect(session.textContent).toContain("Attempt 1 · Revise 1");
    expect(session.textContent).toContain("4 snapshots of the answers");
    fireEvent.click(within(session).getByText("Show each time"));
    const away = within(screen.getByRole("list", { name: "Times away in session 1" })).getAllByRole("listitem");
    expect(away.map((item) => item.textContent)).toEqual(["1:31 AM UTCAttemptaway 2 min", "1:50 AM UTCReviseaway 8 min"]);
  });

  it("adds every session up at a glance", () => {
    renderSessions("sub-1");

    const glance = screen.getByRole("region", { name: "At a glance" });
    // Each tile: its label, its number, and the detail line under it, if any.
    const tiles = [...glance.querySelectorAll("dt")].map((term) => {
      const value = term.nextElementSibling;
      const detail = value?.querySelector("span")?.textContent;
      return [term.textContent, value?.firstChild?.textContent, detail ?? null];
    });
    expect(tiles).toEqual([
      ["Time working", "1 h 30 min", null],
      ["Sessions", "2", null],
      ["Pastes", "1", "42 characters in all"],
      ["Left the tab", "1", "about 3 min away"],
    ]);
  });

  it("keeps a session where nothing happened to one line", () => {
    const [session] = getMockSessions("sub-1")?.sessions ?? [];
    render(<SessionTimeline sessions={[{ ...session, events: [] }]} />);

    expect(screen.getByText(/Opened briefly/)).toBeDefined();
    expect(screen.queryByRole("list", { name: "Steps in session 1" })).toBeNull();
  });

  it("says when a session is still open", () => {
    renderSessions("sub-3");

    expect(screen.getByText(/Still open, 12 min so far/)).toBeDefined();
  });

  it("shows an empty state before the student has started", () => {
    renderSessions("unknown");

    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.getByText(/No work sessions yet/)).toBeDefined();
  });
});
