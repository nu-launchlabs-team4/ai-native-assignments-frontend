import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { listItem } from "../testing";
import { StudentCourseMaterials } from "./StudentCourseMaterials";

describe("StudentCourseMaterials", () => {
  it("links each published material to the reader", () => {
    render(<StudentCourseMaterials materials={[listItem({ id: "m1", title: "Lecture 4" })]} />);

    expect(screen.getByRole("link", { name: "Lecture 4" }).getAttribute("href")).toBe("/student/materials/m1");
    expect(screen.getByText(/2 topics · Pages 1–12/)).toBeDefined();
  });

  it("says when nothing is published yet", () => {
    render(<StudentCourseMaterials materials={[]} />);

    expect(screen.getByText("No materials yet. They show up here when your professor publishes them.")).toBeDefined();
  });
});
