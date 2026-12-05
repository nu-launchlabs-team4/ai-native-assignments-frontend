import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { AIPolicy, FinalCheck, HelpLevel } from "@/lib/constants";

import type { AssignmentSettings } from "../types";
import { AssignmentSettingsForm } from "./AssignmentSettingsForm";

const SETTINGS: AssignmentSettings = {
  ai_policy: AIPolicy.PERMITTED,
  help_level: HelpLevel.HINTS,
  final_check: FinalCheck.AI_INTERVIEW,
  rubric_points_visible: false,
  test_runs_enabled: false,
  question_help: true,
  evaluate_step: true,
};

describe("AssignmentSettingsForm", () => {
  it("shows the three groups with the current choices selected", () => {
    render(<AssignmentSettingsForm settings={SETTINGS} onChange={vi.fn()} />);

    expect(screen.getByRole("group", { name: "AI policy" })).toBeDefined();
    expect(screen.getByRole("group", { name: "AI help level" })).toBeDefined();
    expect(screen.getByRole("group", { name: "Final check" })).toBeDefined();
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Permitted" }).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "Hints only" }).checked).toBe(true);
    expect(screen.getByRole<HTMLInputElement>("radio", { name: "AI follow-up interview" }).checked).toBe(true);
  });

  it("sends the new choice and keeps the other settings", () => {
    const onChange = vi.fn();
    render(<AssignmentSettingsForm settings={SETTINGS} onChange={onChange} />);

    fireEvent.click(screen.getByRole("radio", { name: "Fixed questionnaire" }));

    expect(onChange).toHaveBeenCalledWith({ ...SETTINGS, final_check: FinalCheck.QUESTIONNAIRE });
  });

  it("lets the professor send students from the feedback straight to revising", () => {
    const onChange = vi.fn();
    render(<AssignmentSettingsForm settings={SETTINGS} onChange={onChange} />);

    const group = screen.getByRole("group", { name: "After the feedback" });
    expect(within(group).getByRole<HTMLInputElement>("radio", { name: "Students say what they make of it" }).checked).toBe(
      true,
    );
    fireEvent.click(within(group).getByRole("radio", { name: "Straight to revising" }));

    expect(onChange).toHaveBeenCalledWith({ ...SETTINGS, evaluate_step: false });
  });

  it("hides rubric points from students unless the professor shows them", () => {
    const onChange = vi.fn();
    render(<AssignmentSettingsForm settings={SETTINGS} onChange={onChange} />);

    expect(screen.getByText("Students see what's graded, but not the points.")).toBeDefined();
    fireEvent.click(screen.getByRole("radio", { name: "Shown to students" }));

    expect(onChange).toHaveBeenCalledWith({ ...SETTINGS, rubric_points_visible: true });
  });

  it("lets students run tests only when the professor turns it on", () => {
    const onChange = vi.fn();
    render(<AssignmentSettingsForm settings={SETTINGS} onChange={onChange} />);

    expect(screen.getByText("Students can't run tests from the workspace.")).toBeDefined();
    fireEvent.click(screen.getByRole("radio", { name: "Students can run tests" }));

    expect(onChange).toHaveBeenCalledWith({ ...SETTINGS, test_runs_enabled: true });
  });

  it("lets the professor turn off question help before the attempt, and hides it when the AI is prohibited", () => {
    const onChange = vi.fn();
    const { rerender } = render(<AssignmentSettingsForm settings={SETTINGS} onChange={onChange} />);

    expect(screen.getByText(/ask what a question means before they attempt it/)).toBeDefined();
    fireEvent.click(within(screen.getByRole("group", { name: "Before the attempt" })).getByRole("radio", { name: "Off" }));
    expect(onChange).toHaveBeenCalledWith({ ...SETTINGS, question_help: false });

    rerender(<AssignmentSettingsForm settings={{ ...SETTINGS, ai_policy: AIPolicy.PROHIBITED }} onChange={onChange} />);
    expect(screen.queryByRole("group", { name: "Before the attempt" })).toBeNull();
  });
});
