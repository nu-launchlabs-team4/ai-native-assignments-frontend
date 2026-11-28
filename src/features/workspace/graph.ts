import { MAX_GRAPH_EDGE_LABEL_CHARS, MAX_GRAPH_EDGES, MAX_GRAPH_NODE_LABEL_CHARS, MAX_GRAPH_NODES } from "@/lib/constants";

// A graph answer is a directed graph, like the backend's app/submissions/answers.py:
// {"nodes": [{"id", "label"}], "edges": [{"from", "to", "label"}]}.

export interface GraphNode {
  id: string;
  label: string;
}

export interface GraphEdge {
  from: string;
  to: string;
  label: string;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

const EMPTY: Graph = { nodes: [], edges: [] };

/** A graph answer's nodes and arrows. An empty or unreadable answer is an empty graph. */
export function parseGraph(content: string): Graph {
  if (content.trim() === "") return EMPTY;
  try {
    const data: unknown = JSON.parse(content);
    if (data === null || typeof data !== "object" || Array.isArray(data)) return EMPTY;
    const { nodes, edges } = data as { nodes?: unknown; edges?: unknown };
    const records = (list: unknown) =>
      Array.isArray(list) ? list.filter((item): item is Record<string, unknown> => item !== null && typeof item === "object") : [];
    return {
      nodes: records(nodes).map((node) => ({ id: String(node.id ?? ""), label: String(node.label ?? "") })),
      edges: records(edges).map((edge) => ({ from: String(edge.from ?? ""), to: String(edge.to ?? ""), label: String(edge.label ?? "") })),
    };
  } catch {
    return EMPTY;
  }
}

/** The answer string, with exactly the keys the backend accepts. */
export function serializeGraph(graph: Graph): string {
  return JSON.stringify({
    nodes: graph.nodes.map(({ id, label }) => ({ id, label })),
    edges: graph.edges.map(({ from, to, label }) => ({ from, to, label })),
  });
}

/** Why a node name can't be used, or null. `exceptId` is the node being renamed. */
export function nodeNameProblem(graph: Graph, name: string, exceptId?: string): string | null {
  const trimmed = name.trim();
  if (trimmed === "") return "Give the node a name, such as T1.";
  if (trimmed.length > MAX_GRAPH_NODE_LABEL_CHARS) return `Keep node names to ${MAX_GRAPH_NODE_LABEL_CHARS} characters.`;
  const clash = graph.nodes.some((node) => node.id !== exceptId && node.label.trim().toLowerCase() === trimmed.toLowerCase());
  if (clash) return `There's already a node called ${trimmed}.`;
  if (exceptId === undefined && graph.nodes.length >= MAX_GRAPH_NODES) return `A graph can have at most ${MAX_GRAPH_NODES} nodes.`;
  return null;
}

/** Why an arrow can't be added, or null. */
export function edgeProblem(graph: Graph, from: string, to: string, label: string): string | null {
  if (!from || !to) return "Choose where the arrow starts and ends.";
  if (from === to) return "An arrow joins two different nodes.";
  if (graph.edges.some((edge) => edge.from === from && edge.to === to)) return "That arrow is already there.";
  if (label.length > MAX_GRAPH_EDGE_LABEL_CHARS) return `Keep arrow labels to ${MAX_GRAPH_EDGE_LABEL_CHARS} characters.`;
  if (graph.edges.length >= MAX_GRAPH_EDGES) return `A graph can have at most ${MAX_GRAPH_EDGES} arrows.`;
  return null;
}

/** A new node id that isn't used yet. */
export function newNodeId(graph: Graph): string {
  let index = graph.nodes.length + 1;
  while (graph.nodes.some((node) => node.id === `n${index}`)) index += 1;
  return `n${index}`;
}

/** The next suggested name, following T1, T2, … */
export function suggestedNodeName(graph: Graph): string {
  let index = graph.nodes.length + 1;
  while (nodeNameProblem(graph, `T${index}`) !== null && index < 1000) index += 1;
  return `T${index}`;
}

/** The graph in words, for screen readers and the trail: "T1 → T2 (W(A)), T2 → T3". */
export function describeGraph(graph: Graph): string {
  if (graph.nodes.length === 0) return "No graph drawn yet.";
  const names = new Map(graph.nodes.map((node) => [node.id, node.label]));
  const arrows = graph.edges.map(
    (edge) => `${names.get(edge.from) ?? "?"} → ${names.get(edge.to) ?? "?"}${edge.label ? ` (${edge.label})` : ""}`,
  );
  return `Nodes: ${graph.nodes.map((node) => node.label).join(", ")}. Arrows: ${arrows.length > 0 ? arrows.join(", ") : "none"}.`;
}
