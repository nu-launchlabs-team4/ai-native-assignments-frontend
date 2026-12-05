import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as api from "@/lib/api";

import { listItem } from "../testing";
import { CourseMaterialsLoader } from "./CourseMaterialsLoader";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/professor/courses/c1/materials",
}));

describe("CourseMaterialsLoader", () => {
  afterEach(() => vi.restoreAllMocks());

  it("loads the course and its materials", async () => {
    vi.spyOn(api, "apiFetch").mockImplementation(async (path: string) =>
      path === "/courses" ? [{ id: "c1", title: "MATH 1100" }] : [listItem()],
    );
    render(<CourseMaterialsLoader courseId="c1" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Course materials" })).toBeDefined();
    expect(screen.getByText("MATH 1100")).toBeDefined();
    expect(screen.getByRole("link", { name: "Lecture 4 Measures of Center" })).toBeDefined();
  });

  it("says when the course isn't the professor's", async () => {
    vi.spyOn(api, "apiFetch").mockResolvedValue([]);
    render(<CourseMaterialsLoader courseId="c1" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Course not found" })).toBeDefined();
  });
});
