import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { FinishRevisionPanel } from "./FinishRevisionPanel";

const BASE = {
  questionCount: 3,
  changedQuestions: [],
  saveStatus: "saved" as const,
  lastSavedAt: null,
  isSubmitting: false,
  submitError: null,
};

describe("FinishRevisionPanel", () => {
  it("waits until every question is answered", () => {
    render(<FinishRevisionPanel {...BASE} answeredCount={2} onFinish={vi.fn()} />);

    expect(screen.getByText("2 of 3 answered")).toBeDefined();
    expect(screen.getByRole("button", { name: "Submit revision" })).toHaveProperty("disabled", true);
    expect(screen.getByText("Answer every question to submit.")).toBeDefined();
  });

  it("hands in an unchanged revision without asking why", () => {
    const onFinish = vi.fn();
    render(<FinishRevisionPanel {...BASE} answeredCount={3} onFinish={onFinish} />);

    expect(screen.queryByRole("group", { name: "Why did you change these answers?" })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Submit revision" }));

    expect(onFinish).toHaveBeenCalledWith({});
    expect(screen.getByRole("status").textContent).toBe("All changes saved");
  });

  it("asks why each changed answer changed, and hands the reasons in", () => {
    const onFinish = vi.fn();
    const changedQuestions = [
      { id: "q1", number: 1 },
      { id: "q3", number: 3 },
    ];
    render(<FinishRevisionPanel {...BASE} changedQuestions={changedQuestions} answeredCount={3} onFinish={onFinish} />);
    const submit = screen.getByRole("button", { name: "Submit revision" });

    fireEvent.change(screen.getByLabelText("Why did you change question 1?"), { target: { value: " Missed capitals. " } });
    expect(submit).toHaveProperty("disabled", true);
    expect(screen.getByText("Say why you changed each answer to submit.")).toBeDefined();
    fireEvent.change(screen.getByLabelText("Why did you change question 3?"), { target: { value: "Counted the loop twice." } });
    fireEvent.click(submit);

    expect(onFinish).toHaveBeenCalledWith({ q1: "Missed capitals.", q3: "Counted the loop twice." });
  });
});
