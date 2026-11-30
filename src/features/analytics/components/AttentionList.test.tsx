import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { reviewClient } from "@/features/submissions-review/review-client";
import { ApiError } from "@/lib/api";
import { ReviewPriority } from "@/lib/constants";

import { analyticsClient } from "../analytics-client";
import type { AttentionOut } from "../types";
import { dueIn } from "../format";
import { AttentionList } from "./AttentionList";

const NOW = Date.parse("2026-11-29T12:00:00Z");

const ATTENTION: AttentionOut = {
  items: [
    {
      kind: "review",
      submission_id: "s1",
      student_name: "Alex Rivera",
      assignment_id: "a1",
      assignment_title: "Week 3",
      review_priority: ReviewPriority.NEEDS_CONVERSATION,
      reasons: ["Pasted 600 characters right after the tutor's reply", "Couldn't explain the loop in the interview"],
    },
    {
      kind: "due_soon",
      assignment_id: "a2",
      assignment_title: "Week 4",
      course_title: "Intro to Programming",
      due_at: "2026-12-01T12:00:00Z",
      enrolled: 24,
      not_started: 12,
    },
    { kind: "draft", assignment_id: "a3", assignment_title: "Week 5", course_title: "Intro to Programming" },
    { kind: "summary_failed", submission_id: "s2", student_name: "Sam Patel", assignment_id: "a1", assignment_title: "Week 3" },
  ],
};

async function renderList() {
  render(<AttentionList />);
  await act(async () => {});
}

describe("AttentionList", () => {
  afterEach(() => vi.restoreAllMocks());

  it("lists what needs the professor, each with its reason and a link to act on it", async () => {
    vi.spyOn(Date, "now").mockReturnValue(NOW);
    vi.spyOn(analyticsClient, "attention").mockResolvedValue(ATTENTION);
    await renderList();

    const section = screen.getByRole("region", { name: "Needs your attention" });
    expect(within(section).getByText("Needs a conversation")).toBeDefined();
    expect(within(section).getByRole("link", { name: "Alex Rivera" }).getAttribute("href")).toBe("/professor/submissions/s1");
    const reasons = within(section).getByRole("list", { name: "Why Alex Rivera's work is worth a look" });
    expect(within(reasons).getAllByRole("listitem")).toHaveLength(2);
    expect(within(section).getByText("Due in 2 days: 12 of 24 students haven't started")).toBeDefined();
    expect(within(section).getByRole("link", { name: "Week 5" }).getAttribute("href")).toBe("/professor/assignments/a3");
    expect(within(section).getByText("The reasoning summary couldn't be written")).toBeDefined();
  });

  it("writes a failed summary from the list, then drops it", async () => {
    vi.spyOn(analyticsClient, "attention").mockResolvedValue({ items: [ATTENTION.items[3]] });
    const write = vi.spyOn(reviewClient, "writeSummary").mockResolvedValue({} as never);
    await renderList();

    fireEvent.click(screen.getByRole("button", { name: "Write the summary now" }));
    await act(async () => {});

    expect(write).toHaveBeenCalledWith("s2");
    expect(screen.getByText(/Nothing needs you right now/)).toBeDefined();
  });

  it("says when nothing needs the professor", async () => {
    vi.spyOn(analyticsClient, "attention").mockResolvedValue({ items: [] });
    await renderList();

    expect(screen.getByText(/Nothing needs you right now/)).toBeDefined();
  });

  it("stays out of the dashboard until the backend has the list", async () => {
    vi.spyOn(analyticsClient, "attention").mockRejectedValue(new ApiError("Not found", 404, "not_found", null));
    await renderList();

    expect(screen.queryByRole("region", { name: "Needs your attention" })).toBeNull();
  });

  it("offers to try again when loading fails", async () => {
    const attention = vi
      .spyOn(analyticsClient, "attention")
      .mockRejectedValueOnce(new ApiError("The server is busy.", 503, "unavailable", null))
      .mockResolvedValueOnce({ items: [] });
    await renderList();

    expect(screen.getByRole("alert").textContent).toContain("The server is busy.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    await act(async () => {});

    expect(attention).toHaveBeenCalledTimes(2);
    expect(screen.getByText(/Nothing needs you right now/)).toBeDefined();
  });
});

describe("dueIn", () => {
  it("says hours under a day, then days", () => {
    expect(dueIn("2026-11-29T17:00:00Z", NOW)).toBe("in 5 hours");
    expect(dueIn("2026-11-30T12:00:00Z", NOW)).toBe("tomorrow");
    expect(dueIn("2026-12-01T12:00:00Z", NOW)).toBe("in 2 days");
  });
});
