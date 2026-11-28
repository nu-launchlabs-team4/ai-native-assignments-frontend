import { describe, expect, it } from "vitest";

import { describeGraph, edgeProblem, type Graph, nodeNameProblem, parseGraph, serializeGraph, suggestedNodeName } from "./graph";

const GRAPH: Graph = {
  nodes: [
    { id: "a", label: "T1" },
    { id: "b", label: "T2" },
  ],
  edges: [{ from: "a", to: "b", label: "W(A)" }],
};

describe("graph answers", () => {
  it("round-trips with exactly the backend's keys", () => {
    expect(parseGraph(serializeGraph(GRAPH))).toEqual(GRAPH);
    expect(Object.keys(JSON.parse(serializeGraph(GRAPH)))).toEqual(["nodes", "edges"]);
  });

  it("treats an empty or unreadable answer as an empty graph", () => {
    expect(parseGraph("")).toEqual({ nodes: [], edges: [] });
    expect(parseGraph("[1]")).toEqual({ nodes: [], edges: [] });
  });

  it("refuses node names the backend would", () => {
    expect(nodeNameProblem(GRAPH, " ")).toBe("Give the node a name, such as T1.");
    expect(nodeNameProblem(GRAPH, "t1")).toBe("There's already a node called t1.");
    expect(nodeNameProblem(GRAPH, "T1", "a")).toBeNull();
    expect(nodeNameProblem(GRAPH, "T3")).toBeNull();
  });

  it("refuses arrows the backend would", () => {
    expect(edgeProblem(GRAPH, "a", "a", "")).toBe("An arrow joins two different nodes.");
    expect(edgeProblem(GRAPH, "a", "b", "")).toBe("That arrow is already there.");
    expect(edgeProblem(GRAPH, "", "b", "")).toBe("Choose where the arrow starts and ends.");
    expect(edgeProblem(GRAPH, "b", "a", "")).toBeNull();
  });

  it("suggests the next transaction name and describes the graph in words", () => {
    expect(suggestedNodeName(GRAPH)).toBe("T3");
    expect(describeGraph(GRAPH)).toBe("Nodes: T1, T2. Arrows: T1 → T2 (W(A)).");
  });
});
