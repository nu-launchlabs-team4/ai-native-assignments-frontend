import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ShellPage } from "./ShellPage";

describe("ShellPage", () => {
  it("offers the light and dark switch beside the title, as every other screen does", () => {
    render(
      <ShellPage title="Courses" description="Your courses.">
        <p>Body</p>
      </ShellPage>,
    );

    expect(screen.getByRole("heading", { level: 1, name: "Courses" })).toBeDefined();
    expect(screen.getByRole("group", { name: "Appearance" })).toBeDefined();
    expect(screen.getByRole("radio", { name: "Dark" })).toBeDefined();
  });

  it("leaves it out where the page already offers it", () => {
    render(
      <ShellPage title="Profile" appearance={false}>
        <p>Body</p>
      </ShellPage>,
    );

    expect(screen.queryByRole("group", { name: "Appearance" })).toBeNull();
  });
});
