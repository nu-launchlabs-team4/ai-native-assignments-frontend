import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { type Graph, parseGraph, serializeGraph } from "../graph";
import { GraphAnswer } from "./GraphAnswer";

const TWO: Graph = {
  nodes: [
    { id: "a", label: "T1" },
    { id: "b", label: "T2" },
  ],
  edges: [],
};

/** Renders the editor and keeps its value in step with every change, like the workspace. */
function renderGraph(initial: Graph = { nodes: [], edges: [] }, readOnly = false) {
  let value = serializeGraph(initial);
  const onChange = vi.fn((next: string) => {
    value = next;
    view.rerender(<GraphAnswer value={value} ariaLabel="Your answer to question 1" onChange={onChange} readOnly={readOnly} />);
  });
  const view = render(<GraphAnswer value={value} ariaLabel="Your answer to question 1" onChange={onChange} readOnly={readOnly} />);
  return { current: () => parseGraph(value), onChange };
}

function addArrow(from: string, to: string, label = "") {
  fireEvent.change(screen.getByLabelText("From"), { target: { value: from } });
  fireEvent.change(screen.getByLabelText("To"), { target: { value: to } });
  fireEvent.change(screen.getByLabelText("Label (optional)"), { target: { value: label } });
  fireEvent.click(screen.getByRole("button", { name: "Add arrow" }));
}

describe("GraphAnswer", () => {
  it("adds nodes, suggesting T1, T2 and so on", () => {
    const graph = renderGraph();

    fireEvent.click(screen.getByRole("button", { name: "Add node" }));
    fireEvent.click(screen.getByRole("button", { name: "Add node" }));
    fireEvent.change(screen.getByLabelText("New node name"), { target: { value: "T9" } });
    fireEvent.click(screen.getByRole("button", { name: "Add node" }));

    expect(graph.current().nodes.map((node) => node.label)).toEqual(["T1", "T2", "T9"]);
  });

  it("refuses a node name that's taken", () => {
    const graph = renderGraph(TWO);

    fireEvent.change(screen.getByLabelText("New node name"), { target: { value: "t2" } });
    fireEvent.click(screen.getByRole("button", { name: "Add node" }));

    expect(graph.current().nodes).toHaveLength(2);
    expect(screen.getByRole("alert").textContent).toBe("There's already a node called t2.");
  });

  it("draws arrows, and refuses one that loops or repeats", () => {
    const graph = renderGraph(TWO);

    addArrow("a", "b", "W(A) before R(A)");
    expect(graph.current().edges).toEqual([{ from: "a", to: "b", label: "W(A) before R(A)" }]);

    addArrow("a", "b");
    expect(screen.getByRole("alert").textContent).toBe("That arrow is already there.");
    addArrow("a", "a");
    expect(screen.getByRole("alert").textContent).toBe("An arrow joins two different nodes.");

    addArrow("b", "a");
    expect(graph.current().edges).toHaveLength(2);
    expect(screen.getByRole("img").getAttribute("aria-label")).toBe(
      "Nodes: T1, T2. Arrows: T1 → T2 (W(A) before R(A)), T2 → T1.",
    );
  });

  it("removes a node together with its arrows", () => {
    const graph = renderGraph({ ...TWO, edges: [{ from: "a", to: "b", label: "" }] });

    fireEvent.click(screen.getByRole("button", { name: "Remove node T1" }));

    expect(graph.current()).toEqual({ nodes: [{ id: "b", label: "T2" }], edges: [] });
  });

  it("renames a node only to a valid, different name", () => {
    const graph = renderGraph(TWO);
    const name = screen.getByLabelText("Name of node T1");

    fireEvent.change(name, { target: { value: "T2" } });
    expect(graph.current().nodes[0].label).toBe("T1");
    expect(name.getAttribute("aria-invalid")).toBe("true");

    fireEvent.change(screen.getByLabelText("Name of node T1"), { target: { value: "Ta" } });
    expect(graph.current().nodes[0].label).toBe("Ta");
  });

  it("asks for two nodes before arrows", () => {
    renderGraph({ nodes: [{ id: "a", label: "T1" }], edges: [] });

    expect(screen.getByText("Add at least two nodes to draw an arrow between them.")).toBeDefined();
  });

  it("shows the graph and its arrows read-only", () => {
    renderGraph({ ...TWO, edges: [{ from: "a", to: "b", label: "" }] }, true);

    expect(screen.queryByRole("button")).toBeNull();
    expect(within(screen.getByRole("list")).getByText("T1 → T2")).toBeDefined();
  });
});
