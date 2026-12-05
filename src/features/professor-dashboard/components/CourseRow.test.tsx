import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MOCK_DRAFT } from "@/features/assignment-setup/mock-draft";

import type { DashboardCourse } from "../dashboard-client";
import { CourseRow } from "./CourseRow";

const NOW = Date.parse("2026-12-01T12:00:00Z");

const COURSE: DashboardCourse = {
  id: "c1",
  title: "Intro",
  join_code: "AAAA-BBBB",
  student_count: 1,
  created_at: "2026-11-01T00:00:00Z",
  assignments: [
    {
      ...MOCK_DRAFT,
      in_progress_count: 0,
      submitted_count: 0,
      id: "a1",
      title: "Loops",
      published_at: "2026-11-01T00:00:00Z",
      due_at: "2026-12-03T23:59:00Z",
    },
  ],
};

const renderRow = (course: DashboardCourse) =>
  render(
    <ul>
      <CourseRow course={course} now={NOW} />
    </ul>,
  );

describe("CourseRow", () => {
  it("shows the course's size, what's due next and its actions", () => {
    renderRow(COURSE);

    expect(screen.getByRole("heading", { name: "Intro" })).toBeDefined();
    expect(screen.getByText("1 student · 1 published")).toBeDefined();
    expect(screen.getByRole("link", { name: "Loops" }).getAttribute("href")).toBe("/professor/assignments/a1/submissions");
    expect(screen.getByRole("link", { name: "New assignment" }).getAttribute("href")).toBe("/professor/assignments/new?course=c1");
    expect(screen.getByRole("link", { name: "Class insights" }).getAttribute("href")).toBe("/professor/courses/c1/insights");
    expect(screen.getByRole("link", { name: "Materials" }).getAttribute("href")).toBe("/professor/courses/c1/materials");
  });

  it("says when nothing is due", () => {
    renderRow({ ...COURSE, assignments: [] });

    expect(screen.getByText("Nothing due")).toBeDefined();
  });
});
