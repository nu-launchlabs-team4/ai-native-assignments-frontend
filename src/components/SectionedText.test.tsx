import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SectionedText } from "./SectionedText";

const HANDOUT = [
  "## Overview",
  "",
  "Run two tiny models on your laptop.",
  "",
  "## What you need",
  "",
  "- 8 GB of memory",
  "",
  "## Setup 1: Install Ollama",
  "",
  "1. Download it.",
].join("\n");

describe("SectionedText", () => {
  it("opens the first section and closes the rest, each a heading", () => {
    const { container } = render(<SectionedText text={HANDOUT} />);

    expect(screen.getAllByRole("heading").map((h) => h.textContent)).toEqual([
      "Overview",
      "What you need",
      "Setup 1: Install Ollama",
    ]);
    const sections = [...container.querySelectorAll("details")];
    expect(sections.map((section) => section.open)).toEqual([true, false, false]);
    expect(screen.getByText("Run two tiny models on your laptop.")).toBeDefined();
  });

  it("opens a closed section when its row is clicked", () => {
    const { container } = render(<SectionedText text={HANDOUT} />);
    const setup = container.querySelectorAll("details")[2];

    expect(setup.open).toBe(false);
    fireEvent.click(setup.querySelector("summary") as HTMLElement);

    expect(setup.open).toBe(true);
  });

  it("shows text without sections as it is", () => {
    const { container } = render(<SectionedText text={"Write a function.\n- Test it."} />);

    expect(container.querySelector("details")).toBeNull();
    expect(screen.getByText("Write a function.")).toBeDefined();
  });
});
