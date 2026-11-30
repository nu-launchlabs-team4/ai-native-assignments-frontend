import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api";

import { analyticsClient } from "../analytics-client";
import { getMockInsights } from "../mock-analytics";
import type { ClassInsights } from "../types";
import { CourseInsightsLoader } from "./CourseInsightsLoader";

// The review layout's sidebar button reads the route.
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/professor/courses/c1/insights",
}));

const COURSE: ClassInsights = { ...(getMockInsights("assignment", "sample-1") as ClassInsights), scope: "course", id: "c1", title: "Intro to Programming" };

describe("CourseInsightsLoader", () => {
  afterEach(() => vi.restoreAllMocks());

  it("loads the course's insights", async () => {
    const insights = vi.spyOn(analyticsClient, "insights").mockResolvedValue(COURSE);
    render(<CourseInsightsLoader courseId="c1" />);
    await act(async () => {});

    expect(insights).toHaveBeenCalledWith("course", "c1");
    expect(screen.getByRole("heading", { level: 1, name: "Intro to Programming" })).toBeDefined();
    expect(screen.getByRole("heading", { name: "Common misconceptions" })).toBeDefined();
  });

  it("says when the course isn't the professor's", async () => {
    vi.spyOn(analyticsClient, "insights").mockRejectedValue(new ApiError("Not found", 404, "not_found", null));
    render(<CourseInsightsLoader courseId="c1" />);
    await act(async () => {});

    expect(screen.getByRole("heading", { level: 1, name: "Course not found" })).toBeDefined();
  });
});
