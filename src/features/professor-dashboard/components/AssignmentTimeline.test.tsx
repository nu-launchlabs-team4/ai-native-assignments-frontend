import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MOCK_DRAFT } from "@/features/assignment-setup/mock-draft";
import type { AssignmentListItem } from "@/lib/api-types";

import type { DashboardCourse } from "../dashboard-client";
import { AssignmentTimeline } from "./AssignmentTimeline";

const NOW = Date.parse("2026-12-01T12:00:00Z");
const PUBLISHED = "2026-11-01T00:00:00Z";

function assignment(id: string, title: string, fields: Partial<AssignmentListItem>): AssignmentListItem {
  return { ...MOCK_DRAFT, in_progress_count: 0, submitted_count: 0, id, title, published_at: PUBLISHED, ...fields };
}

const INTRO: DashboardCourse = {
  id: "c1",
  title: "Intro",
  join_code: "AAAA-BBBB",
  student_count: 2,
  created_at: PUBLISHED,
  assignments: [
    assignment("a1", "Loops", { due_at: "2026-12-03T23:59:00Z", submitted_count: 1, in_progress_count: 1 }),
    assignment("a2", "Variables", { due_at: "2026-11-20T23:59:00Z" }),
  ],
};

const ALGORITHMS: DashboardCourse = {
  id: "c2",
  title: "Algorithms",
  join_code: "CCCC-DDDD",
  student_count: 5,
  created_at: PUBLISHED,
  assignments: [
    assignment("b1", "Sorting", { due_at: "2026-12-10T23:59:00Z" }),
    assignment("b2", "Graphs draft", { published_at: null }),
  ],
};

const titles = (container: HTMLElement) => within(container).getAllByRole("link").map((link) => link.textContent);

describe("AssignmentTimeline", () => {
  it("lists upcoming work soonest first, tagged with its course", () => {
    render(<AssignmentTimeline courses={[INTRO, ALGORITHMS]} now={NOW} />);

    const [upcoming] = screen.getAllByRole("list").filter((list) => list.tagName === "OL");
    expect(titles(upcoming)).toEqual(["Loops", "Sorting"]);
    expect(within(upcoming).getByText(/^Intro · Due/)).toBeDefined();
    expect(within(upcoming).getByText(/^Algorithms · Due/)).toBeDefined();
  });

  it("shows how many students have submitted each published assignment", () => {
    render(<AssignmentTimeline courses={[INTRO]} now={NOW} />);

    expect(screen.getByText("1 of 2 submitted · 1 working")).toBeDefined();
  });

  it("keeps drafts in their own group and past deadlines folded away", () => {
    render(<AssignmentTimeline courses={[INTRO, ALGORITHMS]} now={NOW} />);

    expect(screen.getByRole("heading", { name: "In setup" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Graphs draft" }).getAttribute("href")).toBe("/professor/assignments/b2");
    const past = screen.getByText("Past deadlines (1)").closest("details");
    expect(past?.open).toBe(false);
    expect(within(past as HTMLElement).getByRole("link", { name: "Variables" })).toBeDefined();
  });

  it("shows one course at a time when the professor picks it", () => {
    render(<AssignmentTimeline courses={[INTRO, ALGORITHMS]} now={NOW} />);

    fireEvent.click(screen.getByRole("radio", { name: "Algorithms" }));

    expect(screen.queryByRole("link", { name: "Loops" })).toBeNull();
    expect(screen.getByRole("link", { name: "Sorting" })).toBeDefined();
    // With one course on screen, the course name would only repeat itself.
    expect(screen.queryByText(/Algorithms · Due/)).toBeNull();
  });

  it("picks a course from a menu when there are more than a few", () => {
    const more = ["c3", "c4"].map((id) => ({ ...ALGORITHMS, id, title: `Course ${id}`, assignments: [] }));
    render(<AssignmentTimeline courses={[INTRO, ALGORITHMS, ...more]} now={NOW} />);

    fireEvent.change(screen.getByRole("combobox", { name: "Show" }), { target: { value: "c2" } });

    expect(screen.queryByRole("link", { name: "Loops" })).toBeNull();
    expect(screen.getByRole("link", { name: "Sorting" })).toBeDefined();
  });

  it("has no course picker when there is only one course", () => {
    render(<AssignmentTimeline courses={[INTRO]} now={NOW} />);

    expect(screen.queryByRole("radio")).toBeNull();
  });

  it("says when nothing is coming up", () => {
    render(<AssignmentTimeline courses={[{ ...INTRO, assignments: [INTRO.assignments[1]] }]} now={NOW} />);

    expect(screen.getByText(/Nothing due\./)).toBeDefined();
  });
});
