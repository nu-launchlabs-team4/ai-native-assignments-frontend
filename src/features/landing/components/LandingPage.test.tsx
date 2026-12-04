import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { ROUTES } from "@/lib/constants";

import { LandingPage } from "./LandingPage";

describe("LandingPage", () => {
  it("shows the two-line heading", () => {
    render(<LandingPage />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Show your work.Sharpen your thinking.");
  });

  it("lists the five steps in order, each saying what it asks", () => {
    render(<LandingPage />);

    const steps = within(screen.getByRole("region", { name: "How every assignment works" })).getAllByRole("listitem");
    expect(steps.map((step) => step.textContent?.slice(0, 13))).toEqual([
      "1AttemptAnswe",
      "2Get feedback",
      "3EvaluateDeci",
      "4ReviseImprov",
      "5ExplainAnswe",
    ]);
    expect(steps[1].textContent).toContain("never to the answer");
  });

  it("shows the tutor giving a hint, not the answer, and starts sign-up from the hero", () => {
    render(<LandingPage />);

    expect(screen.getByRole("figure").textContent).toContain("I won't write the fix for you");
    expect(screen.getByRole("link", { name: "Get started" }).getAttribute("href")).toBe(ROUTES.SIGNUP);
    expect(screen.getByRole("link", { name: "I have an account" }).getAttribute("href")).toBe(ROUTES.LOGIN);
  });

  it("states the principles and links the research behind them", () => {
    render(<LandingPage />);

    const principles = screen.getByRole("region", { name: "Built so AI helps learning" });
    expect(within(principles).getByText("Context, not policing")).toBeDefined();
    const paper = within(principles).getByRole("link", { name: /Bastani et al., PNAS 2025/ });
    expect(paper.getAttribute("target")).toBe("_blank");
  });

  it("links each role card to its page as a single link", () => {
    render(<LandingPage />);

    const roles = within(screen.getByRole("navigation", { name: "Choose your role" })).getAllByRole("link");
    expect(roles).toHaveLength(2);
    expect(screen.getByRole("link", { name: /continue as student/i }).getAttribute("href")).toBe(ROUTES.STUDENT);
    expect(screen.getByRole("link", { name: /continue as professor/i }).getAttribute("href")).toBe(ROUTES.PROFESSOR);
  });

  it("keeps the Log in, appearance and System status controls", () => {
    render(<LandingPage />);

    expect(screen.getByRole("link", { name: "Log in" }).getAttribute("href")).toBe(ROUTES.LOGIN);
    expect(screen.getByRole("link", { name: "Sign up" }).getAttribute("href")).toBe(ROUTES.SIGNUP);
    expect(screen.getByRole("link", { name: "System status" }).getAttribute("href")).toBe(ROUTES.STATUS);
    screen.getByRole("group", { name: "Appearance" });
  });
});
