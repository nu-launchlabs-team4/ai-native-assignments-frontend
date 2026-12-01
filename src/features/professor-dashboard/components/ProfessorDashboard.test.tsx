import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MOCK_DRAFT } from "@/features/assignment-setup/mock-draft";
import { ApiError } from "@/lib/api";

import { createCourse, type DashboardCourse, loadCourses } from "../dashboard-client";
import { ProfessorDashboard } from "./ProfessorDashboard";

vi.mock("../dashboard-client", () => ({ loadCourses: vi.fn(), createCourse: vi.fn() }));
// useSearchParams follows the real address bar, and re-renders when replaceState changes it (as Next does).
const addressBar = vi.hoisted(() => ({ listeners: new Set<() => void>() }));
vi.mock("next/navigation", async () => {
  const { useSyncExternalStore } = await import("react");
  const subscribe = (listener: () => void) => {
    addressBar.listeners.add(listener);
    return () => addressBar.listeners.delete(listener);
  };
  return {
    useSearchParams: () => new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search)),
  };
});
const replaceState = window.history.replaceState.bind(window.history);
// The attention list has its own tests; here it answers 404, so it stays out of the way.
vi.mock("@/features/analytics/analytics-client", async () => {
  const { ApiError: NotFound } = await import("@/lib/api");
  return { analyticsClient: { attention: () => Promise.reject(new NotFound("Not found", 404, "not_found", null)) } };
});

const COURSE: DashboardCourse = {
  id: "c1",
  title: "Intro to Programming",
  join_code: "7K4Q-M2XP",
  student_count: 3,
  created_at: "2026-11-20T00:00:00Z",
  assignments: [
    { ...MOCK_DRAFT, in_progress_count: 0, submitted_count: 0, id: "a1", title: "Week 3 draft", published_at: null, created_at: "2026-11-21T10:00:00Z" },
    { ...MOCK_DRAFT, in_progress_count: 0, submitted_count: 0, id: "a2", title: "Week 2", published_at: "2026-11-18T10:00:00Z" },
  ],
};

