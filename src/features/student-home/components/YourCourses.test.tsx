import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { YourCourses } from "./YourCourses";

describe("YourCourses", () => {
  it("links each course to its lecture materials", () => {
    render(
      <YourCourses
        courses={[
          { id: "c1", title: "MATH 1100", material_count: 2 },
          { id: "c2", title: "CS 2500", material_count: 0 },
        ]}
      />,
    );

    expect(screen.getByRole("link", { name: "MATH 1100" }).getAttribute("href")).toBe("/student/courses/c1");
    expect(screen.getByText("2 lecture materials")).toBeDefined();
    expect(screen.getByText("No lecture materials yet")).toBeDefined();
  });
});
