import { fireEvent, render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { describe, expect, it, vi } from "vitest";

import { WellDoneDialog } from "./WellDoneDialog";

describe("WellDoneDialog", () => {
  it("stays open in development, where React runs each effect twice", () => {
    const onClose = vi.fn();
    render(
      <StrictMode>
        <WellDoneDialog assignmentTitle="HW 2" revisedCount={1} onClose={onClose} />
      </StrictMode>,
    );

    expect(screen.getByRole("dialog", { name: "Well done!" }).hasAttribute("open")).toBe(true);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("says what the student did, without a score, and closes when they stay", () => {
    const onClose = vi.fn();
    render(<WellDoneDialog assignmentTitle="HW 2" revisedCount={2} onClose={onClose} />);

    const dialog = screen.getByRole("dialog", { name: "Well done!" });
    expect(dialog.textContent).toContain("You revised 2 answers after the feedback.");
    expect(dialog.textContent).not.toMatch(/score|grade/i);
    fireEvent.click(screen.getByRole("button", { name: "Stay here" }));
    fireEvent(dialog, new Event("close"));

    expect(onClose).toHaveBeenCalled();
  });
});