describe("ProfessorDashboard", () => {
  beforeEach(() => {
    vi.mocked(loadCourses).mockReset();
    vi.mocked(createCourse).mockReset();
    replaceState(null, "", "/professor");
    vi.spyOn(window.history, "replaceState").mockImplementation((...args) => {
      replaceState(...args);
      addressBar.listeners.forEach((listener) => listener());
    });
  });

  afterEach(() => {
    vi.mocked(window.history.replaceState).mockRestore();
  });

  it("opens on the overview, with the timeline and the courses together", async () => {
    vi.mocked(loadCourses).mockResolvedValue([COURSE]);
    render(<ProfessorDashboard />);

    expect(screen.getByRole("tab", { selected: true }).textContent).toBe("Overview");
    expect(await screen.findByRole("region", { name: "Assignments" })).toBeDefined();
    const courses = screen.getByRole("region", { name: "Your courses" });
    expect(within(courses).getByRole("heading", { name: "Intro to Programming" })).toBeDefined();
    expect(within(courses).getByRole("link", { name: "Manage courses" }).getAttribute("href")).toBe("/professor?tab=courses");
  });

  it("shows one section per tab and keeps the tab in the address bar", async () => {
    vi.mocked(loadCourses).mockResolvedValue([COURSE]);
    render(<ProfessorDashboard />);
    await screen.findByRole("region", { name: "Assignments" });

    fireEvent.click(screen.getByRole("tab", { name: "Courses" }));

    expect(window.location.search).toBe("?tab=courses");
    expect(screen.getByRole("tabpanel", { name: "Courses" })).toBeDefined();
    expect(screen.getByRole("region", { name: "Intro to Programming" })).toBeDefined();
    expect(screen.queryByRole("region", { name: "Assignments" })).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Overview" }));

    expect(window.location.search).toBe("");
  });

  it("opens the tab the address bar names", async () => {
    replaceState(null, "", "/professor?tab=assignments");
    vi.mocked(loadCourses).mockResolvedValue([COURSE]);
    render(<ProfessorDashboard />);

    expect(await screen.findByRole("region", { name: "Assignments" })).toBeDefined();
    expect(screen.queryByRole("region", { name: "Intro to Programming" })).toBeNull();
  });

  it("shows a loading state first", () => {
    vi.mocked(loadCourses).mockReturnValue(new Promise(() => {}));
    render(<ProfessorDashboard />);

    expect(screen.getByText("Loading your courses…").getAttribute("role")).toBe("status");
  });

  it("shows a card per course with its counts, join code and links", async () => {
    replaceState(null, "", "/professor?tab=courses");
    vi.mocked(loadCourses).mockResolvedValue([COURSE]);
    render(<ProfessorDashboard />);

    const course = await screen.findByRole("region", { name: "Intro to Programming" });
    expect(within(course).getByText("3 students · 1 published · 1 draft")).toBeDefined();
    expect(within(course).getByRole("link", { name: "New assignment" }).getAttribute("href")).toBe(
      "/professor/assignments/new?course=c1",
    );
    expect(within(course).getByRole("link", { name: "Class insights" }).getAttribute("href")).toBe(
      "/professor/courses/c1/insights",
    );
    expect(within(course).getByText("7K4Q-M2XP")).toBeDefined();
  });

  it("puts the assignments on the timeline, drafts linking to setup and published ones to submissions", async () => {
    vi.mocked(loadCourses).mockResolvedValue([COURSE]);
    render(<ProfessorDashboard />);

    const timeline = await screen.findByRole("region", { name: "Assignments" });
    expect(within(timeline).getByRole("link", { name: "Week 3 draft" }).getAttribute("href")).toBe("/professor/assignments/a1");
    expect(within(timeline).getByText("Created Nov 21, 2026")).toBeDefined();
    expect(within(timeline).getByRole("link", { name: "Week 2" }).getAttribute("href")).toBe(
      "/professor/assignments/a2/submissions",
    );
  });

  it("explains what to do when there are no courses", async () => {
    vi.mocked(loadCourses).mockResolvedValue([]);
    render(<ProfessorDashboard />);

    expect(await screen.findByText(/You have no courses yet/)).toBeDefined();
  });

  it("says when a course has no assignments", async () => {
    replaceState(null, "", "/professor?tab=courses");
    vi.mocked(loadCourses).mockResolvedValue([{ ...COURSE, assignments: [] }]);
    render(<ProfessorDashboard />);

    expect(await screen.findByText("3 students · No assignments yet")).toBeDefined();
  });

  it("shows the error and loads again on Try again", async () => {
    vi.mocked(loadCourses).mockImplementationOnce(async () => {
      throw new ApiError("Can't reach the server.", 0, "network_error", null);
    });
    vi.mocked(loadCourses).mockResolvedValueOnce([COURSE]);
    render(<ProfessorDashboard />);

    expect((await screen.findByRole("alert")).textContent).toContain("Can't reach the server.");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Try again" })));

    expect(screen.getByRole("heading", { name: "Intro to Programming" })).toBeDefined();
  });

  it("adds a new course without reloading", async () => {
    replaceState(null, "", "/professor?tab=courses");
    vi.mocked(loadCourses).mockResolvedValue([]);
    vi.mocked(createCourse).mockResolvedValue({ ...COURSE, id: "c2", title: "Data Structures", assignments: [] });
    render(<ProfessorDashboard />);

    fireEvent.change(await screen.findByLabelText("New course"), { target: { value: "  Data Structures " } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Add course" })));

    expect(createCourse).toHaveBeenCalledWith("Data Structures");
    expect(screen.getByRole("region", { name: "Data Structures" })).toBeDefined();
    expect(screen.getByLabelText<HTMLInputElement>("New course").value).toBe("");
    expect(loadCourses).toHaveBeenCalledTimes(1);
  });
});
