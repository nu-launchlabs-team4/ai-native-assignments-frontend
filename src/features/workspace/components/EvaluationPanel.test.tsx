import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { EvaluationPanel } from "./EvaluationPanel";

function reasonField() {
  return screen.getByLabelText("What will you change, or why will you keep your answer?");
}

describe("EvaluationPanel", () => {
  it("submits only once a verdict and a reason are given", () => {
    const onSubmit = vi.fn();
    render(<EvaluationPanel isSubmitting={false} submitError={null} onSubmit={onSubmit} />);
    const submit = screen.getByRole("button", { name: "Continue to revising" });

    expect(submit).toHaveProperty("disabled", true);
    fireEvent.click(screen.getByRole("radio", { name: "No" }));
    expect(submit).toHaveProperty("disabled", true);
    fireEvent.change(reasonField(), { target: { value: "   " } });
    expect(submit).toHaveProperty("disabled", true);
    fireEvent.change(reasonField(), { target: { value: "f(0) returns 1, not 0." } });
    fireEvent.click(submit);

    expect(onSubmit).toHaveBeenCalledWith("incorrect", "f(0) returns 1, not 0.");
  });

  it("says why the step exists and shows what a good answer looks like", () => {
    render(<EvaluationPanel isSubmitting={false} submitError={null} onSubmit={vi.fn()} />);

    expect(screen.getByRole("heading", { name: "What do you make of the feedback?" })).toBeDefined();
    expect(screen.getByText(/say whether you agree, and what you'll do about it/)).toBeDefined();
    // The example stays visible while typing, and screen readers hear it with the field.
    const hint = document.getElementById(reasonField().getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toMatch(/^Point to something specific: a part of your answer, an example or a test case/);
  });

  it("offers short answers to the question", () => {
    render(<EvaluationPanel isSubmitting={false} submitError={null} onSubmit={vi.fn()} />);

    const group = screen.getByRole("group", { name: "Do you agree with the tutor?" });
    expect([...group.querySelectorAll("label")].map((label) => label.textContent)).toEqual([
      "Yes",
      "Partly",
      "No",
    ]);
  });

  it("shows why submitting failed", () => {
    render(<EvaluationPanel isSubmitting={false} submitError="Not allowed in the attempt step" onSubmit={vi.fn()} />);

    expect(screen.getByRole("alert").textContent).toBe("Not allowed in the attempt step");
  });
});
