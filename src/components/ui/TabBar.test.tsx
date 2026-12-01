import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import { TabBar } from "./TabBar";

const TABS = [
  { value: "one", label: "One" },
  { value: "two", label: "Two" },
  { value: "three", label: "Three" },
] as const;

function Harness() {
  const [value, setValue] = useState<(typeof TABS)[number]["value"]>("one");
  return <TabBar label="Views" tabs={TABS} value={value} onChange={setValue} panelId="panel" />;
}

const selected = () => screen.getByRole("tab", { selected: true }).textContent;

describe("TabBar", () => {
  it("marks the current tab and keeps only it in the Tab order", () => {
    render(<Harness />);

    expect(screen.getByRole("tablist", { name: "Views" })).toBeDefined();
    expect(selected()).toBe("One");
    expect(screen.getByRole("tab", { name: "Two" }).getAttribute("tabindex")).toBe("-1");
    expect(screen.getByRole("tab", { name: "One" }).getAttribute("aria-controls")).toBe("panel");
  });

  it("opens a tab on click", () => {
    render(<Harness />);

    fireEvent.click(screen.getByRole("tab", { name: "Three" }));

    expect(selected()).toBe("Three");
  });

  it("moves with the arrow keys, wrapping at the ends, and jumps with Home and End", () => {
    render(<Harness />);
    const list = screen.getByRole("tablist");

    fireEvent.keyDown(list, { key: "ArrowLeft" });
    expect(selected()).toBe("Three");
    expect(document.activeElement?.textContent).toBe("Three");
    fireEvent.keyDown(list, { key: "ArrowRight" });
    expect(selected()).toBe("One");
    fireEvent.keyDown(list, { key: "End" });
    expect(selected()).toBe("Three");
    fireEvent.keyDown(list, { key: "Home" });
    expect(selected()).toBe("One");
  });
});
