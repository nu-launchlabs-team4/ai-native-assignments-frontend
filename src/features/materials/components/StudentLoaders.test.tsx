import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as api from "@/lib/api";

import { READY_MATERIAL, listItem } from "../testing";
import { MaterialReaderLoader } from "./MaterialReaderLoader";
import { StudentCourseMaterialsLoader } from "./StudentCourseMaterialsLoader";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  usePathname: () => "/student",
}));

const notFound = () => new api.ApiError("Not found", 404, "not_found", null);

describe("the student's material pages", () => {
  afterEach(() => vi.restoreAllMocks());

  it("loads one of the student's courses and its published materials", async () => {
    vi.spyOn(api, "apiFetch").mockImplementation(async (path: string) =>
      path === "/student/courses" ? [{ id: "c1", title: "MATH 1100", material_count: 1 }] : [listItem()],
    );
    render(<StudentCourseMaterialsLoader courseId="c1" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Course materials" })).toBeDefined();
    expect(screen.getByRole("link", { name: "Lecture 4 Measures of Center" })).toBeDefined();
  });

  it("says when the student isn't in the course", async () => {
    vi.spyOn(api, "apiFetch").mockResolvedValue([]);
    render(<StudentCourseMaterialsLoader courseId="c1" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Course not found" })).toBeDefined();
  });

  it("opens the reader for a published material", async () => {
    vi.spyOn(api, "apiFetch").mockImplementation(async (path: string) =>
      path.endsWith("/chat") ? { messages: [] } : READY_MATERIAL,
    );
    render(<MaterialReaderLoader materialId="m1" />);

    expect(await screen.findByRole("navigation", { name: "Topics" })).toBeDefined();
  });

  it("says when the material can't be read", async () => {
    vi.spyOn(api, "apiFetch").mockRejectedValue(notFound());
    render(<MaterialReaderLoader materialId="m1" />);

    expect(await screen.findByRole("heading", { level: 1, name: "Material not found" })).toBeDefined();
  });
});
