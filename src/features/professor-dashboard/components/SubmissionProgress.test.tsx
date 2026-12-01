import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SubmissionProgress } from "./SubmissionProgress";

describe("SubmissionProgress", () => {
  it("says how many submitted and how many are still working", () => {
    render(<SubmissionProgress submitted={8} inProgress={4} studentCount={30} />);

    expect(screen.getByText("8 of 30 submitted · 4 working")).toBeDefined();
  });

  it("leaves out the working count when nobody is working", () => {
    render(<SubmissionProgress submitted={0} inProgress={0} studentCount={30} />);

    expect(screen.getByText("0 of 30 submitted")).toBeDefined();
  });

  it("says when the course has no students yet", () => {
    render(<SubmissionProgress submitted={0} inProgress={0} studentCount={0} />);

    expect(screen.getByText("No students yet")).toBeDefined();
  });
});
