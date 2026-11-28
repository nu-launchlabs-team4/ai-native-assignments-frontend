import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RubricList } from "./RubricList";

describe("RubricList", () => {
  it("lists what's graded without points when the professor hides them", () => {
    render(
      <RubricList
        rubric={[
          { title: "Precedence graph correct", description: "An arrow for every conflict", points: null },
          { title: "Classification justified", description: "", points: null },
        ]}
      />,
    );

    expect(screen.getByText("What's graded").textContent).toContain("(2 criteria)");
    expect(screen.getByText("Precedence graph correct")).toBeDefined();
    expect(screen.getByText("An arrow for every conflict")).toBeDefined();
    expect(screen.queryByText(/points?$/)).toBeNull();
  });

  it("shows each criterion's points and the total when the professor allows it", () => {
    render(<RubricList rubric={[{ title: "Graph", description: "", points: 4 }, { title: "Justified", description: "", points: 1 }]} />);

    expect(screen.getByText("What's graded").textContent).toContain("(2 criteria, 5 points)");
    expect(screen.getByText("4 points")).toBeDefined();
    expect(screen.getByText("1 point")).toBeDefined();
  });
});
