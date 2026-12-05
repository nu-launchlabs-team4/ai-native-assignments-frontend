import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { MOCK_DRAFT } from "@/features/assignment-setup/mock-draft";

import type { DashboardCourse } from "../dashboard-client";
import { CourseCard } from "./CourseCard";

const NOW = Date.parse("2026-12-01T12:00:00Z");
const PUBLISHED = "2026-11-01T00:00:00Z";

const INTRO: DashboardCourse = {
  id: "c1",
  title: "Intro",
  join_code: "AAAA-BBBB",
  student_count: 2,
  created_at: PUBLISHED,
  assignments: [
    { ...MOCK_DRAFT, in_progress_count: 0, submitted_count: 0, id: "a1", title: "Loops", published_at: PUBLISHED, due_at: "2026-12-03T23:59:00Z" },
    { ...MOCK_DRAFT, in_progress_count: 0, submitted_count: 0, id: "a2", title: "Variables", published_at: PUBLISHED, due_at: "2026-11-20T23:59:00Z" },
  ],
};

describe("CourseCard", () => {
  it("shows what's due next and links to its submissions", () => {
    render(<CourseCard course={INTRO} now={NOW} />);

    expect(screen.getByText("2 students · 2 published")).toBeDefined();
    expect(screen.getByRole("link", { name: "Loops" }).getAttribute("href")).toBe("/professor/assignments/a1/submissions");
  });

  it("links to the course's materials", () => {
    render(<CourseCard course={INTRO} now={NOW} />);

    expect(screen.getByRole("link", { name: "Materials" }).getAttribute("href")).toBe("/professor/courses/c1/materials");
  });

  it("says when nothing is due", () => {
    render(<CourseCard course={{ ...INTRO, assignments: [] }} now={NOW} />);

    expect(screen.getByText("Nothing due")).toBeDefined();
    expect(screen.getByText("2 students · No assignments yet")).toBeDefined();
  });
});
